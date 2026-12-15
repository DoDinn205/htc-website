import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { QueryContentDto } from '../../common/dto/query-content.dto';
import { paginate, rethrowSlugConflict } from '../../common/utils/prisma-errors';
import { sanitizeRichText } from '../../common/utils/sanitize-richtext';
import { SaveNewsDto } from './dto/save-news.dto';

@Injectable()
export class NewsService {
    constructor(private readonly prisma: PrismaService) { }

    async findAll(query: QueryContentDto) {
        const where: Prisma.NewsWhereInput = {
            deletedAt: null,
            ...(query.status ? { status: query.status } : {}),
            ...(query.search
                ? { translations: { some: { OR: [
                    { title: { contains: query.search, mode: 'insensitive' } },
                    { slug: { contains: query.search, mode: 'insensitive' } },
                ] } } }
                : {}),
        };

        const [items, total] = await this.prisma.$transaction([
            this.prisma.news.findMany({
                where, orderBy: [{ publishedAt: { sort: 'desc', nulls: 'first' } }, { createdAt: 'desc' }],
                skip: (query.page - 1) * query.limit, take: query.limit,
                include: { translations: { select: { locale: true, slug: true, title: true } }, coverImage: { select: { id: true, secureUrl: true } } },
            }),
            this.prisma.news.count({ where }),
        ]);

        return { items, pagination: paginate(total, query.page, query.limit) };
    }

    async findOne(id: string) {
        const news = await this.prisma.news.findFirst({
            where: { id, deletedAt: null },
            include: {
                translations: true,
                coverImage: { select: { id: true, secureUrl: true, altText: true } },
                images: { orderBy: { sortOrder: 'asc' }, include: { media: { select: { id: true, secureUrl: true, altText: true } } } },
            },
        });

        if (!news) throw new NotFoundException('Không tìm thấy bài viết');

        return news;
    }

    async create(dto: SaveNewsDto, userId: string, ipAddress?: string) {
        this.assertLocales(dto);
        await this.assertCover(dto);

        try {
            const created = await this.prisma.$transaction(async (tx) => {
                const news = await tx.news.create({
                    data: {
                        status: dto.status ?? 'DRAFT',
                        topics: this.topics(dto),
                        coverImageId: dto.coverImageId ?? null,
                        publishedAt: this.publishedAt(dto, null),
                        translations: { create: dto.translations.map((t) => this.data(t)) },
                        images: { create: this.imageData(dto) },
                    },
                });
                await tx.auditLog.create({ data: { userId, action: 'CREATE', entityType: 'NEWS', entityId: news.id, ipAddress } });
                return news;
            });

            return this.findOne(created.id);
        } catch (error) {
            return rethrowSlugConflict(error);
        }
    }

    async update(id: string, dto: SaveNewsDto, userId: string, ipAddress?: string) {
        const existing = await this.findOne(id);
        this.assertLocales(dto);
        await this.assertCover(dto);

        try {
            await this.prisma.$transaction(async (tx) => {
                await tx.news.update({
                    where: { id },
                    data: {
                        ...(dto.status ? { status: dto.status } : {}),
                        ...(dto.topics ? { topics: this.topics(dto) } : {}),
                        ...(dto.coverImageId !== undefined ? { coverImageId: dto.coverImageId } : {}),
                        publishedAt: this.publishedAt({ ...dto, status: dto.status ?? existing.status }, existing.publishedAt),
                    },
                });

                if (dto.images !== undefined) {
                    await tx.newsImage.deleteMany({ where: { newsId: id } });
                    await tx.newsImage.createMany({ data: this.imageData(dto).map((i) => ({ ...i, newsId: id })) });
                }

                for (const t of dto.translations) {
                    const data = this.data(t);
                    await tx.newsTranslation.upsert({
                        where: { newsId_locale: { newsId: id, locale: t.locale } },
                        create: { newsId: id, ...data },
                        update: data,
                    });
                }

                await tx.auditLog.create({ data: { userId, action: 'UPDATE', entityType: 'NEWS', entityId: id, ipAddress } });
            });
        } catch (error) {
            return rethrowSlugConflict(error);
        }

        return this.findOne(id);
    }

    async remove(id: string, userId: string, ipAddress?: string) {
        await this.findOne(id);

        await this.prisma.$transaction(async (tx) => {
            await tx.news.delete({ where: { id } });
            await tx.auditLog.create({ data: { userId, action: 'DELETE', entityType: 'NEWS', entityId: id, ipAddress } });
        });

        return { message: 'Đã xóa bài viết' };
    }

    // Ngày đăng: giá trị admin nhập > ngày đã có > lúc xuất bản lần đầu
    private publishedAt(dto: Pick<SaveNewsDto, 'publishedAt' | 'status'>, current: Date | null): Date | null {
        if (dto.publishedAt) return new Date(dto.publishedAt);
        if (dto.publishedAt === null) return dto.status === 'PUBLISHED' ? new Date() : null;

        return current ?? (dto.status === 'PUBLISHED' ? new Date() : null);
    }

    private data(t: SaveNewsDto['translations'][number]) {
        return {
            locale: t.locale,
            slug: t.slug,
            title: t.title.trim(),
            excerpt: t.excerpt?.trim() || null,
            content: sanitizeRichText(t.content),
            metaTitle: t.metaTitle?.trim() || null,
            metaDescription: t.metaDescription?.trim() || null,
        };
    }

    private assertLocales(dto: SaveNewsDto) {
        const locales = dto.translations.map((t) => t.locale);

        if (new Set(locales).size !== locales.length) throw new BadRequestException('Mỗi ngôn ngữ chỉ được có một bản dịch');
        if (!locales.includes('vi')) throw new BadRequestException('Bài viết phải có bản dịch tiếng Việt');
    }

    private topics(dto: SaveNewsDto) {
        const list = [...new Set(dto.topics ?? [])];

        return list.length ? list : ['COMPANY' as const];
    }

    private imageData(dto: SaveNewsDto) {
        return (dto.images ?? []).map((image, index) => ({
            mediaId: image.mediaId,
            caption: image.caption?.trim() || null,
            sortOrder: (index + 1) * 10,
        }));
    }

    private async assertCover(dto: SaveNewsDto) {
        const ids = [...new Set([...(dto.images ?? []).map((i) => i.mediaId), ...(dto.coverImageId ? [dto.coverImageId] : [])])];
        if (!ids.length) return;

        const found = await this.prisma.media.count({ where: { id: { in: ids }, deletedAt: null } });

        if (found !== ids.length) throw new BadRequestException('Có ảnh không tồn tại trong thư viện media');
    }
}
