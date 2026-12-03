import Link from 'next/link';
import { locales, ui } from '@/lib/i18n';

// Không biết ngôn ngữ của yêu cầu lỗi, nên hiển thị song ngữ.
export default function NotFound() {
  return (
    <main className="status-page">
      <p className="eyebrow">404</p>
      {locales.map((locale) => (
        <div key={locale} lang={locale} className="status-page__block">
          <h1>{ui[locale].notFoundTitle}</h1>
          <p>{ui[locale].notFoundBody}</p>
          <Link className="btn btn--primary" href={`/${locale}`}>
            {ui[locale].backHome}
          </Link>
        </div>
      ))}
    </main>
  );
}
