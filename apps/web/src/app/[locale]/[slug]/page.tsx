import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageView } from '@/components/PageView';
import { getPageBySlug } from '@/lib/api';
import { isLocale } from '@/lib/i18n';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;

  if (!isLocale(locale)) return {};

  const page = await getPageBySlug(slug, locale);

  return page ? buildMetadata(page) : {};
}

export default async function CmsPage({ params }: Props) {
  const { locale, slug } = await params;

  if (!isLocale(locale)) notFound();

  const page = await getPageBySlug(slug, locale);

  if (!page) notFound();

  return <PageView page={page} locale={locale} />;
}
