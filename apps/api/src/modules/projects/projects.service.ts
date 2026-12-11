import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { sanitizeRichText } from '../../common/utils/sanitize-richtext';
import { QueryProjectDto } from './dto/query-project.dto';
import { SaveProjectDto } from './dto/save-project.dto';

type Db = Prisma.TransactionClient | PrismaService;

const DETAIL_INCLUDE = {
    translations: true,
    coverImage: { select: { id: true, secureUrl: true, altText: true } },
    milestones: { orderBy: { sortOrder: 'asc' }, include: { media: { select: { id: true, secureUrl: true, altText: true } } } },
    images: {
        orderBy: { sortOrder: 'asc' },
        include: { media: { select: { id: true, secureUrl: true, altText: true } } },
    },
} satisfies Prisma.ProjectInclude;

@Injectable()
export class ProjectsService {
    constructor(private readonly prisma: PrismaService) { }

    async findAll(query: QueryProjectDto) {
        const where: Prisma.ProjectWhereInput = {
            deletedAt: null,
            ...(query.status ? { status: query.status } : {}),
            ...(query.featured !== undefined ? { isFeatured: query.featured } : {}),
            ...(query.search || query.locale || query.category
                ? {
                    translations: {
                        some: {
                            ...(query.locale ? { locale: query.locale } : {}),
                            ...(query.category ? { category: query.category } : {}),
                            ...(query.search
                                ? {
                                    OR: [
                                        { name: { contains: query.search, mode: 'insensitive' } },
                                        { slug: { contains: query.search, mode: 'insensitive' } },
                                    ],
                                }
                                : {}),
                        },
                    },
                }
                : {}),
        };

        const [items, total] = await this.prisma.$transaction([
            this.prisma.project.findMany({
                where,
                orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
                skip: (query.page - 1) * query.limit,
                take: query.limit,
                include: {
                    translations: true,
                    coverImage: { select: { id: true, secureUrl: true } },
                },
            }),
            this.prisma.project.count({ where }),
        ]);

        return {
            items,
            pagination: {
                page: query.page,
                limit: query.limit,
                total,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    async findOne(id: string) {
        const project = await this.prisma.project.findFirst({
            where: { id, deletedAt: null },
            include: DETAIL_INCLUDE,
        });

        if (!project) throw new NotFoundException('Không tìm thấy dự án');

        return project;
    }

    async create(dto: SaveProjectDto, userId: string, ipAddress?: string) {
        this.assertUniqueLocales(dto);
        await this.assertSlugsAvailable(this.prisma, dto);
        await this.assertMediaExist(this.prisma, dto);

        const project = await this.prisma.$transaction(async (tx) => {
            const created = await tx.project.create({
                data: {
                    status: dto.status ?? 'DRAFT',
                    stage: dto.stage ?? 'COMPLETED',
                    isFeatured: dto.isFeatured ?? false,
                    sortOrder: dto.sortOrder ?? 0,
                    coverImageId: dto.coverImageId ?? null,
                    translations: { create: dto.translations.map((t) => this.translationData(t)) },
                    milestones: { create: this.milestoneData(dto) },
                    images: { create: this.imageData(dto) },
                },
            });

            await tx.auditLog.create({
                data: { userId, action: 'CREATE', entityType: 'PROJECT', entityId: created.id, ipAddress },
            });

            return created;
        });

        return this.findOne(project.id);
    }

    async update(id: string, dto: SaveProjectDto, userId: string, ipAddress?: string) {
        const existing = await this.findOne(id);

        this.assertUniqueLocales(dto);
        await this.assertSlugsAvailable(this.prisma, dto, id);
        await this.assertMediaExist(this.prisma, dto);

        await this.prisma.$transaction(async (tx) => {
            await tx.project.update({
                where: { id },
                data: {
                    ...(dto.status ? { status: dto.status } : {}),
                    ...(dto.stage ? { stage: dto.stage } : {}),
                    ...(dto.isFeatured !== undefined ? { isFeatured: dto.isFeatured } : {}),
                    ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
                    ...(dto.coverImageId !== undefined ? { coverImageId: dto.coverImageId } : {}),
                },
            });

            for (const t of dto.translations) {
                const data = this.translationData(t);
                await tx.projectTranslation.upsert({
                    where: { projectId_locale: { projectId: id, locale: t.locale } },
                    create: { projectId: id, ...data },
                    update: data,
                });
            }

            if (dto.milestones) {
                await tx.projectMilestone.deleteMany({ where: { projectId: id } });
                await tx.projectMilestone.createMany({
                    data: this.milestoneData(dto).map((m) => ({ ...m, projectId: id })),
                });
            }

            if (dto.images) {
                await tx.projectImage.deleteMany({ where: { projectId: id } });
                await tx.projectImage.createMany({
                    data: this.imageData(dto).map((m) => ({ ...m, projectId: id })),
                });
            }

            await tx.auditLog.create({
                data: { userId, action: 'UPDATE', entityType: 'PROJECT', entityId: id, ipAddress },
            });
        });

        return this.findOne(id);
    }

    async remove(id: string, userId: string, ipAddress?: string) {
        await this.findOne(id);

        await this.prisma.$transaction(async (tx) => {
            // Xóa hẳn (bản dịch, mốc thời gian, ảnh đi theo): slug được giải phóng để dùng lại.
            await tx.project.delete({ where: { id } });
            await tx.auditLog.create({
                data: { userId, action: 'DELETE', entityType: 'PROJECT', entityId: id, ipAddress },
            });
        });

        return { message: 'Đã xóa dự án' };
    }

    // ---------- helpers ----------

    private translationData(t: SaveProjectDto['translations'][number]) {
        const clean = (value?: string) => value?.trim() || null;

        return {
            locale: t.locale,
            slug: t.slug,
            name: t.name.trim(),
            // Mô tả là HTML do admin soạn; được lọc bằng allow-list trước khi lưu
            description: t.description?.trim() ? sanitizeRichText(t.description.trim()) : null,
            location: clean(t.location),
            client: clean(t.client),
            category: clean(t.category),
            metaTitle: clean(t.metaTitle),
            metaDescription: clean(t.metaDescription),
        };
    }

    private milestoneData(dto: SaveProjectDto) {
        return (dto.milestones ?? []).map((m, index) => ({
            title: m.title.trim(),
            description: m.description?.trim() || null,
            eventDate: m.eventDate ? new Date(m.eventDate) : null,
            mediaId: m.mediaId ?? null,
            sortOrder: (index + 1) * 10,
        }));
    }

    private imageData(dto: SaveProjectDto) {
        return (dto.images ?? []).map((image, index) => ({
            mediaId: image.mediaId,
            caption: image.caption?.trim() || null,
            sortOrder: (index + 1) * 10,
        }));
    }

    private assertUniqueLocales(dto: SaveProjectDto) {
        const locales = dto.translations.map((t) => t.locale);

        if (new Set(locales).size !== locales.length) {
            throw new BadRequestException('Mỗi ngôn ngữ chỉ được có một bản dịch');
        }

        if (!locales.includes('vi')) {
            throw new BadRequestException('Dự án phải có bản dịch tiếng Việt');
        }
    }


    private async assertSlugsAvailable(db: Db, dto: SaveProjectDto, excludeProjectId?: string) {
        for (const t of dto.translations) {
            const clash = await db.projectTranslation.findFirst({
                where: {
                    locale: t.locale,
                    slug: t.slug,
                    ...(excludeProjectId ? { projectId: { not: excludeProjectId } } : {}),
                    project: { deletedAt: null },
                },
                select: { id: true },
            });

            if (clash) {
                throw new ConflictException(`Slug "${t.slug}" đã được dự án khác dùng (${t.locale.toUpperCase()})`);
            }
        }
    }

    private async assertMediaExist(db: Db, dto: SaveProjectDto) {
        const ids = [...new Set([
            ...(dto.images ?? []).map((i) => i.mediaId),
            ...(dto.milestones ?? []).flatMap((m) => (m.mediaId ? [m.mediaId] : [])),
            ...(dto.coverImageId ? [dto.coverImageId] : []),
        ])];

        if (!ids.length) return;

        const found = await db.media.count({ where: { id: { in: ids }, deletedAt: null } });

        if (found !== ids.length) {
            throw new BadRequestException('Có ảnh không tồn tại trong thư viện media');
        }
    }
}
