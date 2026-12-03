import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageView } from '@/components/PageView';
import { getHomePage } from '@/lib/api';
import { isLocale } from '@/lib/i18n';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) return {};

  const page = await getHomePage(locale);

  return page ? buildMetadata(page) : {};
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;

  if (!isLocale(locale)) notFound();

  const page = await getHomePage(locale);

  if (!page) notFound();

  return <PageView page={page} locale={locale} />;
}
