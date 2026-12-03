import { list, text } from '@/lib/content';
import { Button } from '@/components/Button';
import { SectionHeading } from '@/components/SectionHeading';
import type { SectionProps } from './types';
import { optimizeImage } from '@/lib/image';

export function AboutIntro({ content, locale }: SectionProps) {
  const image = text(content, 'image');
  const highlights = list(content, 'highlights');
  const body = text(content, 'body');

  return (
    <section className="section">
      <div className={`container about ${image ? 'about--with-image' : ''}`}>
        <div className="about__text">
          <SectionHeading eyebrow={text(content, 'eyebrow')} heading={text(content, 'heading')} />
          {/* `body` là richtext đã được API làm sạch (sanitize-html) trước khi lưu và xuất bản. */}
          {body ? <div className="richtext" dangerouslySetInnerHTML={{ __html: body }} /> : null}
          {highlights.length > 0 ? (
            <ul className="about__highlights">
              {highlights.map((item, index) => (
                <li key={index}>
                  <strong>{text(item, 'title')}</strong>
                  {text(item, 'description') ? <span>{text(item, 'description')}</span> : null}
                </li>
              ))}
            </ul>
          ) : null}
          <Button
            href={text(content, 'ctaUrl')}
            label={text(content, 'ctaLabel')}
            locale={locale}
            variant="ghost"
          />
        </div>
        {image ? (
          <div className="about__media">
            <img src={optimizeImage(image, 1000)} alt="" loading="lazy" />
          </div>
        ) : null}
      </div>
    </section>
  );
}
