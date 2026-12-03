'use client';

import { locales, ui } from '@/lib/i18n';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="status-page">
      <p className="eyebrow">Error</p>
      {locales.map((locale) => (
        <div key={locale} lang={locale} className="status-page__block">
          <h1>{ui[locale].errorTitle}</h1>
          <p>{ui[locale].errorBody}</p>
        </div>
      ))}
      <button type="button" className="btn btn--primary" onClick={() => reset()}>
        {ui.vi.retry} / {ui.en.retry}
      </button>
    </main>
  );
}
