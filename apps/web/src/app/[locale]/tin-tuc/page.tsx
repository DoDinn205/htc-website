import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NewsListView } from '@/components/ContentViews';
import { contentUi, getNewsList, parseTopic } from '@/lib/content-api';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string; topic?: string }>;
};

// Mục này chỉ tồn tại ở ngôn ngữ "vi" (đường dẫn /vi/tin-tuc).
const LOCALE = 'vi';

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params;

  if (locale !== LOCALE) return {};

  return {
    title: `${contentUi[LOCALE].newsTitle} | HTC`,
    description: contentUi[LOCALE].newsIntro,
    alternates: { canonical: '/vi/tin-tuc', languages: { vi: '/vi/tin-tuc', en: '/en/news' } },
  };
}

export default async function NewsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { page, topic: topicParam } = await searchParams;

  if (locale !== LOCALE) notFound();

  const pageNumber = Math.max(1, Number.parseInt(page ?? '1', 10) || 1);

  const topic = parseTopic(topicParam);

  return <NewsListView list={await getNewsList(LOCALE, pageNumber, topic)} locale={LOCALE} topic={topic} />;
}
