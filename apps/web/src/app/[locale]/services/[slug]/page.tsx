import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ServiceDetailView } from '@/components/ContentViews';
import { alternatePaths, getService } from '@/lib/content-api';

type Props = { params: Promise<{ locale: string; slug: string }> };

const LOCALE = 'en';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;

  if (locale !== LOCALE) return {};

  const service = await getService(slug, LOCALE);

  if (!service) return {};

  const paths = alternatePaths('services', service.alternates);

  return {
    title: `${service.name} | HTC`,
    description: service.summary || undefined,
    alternates: { canonical: paths[LOCALE], languages: paths as Record<string, string> },
  };
}

export default async function ServicePage({ params }: Props) {
  const { locale, slug } = await params;

  if (locale !== LOCALE) notFound();

  const service = await getService(slug, LOCALE);

  if (!service) notFound();

  return <ServiceDetailView service={service} locale={LOCALE} />;
}
