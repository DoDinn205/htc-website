import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
    PageSnapshot,
    SupportedLocale,
} from '../pages/page-revision.helper';

import { DEFAULT_LOCALE, renderPage } from './render-page';
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const PUBLISHED_PAGE = {
    deletedAt: null,
    status: 'PUBLISHED',
    publishedVersion: { not: null },
} as const;

@Injectable()
export class PublicPagesService {
    constructor(private readonly prisma: PrismaService) { }

    // Trang chủ không có slug trong URL: /vi và /en
    async getHome(locale: SupportedLocale = DEFAULT_LOCALE) {
        const page = await this.prisma.page.findFirst({
            where: { ...PUBLISHED_PAGE, isHomePage: true },
            select: { id: true },
        });

        if (!page) {
            throw new NotFoundException('Không tìm thấy trang');
        }

        return this.render(page.id, locale);
    }

    // Slug được tra theo đúng ngôn ngữ yêu cầu: /en/about khác /vi/gioi-thieu
    async getBySlug(slug: string, locale: SupportedLocale = DEFAULT_LOCALE) {
        if (!SLUG_PATTERN.test(slug)) {
            throw new NotFoundException('Không tìm thấy trang');
        }

        const match = await this.prisma.pageTranslation.findFirst({
            where: {
                locale,
                slug,
                page: { ...PUBLISHED_PAGE },
            },
            select: { pageId: true },
        });

        if (!match) {
            throw new NotFoundException('Không tìm thấy trang');
        }

        return this.render(match.pageId, locale);
    }

    // Chỉ phục vụ snapshot đã xuất bản, không bao giờ đọc bản nháp đang chỉnh sửa.
    // Slug lấy từ bảng đang dùng (có hiệu lực ngay), nội dung lấy từ snapshot.
    private async render(pageId: string, locale: SupportedLocale) {
        const page = await this.prisma.page.findFirst({
            where: { id: pageId, ...PUBLISHED_PAGE },
            select: {
                id: true,
                isHomePage: true,
                publishedVersion: true,
                publishedAt: true,
                translations: { select: { locale: true, slug: true } },
            },
        });

        if (!page || page.publishedVersion === null) {
            throw new NotFoundException('Không tìm thấy trang');
        }

        const revision = await this.prisma.pageRevision.findUnique({
            where: {
                pageId_version: {
                    pageId: page.id,
                    version: page.publishedVersion,
                },
            },
            select: { snapshot: true },
        });

        if (!revision) {
            throw new NotFoundException('Không tìm thấy trang');
        }

        const result = renderPage({
            id: page.id,
            isHomePage: page.isHomePage,
            version: page.publishedVersion,
            publishedAt: page.publishedAt,
            liveSlugs: page.translations,
            snapshot: revision.snapshot as unknown as PageSnapshot,
            locale,
        });

        if (!result) {
            throw new NotFoundException('Không tìm thấy trang');
        }

        return result;
    }
}
