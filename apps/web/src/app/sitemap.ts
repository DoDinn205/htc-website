import type { MetadataRoute } from 'next';
import { sectionBase } from '@/lib/content-api';
import { locales, type Locale } from '@/lib/i18n';
import { projectsBase } from '@/lib/projects';
import { SITE_URL } from '@/lib/url';

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';

type Item = {
  type: 'page' | 'project' | 'service' | 'news' | 'job';
  home: boolean;
  updatedAt: string;
  translations: { locale: Locale; slug: string }[];
};

// Sitemap sinh lúc yêu cầu từ dữ liệu đã xuất bản; mỗi mục có hreflang cho các ngôn ngữ hiện có.
export const dynamic = 'force-dynamic';

const detailBase: Record<Exclude<Item['type'], 'page'>, Record<Locale, string>> = {
  project: projectsBase,
  service: sectionBase.services,
  news: sectionBase.news,
  job: sectionBase.careers,
};

function pathFor(item: Item, locale: Locale, slug: string) {
  if (item.type === 'page') return item.home ? `/${locale}` : `/${locale}/${slug}`;

  return `/${locale}/${detailBase[item.type][locale]}/${slug}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  const url = (path: string) => `${SITE_URL}${path}`;

  // Các trang danh sách cố định
  const lists = [projectsBase, sectionBase.services, sectionBase.news, sectionBase.careers, sectionBase.contact];
  for (const base of lists) {
    const languages = Object.fromEntries(locales.map((l) => [l, url(`/${l}/${base[l]}`)]));
    for (const l of locales) entries.push({ url: url(`/${l}/${base[l]}`), alternates: { languages } });
  }

  try {
    const response = await fetch(`${API_URL}/public/sitemap`, { next: { revalidate: 300 } });

    if (response.ok) {
      const { items } = (await response.json()) as { items: Item[] };

      for (const item of items) {
        const languages = Object.fromEntries(item.translations.map((t) => [t.locale, url(pathFor(item, t.locale, t.slug))]));

        for (const t of item.translations) {
          entries.push({
            url: url(pathFor(item, t.locale, t.slug)),
            lastModified: new Date(item.updatedAt),
            alternates: { languages },
            priority: item.home ? 1 : undefined,
          });
        }
      }
    }
  } catch {
    // API chưa sẵn sàng: vẫn trả về các trang danh sách cố định
  }

  return entries;
}
