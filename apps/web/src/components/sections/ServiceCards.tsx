import Link from 'next/link';
import { list, text } from '@/lib/content';
import { SectionHeading } from '@/components/SectionHeading';
import { isExternal, localizeHref } from '@/lib/i18n';
import type { SectionProps } from './types';
import { optimizeImage } from '@/lib/image';

export function ServiceCards({ content, locale }: SectionProps) {
  const items = list(content, 'items');

  return (
    <section className="section section--tint">
      <div className="container">
        <SectionHeading
          eyebrow={text(content, 'eyebrow')}
          heading={text(content, 'heading')}
          subtitle={text(content, 'subtitle')}
        />
        <ul className="cards">
          {items.map((item, index) => {
            const href = text(item, 'url');
            const image = text(item, 'image');
            const body = (
              <>
                {image ? (
                  <img className="card__image" src={optimizeImage(image, 800)} alt="" loading="lazy" />
                ) : (
                  <span className="card__index">{String(index + 1).padStart(2, '0')}</span>
                )}
                <h3>{text(item, 'title')}</h3>
                {text(item, 'description') ? <p>{text(item, 'description')}</p> : null}
              </>
            );

            return (
              <li className="card" key={index}>
                {href && !isExternal(href) ? (
                  <Link className="card__link" href={localizeHref(href, locale)}>
                    {body}
                  </Link>
                ) : href ? (
                  <a className="card__link" href={href} target="_blank" rel="noopener noreferrer">
                    {body}
                  </a>
                ) : (
                  <div className="card__link">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
