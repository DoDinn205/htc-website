import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContactView } from '@/components/ContentViews';
import { contactUi } from '@/lib/content-api';
import { getSite } from '@/lib/site';

type Props = { params: Promise<{ locale: string }> };

// Mục này chỉ tồn tại ở ngôn ngữ "vi" (đường dẫn /vi/lien-he).
const LOCALE = 'vi';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  if (locale !== LOCALE) return {};

  return {
    title: `${contactUi[LOCALE].title} | HTC`,
    description: contactUi[LOCALE].intro,
    alternates: { canonical: '/vi/lien-he', languages: { vi: '/vi/lien-he', en: '/en/contact' } },
  };
}

export default async function ContactPage({ params }: Props) {
  const { locale } = await params;

  if (locale !== LOCALE) notFound();

  return <ContactView locale={LOCALE} site={await getSite(LOCALE)} />;
}
