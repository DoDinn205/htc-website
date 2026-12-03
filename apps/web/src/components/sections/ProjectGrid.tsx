import { text } from '@/lib/content';
import { Button } from '@/components/Button';
import { ProjectCard } from '@/components/ProjectViews';
import { SectionHeading } from '@/components/SectionHeading';
import { getProjects, projectsBase, projectUi, type ProjectSummary } from '@/lib/projects';
import type { SectionProps } from './types';

// Hiển thị tối đa 6 dự án đã xuất bản (ưu tiên dự án nổi bật). Server component bất đồng bộ.
export async function ProjectGrid({ content, locale }: SectionProps) {
  let projects: ProjectSummary[] = [];

  try {
    projects = (await getProjects(locale, { limit: 6 }))?.items ?? [];
  } catch {
    // API lỗi: vẫn hiển thị tiêu đề và nút, không làm hỏng cả trang chủ
  }

  return (
    <section className="section">
      <div className="container project-grid">
        <SectionHeading
          eyebrow={text(content, 'eyebrow')}
          heading={text(content, 'heading')}
          subtitle={text(content, 'subtitle')}
        />
        {projects.length > 0 ? (
          <ul className="cards project-cards">
            {projects.map((project) => <ProjectCard key={project.id} project={project} locale={locale} />)}
          </ul>
        ) : null}
        <Button
          href={text(content, 'viewAllUrl') || `/${projectsBase[locale]}`}
          label={text(content, 'viewAllLabel') || projectUi[locale].viewAll}
          locale={locale}
          variant="ghost"
        />
      </div>
    </section>
  );
}
