import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NewsDetailView } from '@/components/ContentViews';
import { alternatePaths, getNews } from '@/lib/content-api';

type Props = { params: Promise<{ locale: string; slug: string }> };

const LOCALE = 'vi';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;

  if (locale !== LOCALE) return {};

  const article = await getNews(slug, LOCALE);

  if (!article) return {};

  const paths = alternatePaths('news', article.alternates);

  return {
    title: article.metaTitle || `${article.title} | HTC`,
    description: article.metaDescription || article.excerpt || undefined,
    alternates: { canonical: paths[LOCALE], languages: paths as Record<string, string> },
    openGraph: article.cover ? { images: [article.cover.url] } : undefined,
  };
}

export default async function NewsArticlePage({ params }: Props) {
  const { locale, slug } = await params;

  if (locale !== LOCALE) notFound();

  const article = await getNews(slug, LOCALE);

  if (!article) notFound();

  return <NewsDetailView article={article} locale={LOCALE} />;
}
