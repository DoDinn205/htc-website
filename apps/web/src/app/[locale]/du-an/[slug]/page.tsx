import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProjectDetailView } from '@/components/ProjectViews';
import { getProject, projectPaths } from '@/lib/projects';

type Props = { params: Promise<{ locale: string; slug: string }> };

const LOCALE = 'vi';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;

  if (locale !== LOCALE) return {};

  const project = await getProject(slug, LOCALE);

  if (!project) return {};

  const paths = projectPaths(project);

  return {
    title: project.metaTitle || `${project.name} | HTC`,
    description: project.metaDescription || project.description?.slice(0, 160) || undefined,
    alternates: { canonical: paths[LOCALE], languages: paths as Record<string, string> },
    openGraph: project.cover ? { images: [project.cover.url] } : undefined,
  };
}

export default async function ProjectPage({ params }: Props) {
  const { locale, slug } = await params;

  if (locale !== LOCALE) notFound();

  const project = await getProject(slug, LOCALE);

  if (!project) notFound();

  return <ProjectDetailView project={project} locale={LOCALE} switchPaths={projectPaths(project)} />;
}
