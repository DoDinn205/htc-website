import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
    PageSnapshot,
    SupportedLocale,
} from '../pages/page-revision.helper';

const DEFAULT_LOCALE: SupportedLocale = 'vi';
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

@Injectable()
export class PublicPagesService {
    constructor(private readonly prisma: PrismaService) { }

    getHome(locale: SupportedLocale = DEFAULT_LOCALE) {
        return this.getPublished({ isHomePage: true }, locale);
    }

    getBySlug(slug: string, locale: SupportedLocale = DEFAULT_LOCALE) {
        if (!SLUG_PATTERN.test(slug)) {
            throw new NotFoundException('Không tìm thấy trang');
        }

        return this.getPublished({ slug }, locale);
    }

    // Chỉ phục vụ snapshot đã xuất bản, không bao giờ đọc bản nháp đang chỉnh sửa.
    private async getPublished(
        where: { slug: string } | { isHomePage: true },
        locale: SupportedLocale,
    ) {
        const page = await this.prisma.page.findFirst({
            where: {
                ...where,
                deletedAt: null,
                status: 'PUBLISHED',
                publishedVersion: { not: null },
            },
            select: {
                id: true,
                slug: true,
                isHomePage: true,
                publishedVersion: true,
                publishedAt: true,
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

        const snapshot = revision.snapshot as unknown as PageSnapshot;

        const pageTranslation =
            snapshot.translations.find((item) => item.locale === locale) ??
            snapshot.translations.find(
                (item) => item.locale === DEFAULT_LOCALE,
            );

        if (!pageTranslation) {
            throw new NotFoundException('Không tìm thấy trang');
        }

        const sections = [...snapshot.sections]
            .filter((section) => section.isVisible)
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .flatMap((section) => {
                const exact = section.translations.find(
                    (item) => item.locale === locale,
                );
                const chosen =
                    exact ??
                    section.translations.find(
                        (item) => item.locale === DEFAULT_LOCALE,
                    );

                // Section không có nội dung ở ngôn ngữ nào thì bỏ qua
                if (!chosen) {
                    return [];
                }

                return [
                    {
                        id: section.id,
                        type: section.type,
                        settings: section.settings ?? null,
                        content: chosen.content,
                        locale: chosen.locale,
                        isFallback: !exact,
                    },
                ];
            });

        return {
            id: page.id,
            slug: page.slug,
            isHomePage: page.isHomePage,
            version: page.publishedVersion,
            publishedAt: page.publishedAt,
            requestedLocale: locale,
            locale: pageTranslation.locale,
            isFallback: pageTranslation.locale !== locale,
            availableLocales: snapshot.translations.map((item) => item.locale),
            title: pageTranslation.title,
            metaTitle: pageTranslation.metaTitle,
            metaDescription: pageTranslation.metaDescription,
            sections,
        };
    }
}
