import { locales, type Locale } from './i18n';

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';
const REVALIDATE_SECONDS = 30;

// Đường dẫn gốc từng mục theo ngôn ngữ (khớp với menu trong lib/i18n.ts)
export const sectionBase = {
  services: { vi: 'dich-vu', en: 'services' },
  news: { vi: 'tin-tuc', en: 'news' },
} as const satisfies Record<string, Record<Locale, string>>;

export const contentUi: Record<Locale, {
  servicesTitle: string; servicesIntro: string; servicesEmpty: string; servicesBack: string; contactCta: string; contactLabel: string;
  newsTitle: string; newsIntro: string; newsEmpty: string; newsBack: string; prev: string; next: string; readMore: string;
}> = {
  vi: {
    servicesTitle: 'Dịch vụ', servicesIntro: 'Các lĩnh vực và dịch vụ HTC cung cấp.', servicesEmpty: 'Chưa có dịch vụ nào được công bố.',
    servicesBack: '← Tất cả dịch vụ', contactCta: 'Bạn cần tư vấn về dịch vụ này?', contactLabel: 'Liên hệ với HTC',
    newsTitle: 'Tin tức', newsIntro: 'Hoạt động và thông tin mới từ HTC.', newsEmpty: 'Chưa có bài viết nào được đăng.',
    newsBack: '← Tất cả tin tức', prev: '← Trước', next: 'Sau →', readMore: 'Đọc tiếp',
  },
  en: {
    servicesTitle: 'Services', servicesIntro: 'The fields and services HTC provides.', servicesEmpty: 'No services have been published yet.',
    servicesBack: '← All services', contactCta: 'Need advice on this service?', contactLabel: 'Contact HTC',
    newsTitle: 'News', newsIntro: 'Updates and activities from HTC.', newsEmpty: 'No articles have been posted yet.',
    newsBack: '← All news', prev: '← Previous', next: 'Next →', readMore: 'Read more',
  },
};

export type ServiceSummary = { id: string; slug: string; name: string; summary: string | null };
export type ServiceDetail = {
  id: string; locale: Locale; slug: string; name: string; summary: string | null; description: string | null;
  alternates: { locale: Locale; slug: string }[];
};
export type NewsSummary = {
  id: string; slug: string; title: string; excerpt: string | null; publishedAt: string | null;
  cover: { url: string; alt: string | null } | null;
};
export type NewsList = { locale: Locale; items: NewsSummary[]; pagination: { page: number; limit: number; total: number; totalPages: number } };
export type NewsDetail = {
  id: string; locale: Locale; slug: string; title: string; excerpt: string | null; content: string;
  metaTitle: string | null; metaDescription: string | null; publishedAt: string | null;
  cover: { url: string; alt: string | null } | null; alternates: { locale: Locale; slug: string }[];
};

async function get<T>(path: string): Promise<T | null> {
  const response = await fetch(`${API_URL}${path}`, { next: { revalidate: REVALIDATE_SECONDS } });

  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`API ${path} responded ${response.status}`);

  return (await response.json()) as T;
}

export const getServices = (locale: Locale) => get<{ items: ServiceSummary[] }>(`/public/services?locale=${locale}`);
export const getService = (slug: string, locale: Locale) => get<ServiceDetail>(`/public/services/${encodeURIComponent(slug)}?locale=${locale}`);
export const getNewsList = (locale: Locale, page = 1) => get<NewsList>(`/public/news?locale=${locale}&page=${page}&limit=9`);
export const getNews = (slug: string, locale: Locale) => get<NewsDetail>(`/public/news/${encodeURIComponent(slug)}?locale=${locale}`);

/** Đường dẫn của một nội dung ở từng ngôn ngữ có bản dịch, dùng cho nút đổi ngôn ngữ và hreflang */
export function alternatePaths(section: keyof typeof sectionBase, alternates: { locale: Locale; slug: string }[]) {
  const paths: Partial<Record<Locale, string>> = {};

  for (const locale of locales) {
    const alt = alternates.find((item) => item.locale === locale);
    if (alt) paths[locale] = `/${locale}/${sectionBase[section][locale]}/${alt.slug}`;
  }

  return paths;
}
