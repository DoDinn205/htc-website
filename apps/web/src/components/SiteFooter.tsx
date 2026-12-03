import Link from 'next/link';
import { localizeHref, navItems, ui, type Locale } from '@/lib/i18n';

export function SiteFooter({ locale }: { locale: Locale }) {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div>
          <p className="logo logo--light">
            HTC<span>.</span>
          </p>
          <p className="site-footer__copy">
            © {new Date().getFullYear()} HTC. {ui[locale].rights}
          </p>
        </div>
        <nav aria-label="Footer">
          <ul>
            {navItems[locale].map((item) => (
              <li key={item.href}>
                <Link href={localizeHref(item.href, locale)}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
