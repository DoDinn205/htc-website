
import {
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePageDto } from './dto/create-page.dto';
import { QueryPageDto } from './dto/query-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';

@Injectable()
export class PagesService {
    constructor(private readonly prisma: PrismaService) { }

    // Lấy danh sách trang
    async findAll(query: QueryPageDto) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 10;
        const skip = (page - 1) * limit;

        const where: Prisma.PageWhereInput = {
            deletedAt: null,
            ...(query.status ? { status: query.status } : {}),
            ...(query.isHomePage !== undefined
                ? { isHomePage: query.isHomePage }
                : {}),
            ...(query.search
                ? {
                    translations: {
                        some: {
                            ...(query.locale ? { locale: query.locale } : {}),
                            title: {
                                contains: query.search,
                                mode: 'insensitive',
                            },
                        },
                    },
                }
                : {}),
            ...(query.locale && !query.search
                ? {
                    translations: {
                        some: { locale: query.locale },
                    },
                }
                : {}),
        };

        const [items, total] = await this.prisma.$transaction([
            this.prisma.page.findMany({
                where,
                skip,
                take: limit,
                orderBy: { updatedAt: 'desc' },
                include: {
                    translations: true,
                },
            }),
            this.prisma.page.count({ where }),
        ]);

        return {
            items,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    // Lấy chi tiết trang
    async findOne(id: string) {
        const page = await this.prisma.page.findFirst({
            where: {
                id,
                deletedAt: null,
            },
            include: {
                translations: true,
                sections: {
                    orderBy: { sortOrder: 'asc' },
                    include: {
                        template: true,
                        translations: true,
                    },
                },
                revisions: {
                    orderBy: { version: 'desc' },
                    take: 10,
                },
            },
        });

        if (!page) {
            throw new NotFoundException('Không tìm thấy trang');
        }

        return page;
    }

    // Tạo trang mới
    async create(dto: CreatePageDto, userId: string, ipAddress?: string) {
        // Không cho phép trùng ngôn ngữ trong cùng một yêu cầu
        const locales = dto.translations.map((item) => item.locale);

        if (new Set(locales).size !== locales.length) {
            throw new ConflictException(
                'Không được khai báo trùng ngôn ngữ cho cùng một trang',
            );
        }

        const existingPage = await this.prisma.page.findUnique({
            where: { slug: dto.slug },
            select: { id: true },
        });

        if (existingPage) {
            throw new ConflictException('Slug đã tồn tại');
        }

        try {
            return await this.prisma.$transaction(async (tx) => {
                // Mỗi thời điểm chỉ có một trang chủ
                if (dto.isHomePage) {
                    await tx.page.updateMany({
                        where: {
                            isHomePage: true,
                            deletedAt: null,
                        },
                        data: { isHomePage: false },
                    });
                }

                const createdPage = await tx.page.create({
                    data: {
                        slug: dto.slug,
                        isHomePage: dto.isHomePage ?? false,
                        translations: {
                            create: dto.translations.map((translation) => ({
                                locale: translation.locale,
                                title: translation.title,
                                metaTitle: translation.metaTitle,
                                metaDescription: translation.metaDescription,
                            })),
                        },
                    },
                    include: {
                        translations: true,
                    },
                });

                // Lưu phiên bản đầu tiên
                await tx.pageRevision.create({
                    data: {
                        pageId: createdPage.id,
                        version: 1,
                        note: 'Khởi tạo trang',
                        createdById: userId,
                        snapshot: {
                            slug: createdPage.slug,
                            status: createdPage.status,
                            isHomePage: createdPage.isHomePage,
                            translations: createdPage.translations,
                            sections: [],
                        } as Prisma.InputJsonValue,
                    },
                });

                // Ghi nhật ký thao tác
                await tx.auditLog.create({
                    data: {
                        userId,
                        action: 'CREATE',
                        entityType: 'PAGE',
                        entityId: createdPage.id,
                        ipAddress,
                        details: {
                            slug: createdPage.slug,
                            isHomePage: createdPage.isHomePage,
                            translations: createdPage.translations.map((item) => ({
                                locale: item.locale,
                                title: item.title,
                            })),
                        },
                    },
                });

                return createdPage;
            });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002'
            ) {
                throw new ConflictException('Slug đã tồn tại');
            }

            throw error;
        }
    }

    // Cập nhật trang
    async update(
        id: string,
        dto: UpdatePageDto,
        userId: string,
        ipAddress?: string,
    ) {
        const locales = dto.translations?.map((item) => item.locale);

        if (locales && new Set(locales).size !== locales.length) {
            throw new ConflictException(
                'Không được khai báo trùng ngôn ngữ cho cùng một trang',
            );
        }

        try {
            return await this.prisma.$transaction(async (tx) => {
                // Khóa transaction để tránh trùng số phiên bản revision
                await tx.$executeRaw`
          SELECT pg_advisory_xact_lock(731942002)
        `;

                const existingPage = await tx.page.findFirst({
                    where: {
                        id,
                        deletedAt: null,
                    },
                    include: {
                        translations: true,
                        sections: {
                            orderBy: { sortOrder: 'asc' },
                            include: {
                                translations: true,
                            },
                        },
                    },
                });

                if (!existingPage) {
                    throw new NotFoundException('Không tìm thấy trang');
                }

                // Nếu chuyển trang này thành trang chủ,
                // bỏ đánh dấu trang chủ cũ
                if (dto.isHomePage === true) {
                    await tx.page.updateMany({
                        where: {
                            id: { not: id },
                            isHomePage: true,
                            deletedAt: null,
                        },
                        data: { isHomePage: false },
                    });
                }

                // Cập nhật thông tin trang
                await tx.page.update({
                    where: { id },
                    data: {
                        ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
                        ...(dto.isHomePage !== undefined
                            ? { isHomePage: dto.isHomePage }
                            : {}),
                    },
                });

                // Upsert bản dịch theo từng ngôn ngữ
                if (dto.translations) {
                    for (const translation of dto.translations) {
                        await tx.pageTranslation.upsert({
                            where: {
                                pageId_locale: {
                                    pageId: id,
                                    locale: translation.locale,
                                },
                            },
                            create: {
                                pageId: id,
                                locale: translation.locale,
                                title: translation.title,
                                metaTitle: translation.metaTitle,
                                metaDescription: translation.metaDescription,
                            },
                            update: {
                                title: translation.title,
                                metaTitle: translation.metaTitle,
                                metaDescription: translation.metaDescription,
                            },
                        });
                    }
                }

                // Lấy dữ liệu mới nhất để tạo snapshot
                const updatedPage = await tx.page.findUniqueOrThrow({
                    where: { id },
                    include: {
                        translations: true,
                        sections: {
                            orderBy: { sortOrder: 'asc' },
                            include: {
                                translations: true,
                            },
                        },
                    },
                });

                const latestRevision = await tx.pageRevision.findFirst({
                    where: { pageId: id },
                    orderBy: { version: 'desc' },
                    select: { version: true },
                });

                const nextVersion = (latestRevision?.version ?? 0) + 1;

                await tx.pageRevision.create({
                    data: {
                        pageId: id,
                        version: nextVersion,
                        note: 'Cập nhật trang',
                        createdById: userId,
                        snapshot: {
                            slug: updatedPage.slug,
                            status: updatedPage.status,
                            isHomePage: updatedPage.isHomePage,
                            translations: updatedPage.translations,
                            sections: updatedPage.sections,
                        } as Prisma.InputJsonValue,
                    },
                });

                await tx.auditLog.create({
                    data: {
                        userId,
                        action: 'UPDATE',
                        entityType: 'PAGE',
                        entityId: id,
                        ipAddress,
                        details: {
                            before: {
                                slug: existingPage.slug,
                                isHomePage: existingPage.isHomePage,
                                translations: existingPage.translations,
                            },
                            after: {
                                slug: updatedPage.slug,
                                isHomePage: updatedPage.isHomePage,
                                translations: updatedPage.translations,
                            },
                            revision: nextVersion,
                        },
                    },
                });

                return updatedPage;
            });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002'
            ) {
                throw new ConflictException('Slug đã tồn tại');
            }

            throw error;
        }
    }

    // Lưu trữ trang
    async archive(
        id: string,
        userId: string,
        ipAddress?: string,
    ) {
        return this.prisma.$transaction(async (tx) => {
            const existingPage = await tx.page.findFirst({
                where: {
                    id,
                    deletedAt: null,
                },
                include: {
                    translations: true,
                },
            });

            if (!existingPage) {
                throw new NotFoundException('Không tìm thấy trang');
            }

            const archivedPage = await tx.page.update({
                where: { id },
                data: {
                    status: 'ARCHIVED',
                    deletedAt: new Date(),
                    isHomePage: false,
                },
                include: {
                    translations: true,
                },
            });

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'ARCHIVE',
                    entityType: 'PAGE',
                    entityId: id,
                    ipAddress,
                    details: {
                        before: {
                            slug: existingPage.slug,
                            status: existingPage.status,
                            isHomePage: existingPage.isHomePage,
                        },
                        after: {
                            slug: archivedPage.slug,
                            status: archivedPage.status,
                            isHomePage: archivedPage.isHomePage,
                        },
                    },
                },
            });

            return archivedPage;
        });
    }

}
