import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JobDetailView } from '@/components/ContentViews';
import { alternatePaths, getJob } from '@/lib/content-api';

type Props = { params: Promise<{ locale: string; slug: string }> };

const LOCALE = 'vi';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;

  if (locale !== LOCALE) return {};

  const job = await getJob(slug, LOCALE);

  if (!job) return {};

  const paths = alternatePaths('careers', job.alternates);

  return {
    title: `${job.title} | HTC`,
    alternates: { canonical: paths[LOCALE], languages: paths as Record<string, string> },
  };
}

export default async function JobPage({ params }: Props) {
  const { locale, slug } = await params;

  if (locale !== LOCALE) notFound();

  const job = await getJob(slug, LOCALE);

  if (!job) notFound();

  return <JobDetailView job={job} locale={LOCALE} />;
}
