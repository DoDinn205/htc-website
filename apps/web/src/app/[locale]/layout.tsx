import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Inter } from 'next/font/google';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { MotionEffects } from '@/components/MotionEffects';
import { isLocale } from '@/lib/i18n';
import { getSite, pick } from '@/lib/site';
import { SITE_URL } from '@/lib/url';
import '../globals.css';
import '../classification.css';
import '../richcontent.css';

const display = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const body = Inter({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-body',
  display: 'swap',
});

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) return { metadataBase: new URL(SITE_URL), title: 'HTC' };

  const { settings } = await getSite(locale);
  const name = pick(settings.general.companyName, locale) || 'HTC';
  const logo = settings.branding.logoUrl;
  const description = pick(settings.general.tagline, locale) || undefined;

  return {
    metadataBase: new URL(SITE_URL),
    title: name,
    description,
    openGraph: {
      type: 'website',
      siteName: name,
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      // OG cần ảnh raster; bỏ qua logo SVG
      images: logo && !/\.svg(\?|$)/i.test(logo) ? [logo] : undefined,
    },
  };
}

// Nội dung lấy từ API lúc yêu cầu (có cache ngắn), nên build không cần API đang chạy.
export const dynamic = 'force-dynamic';

export default async function RootLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale } = await params;

  if (!isLocale(locale)) notFound();

  const { settings } = await getSite(locale);
  const { general, contact, social, branding } = settings;
  const sameAs = Object.values(social).filter(Boolean);

  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: pick(general.companyName, locale) || 'HTC',
    url: SITE_URL,
    ...(branding.logoUrl ? { logo: branding.logoUrl } : {}),
    ...(contact.email ? { email: contact.email } : {}),
    ...(contact.phone ? { telephone: contact.phone } : {}),
    ...(pick(contact.address, locale) ? { address: { '@type': 'PostalAddress', streetAddress: pick(contact.address, locale) } } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };

  return (
    <html lang={locale} className={`${display.variable} ${body.variable}`}>
      <body>
        <JsonLd data={organization} />
        <MotionEffects />
        {children}
      </body>
    </html>
  );
}
