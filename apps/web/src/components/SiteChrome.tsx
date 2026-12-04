import Link from 'next/link';
import { localizeHref, locales, navItems, ui, type Locale } from '@/lib/i18n';
import { optimizeImage } from '@/lib/image';
import { pick, type Site } from '@/lib/site';

// Phần hiển thị thuần (không gọi API) của header và footer; dữ liệu truyền vào qua `site`.
const linksFor = (site: Site, where: 'header' | 'footer', locale: Locale) => {
  const custom = site.menus[where];

  return custom.length ? custom.map((item) => ({ label: item.label, href: item.url })) : navItems[locale];
};

export function HeaderView({ locale, switchPaths, site }: {
  locale: Locale; switchPaths: Partial<Record<Locale, string>>; site: Site;
}) {
  const labels = ui[locale];
  const links = linksFor(site, 'header', locale);
  const logo = site.settings.branding.logoUrl;
  const name = pick(site.settings.general.companyName, locale) || 'HTC';

  return (
    <header className="site-header">
      <a className="skip-link" href="#content">{labels.skip}</a>
      <div className="container site-header__inner">
        <Link className="logo" href={`/${locale}`} aria-label={name}>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="logo__image" src={optimizeImage(logo, 400)} alt={name} />
          ) : (<>HTC<span>.</span></>)}
        </Link>

        <nav className="nav-desktop" aria-label="Main">
          <ul>
            {links.map((item) => (
              <li key={`${item.href}-${item.label}`}><Link href={localizeHref(item.href, locale)}>{item.label}</Link></li>
            ))}
          </ul>
        </nav>

        <details className="nav-mobile">
          <summary>{labels.menu}</summary>
          <nav aria-label="Mobile">
            <ul>
              {links.map((item) => (
                <li key={`${item.href}-${item.label}`}><Link href={localizeHref(item.href, locale)}>{item.label}</Link></li>
              ))}
            </ul>
          </nav>
        </details>

        <nav className="lang" aria-label={labels.language}>
          {locales.map((code) => (
            <Link key={code} href={switchPaths[code] ?? `/${code}`} hrefLang={code} lang={code} aria-current={code === locale ? 'true' : undefined}>
              {code.toUpperCase()}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

const SOCIAL_LABELS: [keyof Site['settings']['social'], string][] = [
  ['facebook', 'Facebook'], ['youtube', 'YouTube'], ['linkedin', 'LinkedIn'], ['zalo', 'Zalo'],
];

export function FooterView({ locale, site }: { locale: Locale; site: Site }) {
  const { general, contact, social } = site.settings;
  const links = linksFor(site, 'footer', locale);
  const name = pick(general.companyName, locale) || 'HTC';
  const tagline = pick(general.tagline, locale);
  const note = pick(general.footerNote, locale);
  const address = pick(contact.address, locale);
  const hours = pick(contact.workingHours, locale);
  const socials = SOCIAL_LABELS.filter(([key]) => social[key]);

  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__info">
          {name === 'HTC' ? <p className="logo logo--light">HTC<span>.</span></p> : <p className="site-footer__name">{name}</p>}
          {tagline ? <p className="site-footer__tagline">{tagline}</p> : null}
          <ul className="site-footer__contact">
            {address ? <li>{address}</li> : null}
            {hours ? <li>{hours}</li> : null}
            {contact.phone ? <li><a href={`tel:${contact.phone.replace(/[^0-9+]/g, '')}`}>{contact.phone}</a></li> : null}
            {contact.hotline ? <li><a href={`tel:${contact.hotline.replace(/[^0-9+]/g, '')}`}>Hotline: {contact.hotline}</a></li> : null}
            {contact.email ? <li><a href={`mailto:${contact.email}`}>{contact.email}</a></li> : null}
          </ul>
          {socials.length ? (
            <ul className="site-footer__social" aria-label="Social">
              {socials.map(([key, label]) => (
                <li key={key}><a href={social[key]} target="_blank" rel="noopener noreferrer">{label}</a></li>
              ))}
            </ul>
          ) : null}
          {note ? <p className="site-footer__copy">{note}</p> : null}
          <p className="site-footer__copy">© {new Date().getFullYear()} {name}. {ui[locale].rights}</p>
        </div>
        <nav aria-label="Footer">
          <ul>
            {links.map((item) => (
              <li key={`${item.href}-${item.label}`}><Link href={localizeHref(item.href, locale)}>{item.label}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
