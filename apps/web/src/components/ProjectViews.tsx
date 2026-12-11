import { RichText } from '@/components/RichText';
import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import type { Locale } from '@/lib/i18n';
import { optimizeImage } from '@/lib/image';
import { projectUi, projectsBase, stageFromApi, stageKeys, type ProjectDetail, type ProjectList, type ProjectSummary, type StageKey } from '@/lib/projects';

export function ProjectCard({ project, locale }: { project: ProjectSummary; locale: Locale }) {
  const href = `/${locale}/${projectsBase[locale]}/${project.slug}`;
  const stage = stageFromApi(project.stage);

  return (
    <li className="card project-card">
      <Link className="project-card__link" href={href}>
        {project.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="project-card__image" src={optimizeImage(project.cover.url, 800)} alt={project.cover.alt ?? ''} loading="lazy" />
        ) : (
          <div className="project-card__image project-card__image--empty" aria-hidden />
        )}
        <span className={`stage-badge stage-badge--${stage}`}>{projectUi[locale].stages[stage]}</span>
        <div className="project-card__body">
          {project.category ? <span className="project-card__meta">{project.category}</span> : null}
          <h3>{project.name}</h3>
          {project.location ? <p>{project.location}</p> : null}
        </div>
      </Link>
    </li>
  );
}

export function ProjectListView({ list, locale, category, stage }: { list: ProjectList | null; locale: Locale; category?: string; stage?: StageKey }) {
  const ui = projectUi[locale];
  const base = `/${locale}/${projectsBase[locale]}`;
  // Giữ nguyên bộ lọc đang chọn khi chuyển trang hoặc đổi bộ lọc khác
  const hrefFor = (next: { category?: string; stage?: StageKey; page?: number }) => {
    const params = new URLSearchParams({
      ...(next.category ? { category: next.category } : {}),
      ...(next.stage ? { stage: next.stage } : {}),
      ...(next.page && next.page > 1 ? { page: String(next.page) } : {}),
    });

    return params.size ? `${base}?${params}` : base;
  };
  const pageHref = (page: number) => hrefFor({ category, stage, page });

  return (
    <>
      <SiteHeader locale={locale} switchPaths={{ vi: `/vi/${projectsBase.vi}`, en: `/en/${projectsBase.en}` }} />
      <main id="content">
        <section className="section">
          <div className="container">
            <header className="section-heading">
              <h1 className="page-title">{ui.title}</h1>
              <p className="section-heading__subtitle">{ui.intro}</p>
            </header>

            <ul className="stage-tabs" aria-label={ui.stageLabel}>
              <li><Link className="stage-tab" aria-current={!stage ? 'true' : undefined} href={hrefFor({ category })}>{ui.all}</Link></li>
              {stageKeys.map((key) => (
                <li key={key}>
                  <Link className="stage-tab" aria-current={stage === key ? 'true' : undefined} href={hrefFor({ category, stage: key })}>{ui.stages[key]}</Link>
                </li>
              ))}
            </ul>

            {list && list.categories.length > 0 ? (
              <ul className="filters" aria-label={ui.category}>
                <li><Link className="chip" aria-current={!category ? 'true' : undefined} href={hrefFor({ stage })}>{ui.all}</Link></li>
                {list.categories.map((item) => (
                  <li key={item}>
                    <Link className="chip" aria-current={category === item ? 'true' : undefined} href={hrefFor({ category: item, stage })}>{item}</Link>
                  </li>
                ))}
              </ul>
            ) : null}

            {list && list.items.length > 0 ? (
              <ul className="cards project-cards">
                {list.items.map((project) => <ProjectCard key={project.id} project={project} locale={locale} />)}
              </ul>
            ) : (
              <p className="muted-text">{ui.empty}</p>
            )}

            {list && list.pagination.totalPages > 1 ? (
              <nav className="pager" aria-label="Pagination">
                {list.pagination.page > 1 ? <Link className="btn btn--ghost" href={pageHref(list.pagination.page - 1)}>{ui.prev}</Link> : null}
                <span>{list.pagination.page} / {list.pagination.totalPages}</span>
                {list.pagination.page < list.pagination.totalPages ? <Link className="btn btn--ghost" href={pageHref(list.pagination.page + 1)}>{ui.next}</Link> : null}
              </nav>
            ) : null}
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}

export function ProjectDetailView({ project, locale, switchPaths }: {
  project: ProjectDetail; locale: Locale; switchPaths: Partial<Record<Locale, string>>;
}) {
  const ui = projectUi[locale];
  const facts: [string, string | null][] = [[ui.stageLabel, ui.stages[stageFromApi(project.stage)]], [ui.category, project.category], [ui.location, project.location], [ui.client, project.client]];
  const dateFormat = new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', { year: 'numeric', month: 'long' });

  return (
    <>
      <SiteHeader locale={locale} switchPaths={switchPaths} />
      <main id="content">
        <article className="section">
          <div className="container project-detail">
            <Link className="back-link" href={`/${locale}/${projectsBase[locale]}`}>{ui.back}</Link>
            <h1 className="page-title">{project.name}</h1>

            {project.cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="project-detail__cover" src={optimizeImage(project.cover.url, 1600)} alt={project.cover.alt ?? project.name} />
            ) : null}

            <div className="project-detail__grid">
              {project.description ? (
                <RichText className="project-detail__text prose" html={project.description} />
              ) : <div />}

              <dl className="facts">
                {facts.filter(([, value]) => value).map(([label, value]) => (
                  <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                ))}
              </dl>
            </div>

            {project.milestones.length > 0 ? (
              <section aria-labelledby="timeline">
                <h2 id="timeline" className="subhead">{ui.timeline}</h2>
                <ol className="timeline">
                  {project.milestones.map((m) => (
                    <li key={m.id}>
                      {m.eventDate ? <time dateTime={m.eventDate}>{dateFormat.format(new Date(m.eventDate))}</time> : null}
                      <strong>{m.title}</strong>
                      {m.description ? <RichText html={m.description} /> : null}
                      {m.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className="timeline__image" src={optimizeImage(m.image.url, 700)} alt={m.image.alt ?? m.title} loading="lazy" />
                      ) : null}
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            {project.gallery.length > 0 ? (
              <section aria-labelledby="gallery">
                <h2 id="gallery" className="subhead">{ui.gallery}</h2>
                <ul className="gallery">
                  {project.gallery.map((image) => (
                    <li key={image.id}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={optimizeImage(image.url, 900)} alt={image.alt ?? image.caption ?? ''} loading="lazy" />
                      {image.caption ? <p className="gallery__caption">{image.caption}</p> : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </article>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
