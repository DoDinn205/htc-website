import type { Metadata } from 'next';
import { pagePaths, type PublicPage } from './api';

export function buildMetadata(page: PublicPage): Metadata {
  const paths = pagePaths(page);
  const languages = Object.fromEntries(
    Object.entries(paths).filter((entry): entry is [string, string] => Boolean(entry[1])),
  );

  return {
    title: page.metaTitle ?? `${page.title} | HTC`,
    description: page.metaDescription ?? undefined,
    alternates: {
      canonical: paths[page.locale],
      languages,
    },
    // Trang đang hiển thị bằng ngôn ngữ dự phòng thì không cho lập chỉ mục trùng nội dung
    robots: page.isFallback ? { index: false, follow: true } : undefined,
  };
}
