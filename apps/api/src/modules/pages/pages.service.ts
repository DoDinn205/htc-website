import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePageDto } from './dto/create-page.dto';
import { PublishPageDto } from './dto/publish-page.dto';
import { QueryPageDto } from './dto/query-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import {
    PageSnapshot,
    SupportedLocale,
    buildPageSnapshot,
    createRevision,
    lockPage,
} from './page-revision.helper';
import { renderPage } from '../public/render-page';

const PAGE_STATE_SELECT = {
    id: true,
    translations: { select: { locale: true, slug: true } },
    status: true,
    isHomePage: true,
    publishedVersion: true,
    publishedAt: true,
    hasDraftChanges: true,
} satisfies Prisma.PageSelect;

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
                            OR: [
                                {
                                    title: {
                                        contains: query.search,
                                        mode: 'insensitive',
                                    },
                                },
                                {
                                    slug: {
                                        contains: query.search,
                                        mode: 'insensitive',
                                    },
                                },
                            ],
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

    // Lấy chi tiết trang (bản nháp đang chỉnh sửa)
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
                    select: {
                        id: true,
                        version: true,
                        note: true,
                        createdById: true,
                        createdAt: true,
                    },
                },
            },
        });

        if (!page) {
            throw new NotFoundException('Không tìm thấy trang');
        }

        return page;
    }

    // Xem trước: dựng bản nháp hiện tại theo đúng quy tắc của API công khai.
    // Chỉ dành cho quản trị viên, không đi vào cache công khai.
    async preview(id: string, locale: SupportedLocale = 'vi') {
        const result = await this.prisma.$transaction(async (tx) => {
            const page = await tx.page.findFirst({
                where: { id, deletedAt: null },
                select: {
                    id: true,
                    isHomePage: true,
                    publishedVersion: true,
                    publishedAt: true,
                    translations: { select: { locale: true, slug: true } },
                },
            });

            if (!page) {
                throw new NotFoundException('Không tìm thấy trang');
            }

            const snapshot = await buildPageSnapshot(tx, id);

            return renderPage({
                id: page.id,
                isHomePage: page.isHomePage,
                version: page.publishedVersion ?? 0,
                publishedAt: page.publishedAt,
                liveSlugs: page.translations as {
                    locale: SupportedLocale;
                    slug: string;
                }[],
                snapshot,
                locale,
                isPreview: true,
            });
        });

        if (!result) {
            throw new NotFoundException(
                'Trang chưa có bản dịch tiếng Việt để xem trước',
            );
        }

        return result;
    }

    // Tạo trang mới (luôn ở trạng thái DRAFT, chưa có revision)
    async create(dto: CreatePageDto, userId: string, ipAddress?: string) {
        // Không cho phép trùng ngôn ngữ trong cùng một yêu cầu
        const locales = dto.translations.map((item) => item.locale);

        if (new Set(locales).size !== locales.length) {
            throw new ConflictException(
                'Không được khai báo trùng ngôn ngữ cho cùng một trang',
            );
        }

        await this.assertSlugsAvailable(this.prisma, dto.translations);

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
                        isHomePage: dto.isHomePage ?? false,
                        translations: {
                            create: dto.translations.map((translation) => ({
                                locale: translation.locale,
                                slug: translation.slug,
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

                await tx.auditLog.create({
                    data: {
                        userId,
                        action: 'CREATE',
                        entityType: 'PAGE',
                        entityId: createdPage.id,
                        ipAddress,
                        details: {
                            isHomePage: createdPage.isHomePage,
                            translations: createdPage.translations.map((item) => ({
                                locale: item.locale,
                                slug: item.slug,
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

    // Cập nhật trang.
    // - Tiêu đề/meta (translations) thuộc nội dung nháp: chỉ lên website khi xuất bản.
    // - slug và isHomePage có hiệu lực ngay.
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
                await lockPage(tx, id);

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

                if (dto.translations) {
                    await this.assertSlugsAvailable(tx, dto.translations, id);
                }

                // Chỉ đánh dấu "có thay đổi chưa xuất bản" khi tiêu đề/meta thực sự đổi.
                // Chỉ đổi slug thì có hiệu lực ngay và không cần xuất bản lại.
                const contentChanged = (dto.translations ?? []).some((next) => {
                    const current = existingPage.translations.find(
                        (item) => item.locale === next.locale,
                    );

                    return (
                        !current ||
                        current.title !== next.title ||
                        (current.metaTitle ?? null) !== (next.metaTitle ?? null) ||
                        (current.metaDescription ?? null) !==
                        (next.metaDescription ?? null)
                    );
                });

                await tx.page.update({
                    where: { id },
                    data: {
                        ...(dto.isHomePage !== undefined
                            ? { isHomePage: dto.isHomePage }
                            : {}),
                        ...(contentChanged ? { hasDraftChanges: true } : {}),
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
                                slug: translation.slug,
                                title: translation.title,
                                metaTitle: translation.metaTitle,
                                metaDescription: translation.metaDescription,
                            },
                            update: {
                                slug: translation.slug,
                                title: translation.title,
                                metaTitle: translation.metaTitle,
                                metaDescription: translation.metaDescription,
                            },
                        });
                    }
                }

                const updatedPage = await tx.page.findUniqueOrThrow({
                    where: { id },
                    include: {
                        translations: true,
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
                                isHomePage: existingPage.isHomePage,
                                translations: existingPage.translations,
                            },
                            after: {
                                isHomePage: updatedPage.isHomePage,
                                translations: updatedPage.translations,
                            },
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
            await lockPage(tx, id);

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
                    publishedVersion: null,
                    publishedAt: null,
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
                            status: existingPage.status,
                            isHomePage: existingPage.isHomePage,
                        },
                        after: {
                            status: archivedPage.status,
                            isHomePage: archivedPage.isHomePage,
                        },
                    },
                },
            });

            return archivedPage;
        });
    }

    // ==========================================
    // XUẤT BẢN / LỊCH SỬ PHIÊN BẢN
    // ==========================================

    // Xuất bản: lưu snapshot bất biến và cho website công khai dùng snapshot đó
    async publish(
        id: string,
        dto: PublishPageDto,
        userId: string,
        ipAddress?: string,
    ) {
        return this.prisma.$transaction(async (tx) => {
            await lockPage(tx, id);

            const page = await tx.page.findFirst({
                where: { id, deletedAt: null },
                include: { translations: true },
            });

            if (!page) {
                throw new NotFoundException('Không tìm thấy trang');
            }

            if (!page.translations.some((item) => item.locale === 'vi')) {
                throw new BadRequestException(
                    'Cần có bản dịch tiếng Việt để xuất bản (tiếng Việt là ngôn ngữ mặc định)',
                );
            }

            if (
                page.status === 'PUBLISHED' &&
                page.publishedVersion !== null &&
                !page.hasDraftChanges
            ) {
                throw new ConflictException(
                    'Không có thay đổi mới để xuất bản',
                );
            }

            const { version } = await createRevision(
                tx,
                id,
                userId,
                dto.note?.trim() || 'Xuất bản',
            );

            const published = await tx.page.update({
                where: { id },
                data: {
                    status: 'PUBLISHED',
                    publishedVersion: version,
                    publishedAt: new Date(),
                    hasDraftChanges: false,
                },
                select: PAGE_STATE_SELECT,
            });

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'PUBLISH',
                    entityType: 'PAGE',
                    entityId: id,
                    ipAddress,
                    details: {
                        version,
                        previousVersion: page.publishedVersion,
                    },
                },
            });

            return published;
        });
    }

    // Gỡ xuất bản: trang quay về DRAFT, lịch sử phiên bản được giữ nguyên
    async unpublish(id: string, userId: string, ipAddress?: string) {
        return this.prisma.$transaction(async (tx) => {
            await lockPage(tx, id);

            const page = await tx.page.findFirst({
                where: { id, deletedAt: null },
                select: { id: true, status: true, publishedVersion: true },
            });

            if (!page) {
                throw new NotFoundException('Không tìm thấy trang');
            }

            if (page.status !== 'PUBLISHED') {
                throw new ConflictException('Trang hiện chưa được xuất bản');
            }

            const updated = await tx.page.update({
                where: { id },
                data: {
                    status: 'DRAFT',
                    publishedVersion: null,
                    publishedAt: null,
                },
                select: PAGE_STATE_SELECT,
            });

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'UNPUBLISH',
                    entityType: 'PAGE',
                    entityId: id,
                    ipAddress,
                    details: { unpublishedVersion: page.publishedVersion },
                },
            });

            return updated;
        });
    }

    // Danh sách phiên bản (không kèm snapshot)
    async listRevisions(id: string) {
        const page = await this.prisma.page.findFirst({
            where: { id, deletedAt: null },
            select: { id: true, publishedVersion: true },
        });

        if (!page) {
            throw new NotFoundException('Không tìm thấy trang');
        }

        const items = await this.prisma.pageRevision.findMany({
            where: { pageId: id },
            orderBy: { version: 'desc' },
            take: 100,
            select: {
                id: true,
                version: true,
                note: true,
                createdById: true,
                createdAt: true,
            },
        });

        return {
            publishedVersion: page.publishedVersion,
            items: items.map((item) => ({
                ...item,
                isPublished: item.version === page.publishedVersion,
            })),
        };
    }

    // Xem nội dung (snapshot) của một phiên bản, dùng cho xem trước/so sánh
    async getRevision(id: string, version: number) {
        const revision = await this.prisma.pageRevision.findFirst({
            where: { pageId: id, version, page: { deletedAt: null } },
        });

        if (!revision) {
            throw new NotFoundException('Không tìm thấy phiên bản');
        }

        return revision;
    }

    // Khôi phục một phiên bản vào bản nháp. Cần xuất bản lại để lên website.
    // Khôi phục nội dung (tiêu đề/meta + sections); slug và isHomePage giữ nguyên.
    async restoreRevision(
        id: string,
        version: number,
        userId: string,
        ipAddress?: string,
    ) {
        return this.prisma.$transaction(async (tx) => {
            await lockPage(tx, id);

            const page = await tx.page.findFirst({
                where: { id, deletedAt: null },
                select: { id: true },
            });

            if (!page) {
                throw new NotFoundException('Không tìm thấy trang');
            }

            const revision = await tx.pageRevision.findUnique({
                where: { pageId_version: { pageId: id, version } },
            });

            if (!revision) {
                throw new NotFoundException('Không tìm thấy phiên bản');
            }

            const snapshot = revision.snapshot as unknown as PageSnapshot;

            if (
                !snapshot ||
                !Array.isArray(snapshot.translations) ||
                !Array.isArray(snapshot.sections)
            ) {
                throw new BadRequestException(
                    'Dữ liệu phiên bản không hợp lệ nên không thể khôi phục',
                );
            }

            // Bản dịch trang: khôi phục tiêu đề/meta. Không xóa ngôn ngữ nào đang có
            // (xóa sẽ làm mất URL công khai của ngôn ngữ đó) và không đổi slug đang dùng.
            const liveTranslations = await tx.pageTranslation.findMany({
                where: { pageId: id },
                select: { locale: true },
            });
            const liveLocales = new Set(liveTranslations.map((item) => item.locale));

            for (const translation of snapshot.translations) {
                if (liveLocales.has(translation.locale)) {
                    await tx.pageTranslation.update({
                        where: {
                            pageId_locale: {
                                pageId: id,
                                locale: translation.locale,
                            },
                        },
                        data: {
                            title: translation.title,
                            metaTitle: translation.metaTitle,
                            metaDescription: translation.metaDescription,
                        },
                    });

                    continue;
                }

                // Ngôn ngữ đã bị xóa kể từ phiên bản này: tạo lại bằng slug đã lưu
                if (!translation.slug) {
                    throw new BadRequestException(
                        `Phiên bản này không lưu slug cho ngôn ngữ "${translation.locale}" nên không thể tạo lại bản dịch đó`,
                    );
                }

                await this.assertSlugsAvailable(
                    tx,
                    [{ locale: translation.locale, slug: translation.slug }],
                    id,
                );

                await tx.pageTranslation.create({
                    data: {
                        pageId: id,
                        locale: translation.locale,
                        slug: translation.slug,
                        title: translation.title,
                        metaTitle: translation.metaTitle,
                        metaDescription: translation.metaDescription,
                    },
                });
            }

            // Sections: xóa toàn bộ rồi tạo lại từ snapshot (section nhận ID mới)
            await tx.pageSection.deleteMany({ where: { pageId: id } });

            const templateIds = [
                ...new Set(
                    snapshot.sections
                        .map((section) => section.templateId)
                        .filter((value): value is string => !!value),
                ),
            ];

            const existingTemplates = await tx.sectionTemplate.findMany({
                where: { id: { in: templateIds } },
                select: { id: true },
            });

            const existingTemplateIds = new Set(
                existingTemplates.map((template) => template.id),
            );

            for (const section of snapshot.sections) {
                await tx.pageSection.create({
                    data: {
                        pageId: id,
                        templateId:
                            section.templateId &&
                                existingTemplateIds.has(section.templateId)
                                ? section.templateId
                                : null,
                        type: section.type,
                        sortOrder: section.sortOrder,
                        isVisible: section.isVisible ?? true,
                        settings:
                            section.settings === null ||
                                section.settings === undefined
                                ? undefined
                                : (section.settings as Prisma.InputJsonValue),
                        translations: {
                            create: (section.translations ?? []).map((item) => ({
                                locale: item.locale,
                                content: item.content as Prisma.InputJsonValue,
                            })),
                        },
                    },
                });
            }

            await tx.page.update({
                where: { id },
                data: { hasDraftChanges: true },
            });

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'RESTORE',
                    entityType: 'PAGE',
                    entityId: id,
                    ipAddress,
                    details: {
                        fromVersion: version,
                        sections: snapshot.sections.length,
                    },
                },
            });

            return tx.page.findUniqueOrThrow({
                where: { id },
                include: {
                    translations: true,
                    sections: {
                        orderBy: { sortOrder: 'asc' },
                        include: { template: true, translations: true },
                    },
                },
            });
        });
    }

    // Slug phải duy nhất trong cùng ngôn ngữ (không tính chính trang đang sửa)
    private async assertSlugsAvailable(
        db: Prisma.TransactionClient | PrismaService,
        translations: { locale: 'vi' | 'en'; slug: string }[],
        excludePageId?: string,
    ) {
        const taken = await db.pageTranslation.findFirst({
            where: {
                OR: translations.map((item) => ({
                    locale: item.locale,
                    slug: item.slug,
                })),
                ...(excludePageId ? { pageId: { not: excludePageId } } : {}),
            },
            select: { locale: true, slug: true },
        });

        if (taken) {
            throw new ConflictException(
                `Slug "${taken.slug}" đã tồn tại trong ngôn ngữ "${taken.locale}"`,
            );
        }
    }
}
