import type { ReactNode } from 'react';
import type { PublicSection } from '@/lib/api';
import type { Locale } from '@/lib/i18n';
import { AboutIntro } from './sections/AboutIntro';
import { Cta } from './sections/Cta';
import { Hero } from './sections/Hero';
import { ProjectGrid } from './sections/ProjectGrid';
import { ServiceCards } from './sections/ServiceCards';
import { Stats } from './sections/Stats';
import type { SectionProps } from './sections/types';

// Khóa là `type` của section = `name` của SectionTemplate trong CMS.
// Component có thể bất đồng bộ (ví dụ project-grid tự lấy dự án từ API).
type SectionComponent = (props: SectionProps) => ReactNode | Promise<ReactNode>;

const registry: Record<string, SectionComponent> = {
  hero: Hero,
  'about-intro': AboutIntro,
  stats: Stats,
  'service-cards': ServiceCards,
  'project-grid': ProjectGrid,
  cta: Cta,
};

export function SectionRenderer({ sections, locale }: { sections: PublicSection[]; locale: Locale }) {
  return (
    <>
      {sections.map((section) => {
        const Component = registry[section.type];

        // Template chưa có component hiển thị: bỏ qua thay vì làm hỏng cả trang
        if (!Component) return null;

        return <Component key={section.id} content={section.content} locale={locale} />;
      })}
    </>
  );
}
