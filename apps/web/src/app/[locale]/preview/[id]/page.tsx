import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { PageView } from '@/components/PageView';
import type { PublicPage } from '@/lib/api';
import { isLocale } from '@/lib/i18n';

const API_URL = process.env.API_URL ?? 'http://localhost:4000/api/v1';

export const metadata: Metadata = {
  title: 'Xem trước | HTC',
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ locale: string; id: string }> };

// Xem trước bản nháp: chuyển cookie đăng nhập của quản trị viên sang API, không cache.
export default async function PreviewPage({ params }: Props) {
  const { locale, id } = await params;

  if (!isLocale(locale) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const cookie = (await cookies()).toString();

  const response = await fetch(`${API_URL}/pages/${id}/preview?locale=${locale}`, {
    headers: { cookie },
    cache: 'no-store',
  });

  if (response.status === 401 || response.status === 403) redirect('/admin/login');
  if (!response.ok) notFound();

  const page = (await response.json()) as PublicPage;

  return (
    <>
      <div
        role="status"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          background: '#b08d57',
          color: '#0e1c2f',
          padding: '8px 16px',
          font: '600 13px/1.4 var(--font-body), sans-serif',
          textAlign: 'center',
        }}
      >
        Bản xem trước (nháp) — chưa xuất bản. Đang xem bằng ngôn ngữ: {locale.toUpperCase()}
      </div>
      <PageView page={page} locale={locale} />
    </>
  );
}
