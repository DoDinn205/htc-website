import { list, text } from '@/lib/content';
import type { SectionProps } from './types';

export function Stats({ content }: SectionProps) {
  const items = list(content, 'items');

  if (items.length === 0) return null;

  return (
    <section className="stats">
      <div className="container">
        {text(content, 'heading') ? <p className="stats__heading">{text(content, 'heading')}</p> : null}
        <dl className="stats__grid">
          {items.map((item, index) => (
            <div className="stats__item" key={index}>
              <dt>{text(item, 'label')}</dt>
              <dd>{text(item, 'value')}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
