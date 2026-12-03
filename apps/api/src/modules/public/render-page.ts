import {
    PageSnapshot,
    SupportedLocale,
} from '../pages/page-revision.helper';

export const DEFAULT_LOCALE: SupportedLocale = 'vi';

type RenderInput = {
    id: string;
    isHomePage: boolean;
    version: number;
    publishedAt: Date | null;
    // Slug hiện hành của từng ngôn ngữ (có hiệu lực ngay, không đi theo xuất bản)
    liveSlugs: { locale: SupportedLocale; slug: string }[];
    snapshot: PageSnapshot;
    locale: SupportedLocale;
    isPreview?: boolean;
};

/**
 * Chuyển snapshot của một trang thành dữ liệu website công khai cần.
 * Dùng chung cho API công khai (snapshot đã xuất bản) và xem trước (bản nháp hiện tại),
 * nên hai nơi luôn hiển thị theo cùng một quy tắc: bỏ section ẩn, sắp xếp, chọn ngôn ngữ, fallback.
 * Trả về null khi không có bản dịch nào dùng được.
 */
export function renderPage(input: RenderInput) {
    const { snapshot, locale } = input;

    const pageTranslation =
        snapshot.translations.find((item) => item.locale === locale) ??
        snapshot.translations.find((item) => item.locale === DEFAULT_LOCALE);

    if (!pageTranslation) {
        return null;
    }

    // Các ngôn ngữ thực sự có nội dung, kèm slug hiện hành,
    // dùng cho nút chuyển ngôn ngữ và thẻ hreflang
    const alternates = snapshot.translations.flatMap((item) => {
        const live = input.liveSlugs.find(
            (translation) => translation.locale === item.locale,
        );

        return live ? [{ locale: item.locale, slug: live.slug }] : [];
    });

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
        id: input.id,
        isHomePage: input.isHomePage,
        version: input.version,
        publishedAt: input.publishedAt,
        isPreview: input.isPreview ?? false,
        requestedLocale: locale,
        locale: pageTranslation.locale,
        slug:
            input.liveSlugs.find(
                (item) => item.locale === pageTranslation.locale,
            )?.slug ?? null,
        isFallback: pageTranslation.locale !== locale,
        availableLocales: alternates.map((item) => item.locale),
        alternates,
        title: pageTranslation.title,
        metaTitle: pageTranslation.metaTitle || null,
        metaDescription: pageTranslation.metaDescription || null,
        sections,
    };
}
