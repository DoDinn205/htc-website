import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { PublicProjectListQueryDto } from './dto/public-project-query.dto';

type Locale = 'vi' | 'en';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PUBLISHED = { deletedAt: null, status: 'PUBLISHED' } as const;

@Injectable()
export class PublicProjectsService {
    constructor(private readonly prisma: PrismaService) { }

    // Chỉ liệt kê dự án đã xuất bản và có bản dịch đúng ngôn ngữ yêu cầu (không dùng bản dịch dự phòng,
    // vì slug riêng từng ngôn ngữ nên một đường dẫn chỉ thuộc về một ngôn ngữ).
    async list(query: PublicProjectListQueryDto) {
        const locale: Locale = query.locale ?? 'vi';

        const where: Prisma.ProjectWhereInput = {
            ...PUBLISHED,
            ...(query.featured ? { isFeatured: true } : {}),
            ...(query.stage ? { stage: query.stage } : {}),
            translations: {
                some: { locale, ...(query.category ? { category: query.category } : {}) },
            },
        };

        const [projects, total, categories] = await this.prisma.$transaction([
            this.prisma.project.findMany({
                where,
                orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
                skip: (query.page - 1) * query.limit,
                take: query.limit,
                select: {
                    id: true,
                    isFeatured: true,
                    stage: true,
                    coverImage: { select: { secureUrl: true, altText: true } },
                    translations: { where: { locale }, select: { slug: true, name: true, location: true, category: true, description: true } },
                },
            }),
            this.prisma.project.count({ where }),
            this.prisma.projectTranslation.findMany({
                where: { locale, category: { not: null }, project: { ...PUBLISHED } },
                distinct: ['category'],
                orderBy: { category: 'asc' },
                select: { category: true },
            }),
        ]);

        return {
            locale,
            items: projects.map((project) => {
                const t = project.translations[0];

                return {
                    id: project.id,
                    isFeatured: project.isFeatured,
                    stage: project.stage,
                    slug: t.slug,
                    name: t.name,
                    location: t.location,
                    category: t.category,
                    summary: t.description ? t.description.slice(0, 200) : null,
                    cover: project.coverImage
                        ? { url: project.coverImage.secureUrl, alt: project.coverImage.altText }
                        : null,
                };
            }),
            categories: categories.flatMap((c) => (c.category ? [c.category] : [])),
            pagination: {
                page: query.page,
                limit: query.limit,
                total,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    async getBySlug(slug: string, locale: Locale = 'vi') {
        if (!SLUG_PATTERN.test(slug)) throw new NotFoundException('Không tìm thấy dự án');

        const match = await this.prisma.projectTranslation.findFirst({
            where: { locale, slug, project: { ...PUBLISHED } },
            select: { projectId: true },
        });

        if (!match) throw new NotFoundException('Không tìm thấy dự án');

        const project = await this.prisma.project.findFirst({
            where: { id: match.projectId, ...PUBLISHED },
            select: {
                id: true,
                isFeatured: true,
                stage: true,
                coverImage: { select: { secureUrl: true, altText: true, width: true, height: true } },
                translations: true,
                milestones: { orderBy: { sortOrder: 'asc' }, include: { media: { select: { secureUrl: true, altText: true, width: true, height: true } } } },
                images: {
                    orderBy: { sortOrder: 'asc' },
                    select: {
                        id: true,
                        caption: true,
                        media: { select: { secureUrl: true, altText: true, width: true, height: true } },
                    },
                },
            },
        });

        if (!project) throw new NotFoundException('Không tìm thấy dự án');

        const t = project.translations.find((item) => item.locale === locale)!;

        return {
            id: project.id,
            locale,
            slug: t.slug,
            name: t.name,
            description: t.description,
            location: t.location,
            client: t.client,
            category: t.category,
            metaTitle: t.metaTitle,
            metaDescription: t.metaDescription,
            isFeatured: project.isFeatured,
            stage: project.stage,
            cover: project.coverImage
                ? { url: project.coverImage.secureUrl, alt: project.coverImage.altText, width: project.coverImage.width, height: project.coverImage.height }
                : null,
            gallery: project.images.map((image) => ({
                id: image.id,
                caption: image.caption,
                url: image.media.secureUrl,
                alt: image.media.altText,
                width: image.media.width,
                height: image.media.height,
            })),
            milestones: project.milestones.map((m) => ({
                id: m.id,
                title: m.title,
                description: m.description,
                eventDate: m.eventDate,
                image: m.media ? { url: m.media.secureUrl, alt: m.media.altText, width: m.media.width, height: m.media.height } : null,
            })),
            alternates: project.translations.map((item) => ({ locale: item.locale, slug: item.slug })),
        };
    }
}
