import { locales, type Locale } from './i18n';
import type { Content } from './content';

// API_URL: địa chỉ API mà server Next.js gọi tới (trong Docker là http://api:4000/api/v1).
const API_URL =
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  'http://localhost:4000/api/v1';

// Cache ngắn: nội dung vừa xuất bản xuất hiện sau tối đa ngần này giây.
// (Sẽ thay bằng revalidate tức thì khi xuất bản ở bước sau.)
const REVALIDATE_SECONDS = 30;

export type PublicSection = {
  id: string;
  type: string;
  settings: unknown;
  content: Content;
  locale: Locale;
  isFallback: boolean;
};

export type PublicPage = {
  id: string;
  isHomePage: boolean;
  version: number;
  isPreview?: boolean;
  requestedLocale: Locale;
  locale: Locale;
  slug: string | null;
  isFallback: boolean;
  alternates: { locale: Locale; slug: string }[];
  title: string;
  metaTitle: string | null;
  metaDescription: string | null;
  sections: PublicSection[];
};

async function request(path: string): Promise<PublicPage | null> {
  const response = await fetch(`${API_URL}${path}`, {
    next: { revalidate: REVALIDATE_SECONDS },
  });

  if (response.status === 404) return null;

  if (!response.ok) {
    throw new Error(`API ${path} responded ${response.status}`);
  }

  return (await response.json()) as PublicPage;
}

export function getHomePage(locale: Locale) {
  return request(`/public/pages/home?locale=${locale}`);
}

export function getPageBySlug(slug: string, locale: Locale) {
  return request(`/public/pages/${encodeURIComponent(slug)}?locale=${locale}`);
}

/** Đường dẫn công khai của trang theo từng ngôn ngữ (chỉ gồm ngôn ngữ đã có bản xuất bản). */
export function pagePaths(page: PublicPage): Partial<Record<Locale, string>> {
  const paths: Partial<Record<Locale, string>> = {};

  for (const locale of locales) {
    const alternate = page.alternates.find((item) => item.locale === locale);

    if (!alternate) continue;

    paths[locale] = page.isHomePage ? `/${locale}` : `/${locale}/${alternate.slug}`;
  }

  return paths;
}
