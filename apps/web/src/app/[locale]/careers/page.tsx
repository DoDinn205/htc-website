import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JobListView } from '@/components/ContentViews';
import { careersUi, getJobs } from '@/lib/content-api';

type Props = { params: Promise<{ locale: string }> };

// Mục này chỉ tồn tại ở ngôn ngữ "en" (đường dẫn /en/careers).
const LOCALE = 'en';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  if (locale !== LOCALE) return {};

  return {
    title: `${careersUi[LOCALE].title} | HTC`,
    description: careersUi[LOCALE].intro,
    alternates: { canonical: '/en/careers', languages: { vi: '/vi/tuyen-dung', en: '/en/careers' } },
  };
}

export default async function CareersPage({ params }: Props) {
  const { locale } = await params;

  if (locale !== LOCALE) notFound();

  const data = await getJobs(LOCALE);

  return <JobListView items={data?.items ?? []} locale={LOCALE} unavailable={data === null} />;
}
