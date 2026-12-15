import { CaptionedGallery, RichText } from '@/components/RichText';
import Link from 'next/link';
import { Button } from '@/components/Button';
import { SiteFooter } from '@/components/SiteFooter';
import { ContactForm } from '@/components/ContactForm';
import { JsonLd } from '@/components/JsonLd';
import { SiteHeader } from '@/components/SiteHeader';
import {
  alternatePaths, careersUi, contactUi, contentUi, sectionBase,
  topicFromApi, topicKeys, topicUi,
  type JobDetail, type JobSummary, type NewsDetail, type NewsList, type ServiceDetail, type ServiceSummary, type TopicKey,
} from '@/lib/content-api';
import type { Locale } from '@/lib/i18n';
import { optimizeImage } from '@/lib/image';
import { pick, type Site } from '@/lib/site';
import { absoluteUrl } from '@/lib/url';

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
                    {service.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="service-item__cover" src={optimizeImage(service.cover.url, 700)} alt="" loading="lazy" />
                    ) : null}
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
          {service.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="project-detail__cover" src={optimizeImage(service.cover.url, 1600)} alt={service.cover.alt ?? service.name} />
          ) : null}
          {service.description ? <RichText html={service.description} /> : null}
          <CaptionedGallery images={service.gallery ?? []} optimize={(url) => optimizeImage(url, 900)} />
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
export function NewsListView({ list, locale, topic }: { list: NewsList | null; locale: Locale; topic?: TopicKey }) {
  const ui = contentUi[locale];
  const topics = topicUi[locale];
  const base = `/${locale}/${sectionBase.news[locale]}`;
  const pageHref = (page: number) => `${base}?${new URLSearchParams({ ...(topic ? { topic } : {}), page: String(page) })}`;

  return (
    <Shell locale={locale} switchPaths={listSwitch('news')}>
      <section className="section">
        <div className="container">
          <header className="section-heading">
            <h1 className="page-title">{ui.newsTitle}</h1>
            <p className="section-heading__subtitle">{ui.newsIntro}</p>
          </header>

          <ul className="stage-tabs" aria-label={ui.newsTitle}>
            <li><Link className="stage-tab" aria-current={!topic ? 'true' : undefined} href={base}>{ui.topicAll}</Link></li>
            {topicKeys.map((key) => (
              <li key={key}><Link className="stage-tab" aria-current={topic === key ? 'true' : undefined} href={`${base}?${new URLSearchParams({ topic: key })}`}>{topics[key]}</Link></li>
            ))}
          </ul>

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
                      <span className="project-card__meta">
                        {article.topics.map((t) => <span key={t} className={`topic-tag topic-tag--${topicFromApi(t)}`}>{topics[topicFromApi(t)]}</span>)}
                        <time dateTime={article.publishedAt ?? undefined}>{formatDate(article.publishedAt, locale)}</time>
                      </span>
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
              {list.pagination.page > 1 ? <Link className="btn btn--ghost" href={pageHref(list.pagination.page - 1)}>{ui.prev}</Link> : null}
              <span>{list.pagination.page} / {list.pagination.totalPages}</span>
              {list.pagination.page < list.pagination.totalPages ? <Link className="btn btn--ghost" href={pageHref(list.pagination.page + 1)}>{ui.next}</Link> : null}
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
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: article.title,
        inLanguage: locale,
        mainEntityOfPage: absoluteUrl(`/${locale}/${sectionBase.news[locale]}/${article.slug}`),
        ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
        ...(article.cover ? { image: [article.cover.url] } : {}),
        ...(article.excerpt ? { description: article.excerpt } : {}),
        publisher: { '@type': 'Organization', name: 'HTC' },
      }} />
      <article className="section">
        <div className="container article">
          <Link className="back-link" href={`/${locale}/${sectionBase.news[locale]}`}>{ui.newsBack}</Link>
          <h1 className="page-title">{article.title}</h1>
          <p className="article__meta">
            {article.topics.map((t) => (
              <Link key={t} className={`topic-tag topic-tag--${topicFromApi(t)}`} href={`/${locale}/${sectionBase.news[locale]}?${new URLSearchParams({ topic: topicFromApi(t) })}`}>{topicUi[locale][topicFromApi(t)]}</Link>
            ))}
            <time dateTime={article.publishedAt ?? undefined}>{formatDate(article.publishedAt, locale)}</time>
          </p>
          {article.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="project-detail__cover" src={optimizeImage(article.cover.url, 1600)} alt={article.cover.alt ?? article.title} />
          ) : null}
          {/* Nội dung đã được lọc bằng allow-list ở server (sanitize-html) trước khi lưu */}
          <div className="prose" dangerouslySetInnerHTML={{ __html: article.content }} />
          <CaptionedGallery images={article.gallery ?? []} optimize={(url) => optimizeImage(url, 900)} />
        </div>
      </article>
    </Shell>
  );
}

// ---------------- Tuyển dụng ----------------
const jobMeta = (job: JobSummary) => [job.department, job.location, job.employmentType].filter(Boolean).join(' · ');

export function JobListView({ items, locale, unavailable = false }: { items: JobSummary[]; locale: Locale; unavailable?: boolean }) {
  const ui = careersUi[locale];

  return (
    <Shell locale={locale} switchPaths={listSwitch('careers')}>
      <section className="section">
        <div className="container">
          <header className="section-heading">
            <h1 className="page-title">{ui.title}</h1>
            <p className="section-heading__subtitle">{ui.intro}</p>
          </header>
          {items.length > 0 ? (
            <ul className="job-list">
              {items.map((job) => (
                <li className="card job-item" key={job.id}>
                  <Link className="job-item__link" href={`/${locale}/${sectionBase.careers[locale]}/${job.slug}`}>
                    <div>
                      <h3>{job.title}</h3>
                      {jobMeta(job) ? <p>{jobMeta(job)}</p> : null}
                    </div>
                    {job.expiresAt ? <span className="job-item__deadline">{ui.deadline}: {formatDate(job.expiresAt, locale)}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="muted-text">{unavailable ? ui.unavailable : ui.empty}</p>}
        </div>
      </section>
    </Shell>
  );
}

export function JobDetailView({ job, locale }: { job: JobDetail; locale: Locale }) {
  const ui = careersUi[locale];

  return (
    <Shell locale={locale} switchPaths={alternatePaths('careers', job.alternates)}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'JobPosting',
        title: job.title,
        description: job.description,
        inLanguage: locale,
        hiringOrganization: { '@type': 'Organization', name: 'HTC' },
        ...(job.datePosted ? { datePosted: job.datePosted } : {}),
        ...(job.expiresAt ? { validThrough: job.expiresAt } : {}),
        ...(job.location ? { jobLocation: { '@type': 'Place', address: job.location } } : {}),
        ...(job.department ? { occupationalCategory: job.department } : {}),
      }} />
      <article className="section">
        <div className="container article">
          <Link className="back-link" href={`/${locale}/${sectionBase.careers[locale]}`}>{ui.back}</Link>
          <h1 className="page-title">{job.title}</h1>
          {jobMeta(job) ? <p className="article__meta">{jobMeta(job)}</p> : null}
          {job.expiresAt ? <p className="article__meta">{ui.deadline}: {formatDate(job.expiresAt, locale)}</p> : null}
          {/* Mô tả đã được lọc bằng allow-list ở server (sanitize-html) trước khi lưu */}
          <div className="prose" dangerouslySetInnerHTML={{ __html: job.description }} />
          <aside className="cta-box">
            <p>{ui.howTo}</p>
            <Button href={`/${sectionBase.contact[locale]}`} label={ui.contact} locale={locale} />
          </aside>
        </div>
      </article>
    </Shell>
  );
}

// ---------------- Liên hệ ----------------
export function ContactView({ locale, site }: { locale: Locale; site?: Site }) {
  const ui = contactUi[locale];
  const contact = site?.settings.contact ?? {};
  const address = pick(contact.address, locale);
  const hours = pick(contact.workingHours, locale);

  return (
    <Shell locale={locale} switchPaths={listSwitch('contact')}>
      <section className="section">
        <div className="container article">
          <header className="section-heading">
            <h1 className="page-title">{ui.title}</h1>
            <p className="section-heading__subtitle">{ui.intro}</p>
          </header>
          {address || hours || contact.phone || contact.hotline || contact.email ? (
            <ul className="contact-info">
              {address ? <li><strong>{ui.address}</strong>{address}</li> : null}
              {hours ? <li><strong>{ui.hours}</strong>{hours}</li> : null}
              {contact.phone ? <li><strong>{ui.phone}</strong><a href={`tel:${contact.phone.replace(/[^0-9+]/g, '')}`}>{contact.phone}</a></li> : null}
              {contact.hotline ? <li><strong>Hotline</strong><a href={`tel:${contact.hotline.replace(/[^0-9+]/g, '')}`}>{contact.hotline}</a></li> : null}
              {contact.email ? <li><strong>{ui.email}</strong><a href={`mailto:${contact.email}`}>{contact.email}</a></li> : null}
            </ul>
          ) : null}
          <ContactForm locale={locale} />
        </div>
      </section>
    </Shell>
  );
}
