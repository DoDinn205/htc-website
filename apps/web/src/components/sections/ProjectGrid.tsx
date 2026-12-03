import { text } from '@/lib/content';
import { Button } from '@/components/Button';
import { SectionHeading } from '@/components/SectionHeading';
import type { SectionProps } from './types';

// Danh sách dự án thật sẽ được lấy từ module Projects khi module đó hoàn thiện.
// Hiện khối này chỉ hiển thị tiêu đề và nút "Xem tất cả".
export function ProjectGrid({ content, locale }: SectionProps) {
  return (
    <section className="section">
      <div className="container project-grid">
        <SectionHeading
          eyebrow={text(content, 'eyebrow')}
          heading={text(content, 'heading')}
          subtitle={text(content, 'subtitle')}
        />
        <Button
          href={text(content, 'viewAllUrl')}
          label={text(content, 'viewAllLabel')}
          locale={locale}
          variant="ghost"
        />
      </div>
    </section>
  );
}
