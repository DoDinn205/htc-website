import Link from 'next/link';
import { Button } from '@/components/Button';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import {
  alternatePaths, contentUi, sectionBase,
  type NewsDetail, type NewsList, type ServiceDetail, type ServiceSummary,
} from '@/lib/content-api';
import type { Locale } from '@/lib/i18n';
import { optimizeImage } from '@/lib/image';

function Shell({ locale, switchPaths, children }: { locale: Locale; switchPaths: Partial<Record<Locale, string>>; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader locale={locale} switchPaths={switchPaths} />
      <main id="content">{children}</main>
      <SiteFooter locale={locale} />
    </>
  );
}

const listSwitch = (section: keyof typeof sectionBase) => ({
  vi: `/vi/${sectionBase[section].vi}`, en: `/en/${sectionBase[section].en}`,
});

const formatDate = (iso: string | null, locale: Locale) =>
  iso ? new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', { dateStyle: 'long' }).format(new Date(iso)) : '';

const paragraphs = (text: string) => text.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>);

// ---------------- Dịch vụ ----------------
export function ServiceListView({ items, locale }: { items: ServiceSummary[]; locale: Locale }) {
  const ui = contentUi[locale];

  return (
    <Shell locale={locale} switchPaths={listSwitch('services')}>
      <section className="section">
        <div className="container">
          <header className="section-heading">
            <h1 className="page-title">{ui.servicesTitle}</h1>
            <p className="section-heading__subtitle">{ui.servicesIntro}</p>
          </header>
          {items.length > 0 ? (
            <ul className="cards service-list">
              {items.map((service) => (
                <li className="card service-item" key={service.id}>
                  <Link className="service-item__link" href={`/${locale}/${sectionBase.services[locale]}/${service.slug}`}>
                    <h3>{service.name}</h3>
                    {service.summary ? <p>{service.summary}</p> : null}
                    <span className="service-item__more">{ui.readMore} →</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="muted-text">{ui.servicesEmpty}</p>}
        </div>
      </section>
    </Shell>
  );
}

export function ServiceDetailView({ service, locale }: { service: ServiceDetail; locale: Locale }) {
  const ui = contentUi[locale];

  return (
    <Shell locale={locale} switchPaths={alternatePaths('services', service.alternates)}>
      <article className="section">
        <div className="container article">
          <Link className="back-link" href={`/${locale}/${sectionBase.services[locale]}`}>{ui.servicesBack}</Link>
          <h1 className="page-title">{service.name}</h1>
          {service.summary ? <p className="article__lead">{service.summary}</p> : null}
          {service.description ? <div className="prose">{paragraphs(service.description)}</div> : null}
          <aside className="cta-box">
            <p>{ui.contactCta}</p>
            <Button href={locale === 'vi' ? '/lien-he' : '/contact'} label={ui.contactLabel} locale={locale} />
          </aside>
        </div>
      </article>
    </Shell>
  );
}

// ---------------- Tin tức ----------------
export function NewsListView({ list, locale }: { list: NewsList | null; locale: Locale }) {
  const ui = contentUi[locale];
  const base = `/${locale}/${sectionBase.news[locale]}`;

  return (
    <Shell locale={locale} switchPaths={listSwitch('news')}>
      <section className="section">
        <div className="container">
          <header className="section-heading">
            <h1 className="page-title">{ui.newsTitle}</h1>
            <p className="section-heading__subtitle">{ui.newsIntro}</p>
          </header>

          {list && list.items.length > 0 ? (
            <ul className="cards project-cards">
              {list.items.map((article) => (
                <li className="card project-card" key={article.id}>
                  <Link className="project-card__link" href={`${base}/${article.slug}`}>
                    {article.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="project-card__image" src={optimizeImage(article.cover.url, 800)} alt={article.cover.alt ?? ''} loading="lazy" />
                    ) : <div className="project-card__image project-card__image--empty" aria-hidden />}
                    <div className="project-card__body">
                      <span className="project-card__meta"><time dateTime={article.publishedAt ?? undefined}>{formatDate(article.publishedAt, locale)}</time></span>
                      <h3>{article.title}</h3>
                      {article.excerpt ? <p>{article.excerpt}</p> : null}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="muted-text">{ui.newsEmpty}</p>}

          {list && list.pagination.totalPages > 1 ? (
            <nav className="pager" aria-label="Pagination">
              {list.pagination.page > 1 ? <Link className="btn btn--ghost" href={`${base}?page=${list.pagination.page - 1}`}>{ui.prev}</Link> : null}
              <span>{list.pagination.page} / {list.pagination.totalPages}</span>
              {list.pagination.page < list.pagination.totalPages ? <Link className="btn btn--ghost" href={`${base}?page=${list.pagination.page + 1}`}>{ui.next}</Link> : null}
            </nav>
          ) : null}
        </div>
      </section>
    </Shell>
  );
}

export function NewsDetailView({ article, locale }: { article: NewsDetail; locale: Locale }) {
  const ui = contentUi[locale];

  return (
    <Shell locale={locale} switchPaths={alternatePaths('news', article.alternates)}>
      <article className="section">
        <div className="container article">
          <Link className="back-link" href={`/${locale}/${sectionBase.news[locale]}`}>{ui.newsBack}</Link>
          <h1 className="page-title">{article.title}</h1>
          <p className="article__meta"><time dateTime={article.publishedAt ?? undefined}>{formatDate(article.publishedAt, locale)}</time></p>
          {article.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="project-detail__cover" src={optimizeImage(article.cover.url, 1600)} alt={article.cover.alt ?? article.title} />
          ) : null}
          {/* Nội dung đã được lọc bằng allow-list ở server (sanitize-html) trước khi lưu */}
          <div className="prose" dangerouslySetInnerHTML={{ __html: article.content }} />
        </div>
      </article>
    </Shell>
  );
}
