import { pagePaths, type PublicPage } from '@/lib/api';
import type { Locale } from '@/lib/i18n';
import { SectionRenderer } from './SectionRenderer';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

export function PageView({ page, locale }: { page: PublicPage; locale: Locale }) {
  return (
    <>
      <SiteHeader locale={locale} switchPaths={pagePaths(page)} />
      <main id="content">
        <SectionRenderer sections={page.sections} locale={locale} />
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
