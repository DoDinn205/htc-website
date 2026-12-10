import { text } from '@/lib/content';
import { Button } from '@/components/Button';
import type { SectionProps } from './types';
import { optimizeImage } from '@/lib/image';

export function Hero({ content, locale }: SectionProps) {
  const background = text(content, 'backgroundImage');

  return (
    <section className="hero">
      {background ? <img className="hero__image" src={optimizeImage(background, 2000)} alt="" /> : null}
      <div className="hero__shade" aria-hidden="true" />
      <div className="container hero__inner">
        {text(content, 'eyebrow') ? (
          <p className="eyebrow eyebrow--light">{text(content, 'eyebrow')}</p>
        ) : null}
        <h1>{text(content, 'heading')}</h1>
        {text(content, 'subheading') ? (
          <p className="hero__lead">{text(content, 'subheading')}</p>
        ) : null}
        <div className="hero__actions">
          <Button
            href={text(content, 'primaryCtaUrl')}
            label={text(content, 'primaryCtaLabel')}
            locale={locale}
          />
          <Button
            href={text(content, 'secondaryCtaUrl')}
            label={text(content, 'secondaryCtaLabel')}
            locale={locale}
            variant="light"
          />
        </div>
      </div>
      <span className="hero__scroll" aria-hidden="true" />
    </section>
  );
}
