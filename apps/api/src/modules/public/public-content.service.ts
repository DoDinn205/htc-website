import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { paginate } from '../../common/utils/prisma-errors';
import { ContactDto } from './dto/contact.dto';
import { PublicListQueryDto } from './dto/public-content-query.dto';

type Locale = 'vi' | 'en';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Giới hạn gửi liên hệ: tối đa 5 lần mỗi giờ cho mỗi địa chỉ IP (bộ nhớ của tiến trình API,
// đủ cho mô hình một VPS; khởi động lại API thì bộ đếm được làm mới).
const CONTACT_LIMIT = 5;
const CONTACT_WINDOW_MS = 60 * 60 * 1000;

@Injectable()
export class PublicContentService {
    private readonly hits = new Map<string, number[]>();

    constructor(private readonly prisma: PrismaService) { }

    // ---------------- Dịch vụ ----------------
    async listServices(locale: Locale = 'vi') {
        const services = await this.prisma.service.findMany({
            where: { deletedAt: null, status: 'PUBLISHED', translations: { some: { locale } } },
            orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
            select: {
                id: true,
                coverImage: { select: { secureUrl: true, altText: true } },
                translations: { where: { locale }, select: { slug: true, name: true, summary: true } },
            },
        });

        return {
            locale,
            items: services.map((s) => ({ id: s.id, slug: s.translations[0].slug, name: s.translations[0].name, summary: s.translations[0].summary,
                cover: s.coverImage ? { url: s.coverImage.secureUrl, alt: s.coverImage.altText } : null,
            })),
        };
    }

    async getService(slug: string, locale: Locale = 'vi') {
        this.assertSlug(slug);

        const match = await this.prisma.serviceTranslation.findFirst({
            where: { locale, slug, service: { deletedAt: null, status: 'PUBLISHED' } },
            select: {
                service: {
                    select: {
                        id: true, translations: true,
                        coverImage: { select: { secureUrl: true, altText: true, width: true, height: true } },
                        images: { orderBy: { sortOrder: 'asc' }, select: { id: true, caption: true, media: { select: { secureUrl: true, altText: true, width: true, height: true } } } },
                    },
                },
            },
        });

        if (!match) throw new NotFoundException('Không tìm thấy dịch vụ');

        const t = match.service.translations.find((item) => item.locale === locale)!;

        return {
            id: match.service.id, locale, slug: t.slug, name: t.name, summary: t.summary, description: t.description,
            cover: match.service.coverImage ? { url: match.service.coverImage.secureUrl, alt: match.service.coverImage.altText } : null,
            gallery: match.service.images.map((i) => ({ id: i.id, caption: i.caption, url: i.media.secureUrl, alt: i.media.altText, width: i.media.width, height: i.media.height })),
            alternates: match.service.translations.map((item) => ({ locale: item.locale, slug: item.slug })),
        };
    }

    // ---------------- Tin tức ----------------
    async listNews(query: PublicListQueryDto) {
        const locale = query.locale ?? 'vi';
        const where = {
            deletedAt: null, status: 'PUBLISHED' as const, publishedAt: { lte: new Date() },
            ...(query.topic ? { topics: { has: query.topic } } : {}),
            translations: { some: { locale } },
        };

        const [items, total] = await this.prisma.$transaction([
            this.prisma.news.findMany({
                where, orderBy: { publishedAt: 'desc' },
                skip: (query.page - 1) * query.limit, take: query.limit,
                select: {
                    id: true, publishedAt: true, topics: true,
                    coverImage: { select: { secureUrl: true, altText: true } },
                    translations: { where: { locale }, select: { slug: true, title: true, excerpt: true } },
                },
            }),
            this.prisma.news.count({ where }),
        ]);

        return {
            locale,
            items: items.map((n) => ({
                id: n.id, slug: n.translations[0].slug, title: n.translations[0].title, excerpt: n.translations[0].excerpt,
                topics: n.topics, publishedAt: n.publishedAt, cover: n.coverImage ? { url: n.coverImage.secureUrl, alt: n.coverImage.altText } : null,
            })),
            pagination: paginate(total, query.page, query.limit),
        };
    }

    async getNews(slug: string, locale: Locale = 'vi') {
        this.assertSlug(slug);

        const match = await this.prisma.newsTranslation.findFirst({
            where: { locale, slug, news: { deletedAt: null, status: 'PUBLISHED', publishedAt: { lte: new Date() } } },
            select: { news: { select: { id: true, publishedAt: true, topics: true, coverImage: { select: { secureUrl: true, altText: true } }, images: { orderBy: { sortOrder: 'asc' }, select: { id: true, caption: true, media: { select: { secureUrl: true, altText: true, width: true, height: true } } } }, translations: true } } },
        });

        if (!match) throw new NotFoundException('Không tìm thấy bài viết');

        const { news } = match;
        const t = news.translations.find((item) => item.locale === locale)!;

        return {
            id: news.id, locale, slug: t.slug, title: t.title, excerpt: t.excerpt, content: t.content,
            metaTitle: t.metaTitle, metaDescription: t.metaDescription, topics: news.topics, publishedAt: news.publishedAt,
            cover: news.coverImage ? { url: news.coverImage.secureUrl, alt: news.coverImage.altText } : null,
            gallery: news.images.map((i) => ({ id: i.id, caption: i.caption, url: i.media.secureUrl, alt: i.media.altText, width: i.media.width, height: i.media.height })),
            alternates: news.translations.map((item) => ({ locale: item.locale, slug: item.slug })),
        };
    }

    // ---------------- Tuyển dụng (chỉ đăng tin, không nhận hồ sơ trực tuyến) ----------------
    async listJobs(locale: Locale = 'vi') {
        const jobs = await this.prisma.jobPost.findMany({
            where: {
                deletedAt: null, status: 'PUBLISHED',
                OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
                translations: { some: { locale } },
            },
            orderBy: { createdAt: 'desc' },
            select: {
                id: true, expiresAt: true,
                translations: { where: { locale }, select: { slug: true, title: true, department: true, location: true, employmentType: true } },
            },
        });

        return { locale, items: jobs.map((j) => ({ id: j.id, expiresAt: j.expiresAt, ...j.translations[0] })) };
    }

    async getJob(slug: string, locale: Locale = 'vi') {
        this.assertSlug(slug);

        const match = await this.prisma.jobPostTranslation.findFirst({
            where: {
                locale, slug,
                jobPost: { deletedAt: null, status: 'PUBLISHED', OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
            },
            select: { jobPost: { select: { id: true, expiresAt: true, createdAt: true, translations: true } } },
        });

        if (!match) throw new NotFoundException('Không tìm thấy tin tuyển dụng');

        const { jobPost } = match;
        const t = jobPost.translations.find((item) => item.locale === locale)!;

        return {
            id: jobPost.id, locale, slug: t.slug, title: t.title, department: t.department, location: t.location,
            employmentType: t.employmentType, description: t.description, expiresAt: jobPost.expiresAt, datePosted: jobPost.createdAt,
            alternates: jobPost.translations.map((item) => ({ locale: item.locale, slug: item.slug })),
        };
    }

    // ---------------- Liên hệ ----------------
    async submitContact(dto: ContactDto, ip: string) {
        // Bot điền ô ẩn: trả về thành công giả, không lưu gì
        if (dto.website?.trim()) return { ok: true };

        this.checkRateLimit(ip);

        await this.prisma.contactInquiry.create({
            data: {
                fullName: dto.fullName.trim(),
                email: dto.email.trim().toLowerCase(),
                phone: dto.phone?.trim() || null,
                subject: dto.subject?.trim() || null,
                message: dto.message.trim(),
                locale: dto.locale,
            },
        });

        return { ok: true };
    }

    private checkRateLimit(ip: string) {
        const now = Date.now();
        const recent = (this.hits.get(ip) ?? []).filter((time) => now - time < CONTACT_WINDOW_MS);

        if (recent.length >= CONTACT_LIMIT) {
            throw new HttpException('Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.', HttpStatus.TOO_MANY_REQUESTS);
        }

        recent.push(now);
        this.hits.set(ip, recent);

        // Dọn bộ nhớ định kỳ để Map không phình ra
        if (this.hits.size > 5000) {
            for (const [key, times] of this.hits) {
                if (times.every((time) => now - time >= CONTACT_WINDOW_MS)) this.hits.delete(key);
            }
        }
    }

    private assertSlug(slug: string) {
        if (!SLUG_PATTERN.test(slug)) throw new NotFoundException('Không tìm thấy nội dung');
    }
}
