import { list, text, type Content } from '@/lib/content';
import { Button } from '@/components/Button';
import { SectionHeading } from '@/components/SectionHeading';
import type { SectionProps } from './types';
import { optimizeImage } from '@/lib/image';
import { RichText } from '@/components/RichText';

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
                <HighlightItem key={index} item={item} />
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

function HighlightItem({ item }: { item: Content }) {
  const title = text(item, 'title');
  const description = text(item, 'description');
  const subItems = list(item, 'items');
  const hasBody = Boolean(description) || subItems.length > 0;

  const body = (
    <>
      {description ? <RichText className="about__desc richtext" html={description} /> : null}
      {subItems.length > 0 ? (
        <ul className="about__subitems">
          {subItems.map((sub, i) => (
            <li key={i}>
              <strong>{text(sub, 'title')}</strong>
              {text(sub, 'description') ? <RichText className="about__desc richtext" html={text(sub, 'description')} /> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );

  // "rút gọn": chỉ hiện tiêu đề, bấm để mở nội dung (không cần JavaScript)
  if (text(item, 'display') === 'compact' && hasBody) {
    return (
      <li>
        <details>
          <summary><strong>{title}</strong></summary>
          {body}
        </details>
      </li>
    );
  }

  return (
    <li>
      <strong>{title}</strong>
      {body}
    </li>
  );
}
