import Link from 'next/link';
import { isExternal, localizeHref, type Locale } from '@/lib/i18n';

type ButtonProps = {
  href: string;
  label: string;
  locale: Locale;
  variant?: 'primary' | 'ghost' | 'light';
};

export function Button({ href, label, locale, variant = 'primary' }: ButtonProps) {
  if (!href || !label) return null;

  const className = `btn btn--${variant}`;
  const target = localizeHref(href, locale);

  if (isExternal(target)) {
    const external = /^https?:/i.test(target);

    return (
      <a
        className={className}
        href={target}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {label}
      </a>
    );
  }

  return (
    <Link className={className} href={target}>
      {label}
    </Link>
  );
}
