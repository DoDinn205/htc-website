import { FooterView } from '@/components/SiteChrome';
import type { Locale } from '@/lib/i18n';
import { getSite } from '@/lib/site';

export async function SiteFooter({ locale }: { locale: Locale }) {
  return <FooterView locale={locale} site={await getSite(locale)} />;
}
