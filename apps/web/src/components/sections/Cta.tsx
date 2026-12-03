import { text } from '@/lib/content';
import { Button } from '@/components/Button';
import type { SectionProps } from './types';

const STYLES = ['navy', 'bronze', 'light'];

export function Cta({ content, locale }: SectionProps) {
  const style = STYLES.includes(text(content, 'style')) ? text(content, 'style') : 'navy';

  return (
    <section className={`cta cta--${style}`}>
      <div className="container cta__inner">
        <div>
          <h2>{text(content, 'heading')}</h2>
          {text(content, 'body') ? <p>{text(content, 'body')}</p> : null}
        </div>
        <Button
          href={text(content, 'buttonUrl')}
          label={text(content, 'buttonLabel')}
          locale={locale}
          variant={style === 'light' ? 'primary' : style === 'bronze' ? 'light' : 'primary'}
        />
      </div>
    </section>
  );
}
