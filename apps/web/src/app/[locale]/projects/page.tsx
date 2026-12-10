import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProjectListView } from '@/components/ProjectViews';
import { isLocale } from '@/lib/i18n';
import { getProjects, parseStage, projectUi } from '@/lib/projects';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string; category?: string; stage?: string }>;
};

// Mục này chỉ tồn tại ở ngôn ngữ "en" (đường dẫn /en/projects); ngôn ngữ khác dùng đường dẫn riêng.
const LOCALE = 'en';

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params;

  if (locale !== LOCALE) return {};

  return {
    title: `${projectUi[LOCALE].title} | HTC`,
    description: projectUi[LOCALE].intro,
    alternates: { canonical: '/en/projects', languages: { vi: '/vi/du-an', en: '/en/projects' } },
  };
}

export default async function ProjectsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { page, category, stage: stageParam } = await searchParams;

  if (!isLocale(locale) || locale !== LOCALE) notFound();

  const pageNumber = Math.max(1, Number.parseInt(page ?? '1', 10) || 1);
  const stage = parseStage(stageParam);
  const list = await getProjects(LOCALE, { page: pageNumber, category: category?.slice(0, 100), stage });

  return <ProjectListView list={list} locale={LOCALE} category={category} stage={stage} />;
}
