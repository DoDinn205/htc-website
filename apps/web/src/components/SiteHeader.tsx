import Link from 'next/link';
import { localizeHref, locales, navItems, ui, type Locale } from '@/lib/i18n';

type SiteHeaderProps = {
  locale: Locale;
  // Đường dẫn tương ứng của trang hiện tại ở từng ngôn ngữ (thiếu thì về trang chủ ngôn ngữ đó)
  switchPaths: Partial<Record<Locale, string>>;
};

export function SiteHeader({ locale, switchPaths }: SiteHeaderProps) {
  const labels = ui[locale];

  return (
    <header className="site-header">
      <a className="skip-link" href="#content">
        {labels.skip}
      </a>
      <div className="container site-header__inner">
        <Link className="logo" href={`/${locale}`} aria-label="HTC">
          HTC<span>.</span>
        </Link>

        <nav className="nav-desktop" aria-label="Main">
          <ul>
            {navItems[locale].map((item) => (
              <li key={item.href}>
                <Link href={localizeHref(item.href, locale)}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <details className="nav-mobile">
          <summary>{labels.menu}</summary>
          <nav aria-label="Mobile">
            <ul>
              {navItems[locale].map((item) => (
                <li key={item.href}>
                  <Link href={localizeHref(item.href, locale)}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </details>

        <nav className="lang" aria-label={labels.language}>
          {locales.map((code) => (
            <Link
              key={code}
              href={switchPaths[code] ?? `/${code}`}
              hrefLang={code}
              lang={code}
              aria-current={code === locale ? 'true' : undefined}
            >
              {code.toUpperCase()}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
