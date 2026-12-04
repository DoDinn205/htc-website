import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ServiceListView } from '@/components/ContentViews';
import { contentUi, getServices } from '@/lib/content-api';

type Props = { params: Promise<{ locale: string }> };

// Mục này chỉ tồn tại ở ngôn ngữ "en" (đường dẫn /en/services).
const LOCALE = 'en';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  if (locale !== LOCALE) return {};

  return {
    title: `${contentUi[LOCALE].servicesTitle} | HTC`,
    description: contentUi[LOCALE].servicesIntro,
    alternates: { canonical: '/en/services', languages: { vi: '/vi/dich-vu', en: '/en/services' } },
  };
}

export default async function ServicesPage({ params }: Props) {
  const { locale } = await params;

  if (locale !== LOCALE) notFound();

  const data = await getServices(LOCALE);

  return <ServiceListView items={data?.items ?? []} locale={LOCALE} />;
}
