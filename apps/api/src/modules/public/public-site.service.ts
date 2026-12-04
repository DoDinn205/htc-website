import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';

type Locale = 'vi' | 'en';

@Injectable()
export class PublicSiteService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly settings: SettingsService,
    ) { }

    // Thông tin chung của website: cài đặt và menu (header, footer) theo ngôn ngữ.
    // Menu trống thì website tự dùng menu mặc định có sẵn trong mã nguồn.
    async getSite(locale: Locale = 'vi') {
        const [settings, items] = await Promise.all([
            this.settings.getAll(),
            this.prisma.menuItem.findMany({
                where: { locale, isVisible: true, menu: { location: { in: ['header', 'footer'] } } },
                orderBy: { sortOrder: 'asc' },
                select: { label: true, url: true, menu: { select: { location: true } } },
            }),
        ]);

        const menu = (location: string) =>
            items.filter((item) => item.menu.location === location && item.url).map((item) => ({ label: item.label, url: item.url as string }));

        return { locale, settings, menus: { header: menu('header'), footer: menu('footer') } };
    }

    // Danh sách nội dung công khai để dựng sitemap.xml (kèm bản dịch hiện có để tạo hreflang).
    // Trang CMS chỉ tính các ngôn ngữ thực sự có trong bản đã xuất bản.
    async getSitemap() {
        const now = new Date();
        const live = { deletedAt: null, status: 'PUBLISHED' } as const;
        const translations = { select: { locale: true, slug: true } };

        const [pages, projects, services, news, jobs] = await Promise.all([
            this.prisma.page.findMany({
                where: { ...live, publishedVersion: { not: null } },
                select: { id: true, isHomePage: true, publishedVersion: true, publishedAt: true, updatedAt: true, translations },
            }),
            this.prisma.project.findMany({ where: live, select: { updatedAt: true, translations } }),
            this.prisma.service.findMany({ where: live, select: { updatedAt: true, translations } }),
            this.prisma.news.findMany({ where: { ...live, publishedAt: { lte: now } }, select: { publishedAt: true, updatedAt: true, translations } }),
            this.prisma.jobPost.findMany({
                where: { ...live, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
                select: { updatedAt: true, translations },
            }),
        ]);

        const pageItems = await Promise.all(
            pages.map(async (page) => {
                const revision = await this.prisma.pageRevision.findUnique({
                    where: { pageId_version: { pageId: page.id, version: page.publishedVersion as number } },
                    select: { snapshot: true },
                });
                const snapshot = revision?.snapshot as { translations?: { locale: Locale }[] } | null;
                const published = new Set((snapshot?.translations ?? []).map((t) => t.locale));

                return {
                    type: 'page' as const,
                    home: page.isHomePage,
                    updatedAt: page.publishedAt ?? page.updatedAt,
                    translations: page.translations.filter((t) => published.has(t.locale)),
                };
            }),
        );

        return {
            items: [
                ...pageItems,
                ...projects.map((x) => ({ type: 'project' as const, home: false, updatedAt: x.updatedAt, translations: x.translations })),
                ...services.map((x) => ({ type: 'service' as const, home: false, updatedAt: x.updatedAt, translations: x.translations })),
                ...news.map((x) => ({ type: 'news' as const, home: false, updatedAt: x.publishedAt ?? x.updatedAt, translations: x.translations })),
                ...jobs.map((x) => ({ type: 'job' as const, home: false, updatedAt: x.updatedAt, translations: x.translations })),
            ].filter((item) => item.translations.length > 0),
        };
    }
}
