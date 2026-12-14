import { locales, type Locale } from './i18n';

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';
const REVALIDATE_SECONDS = 30;

// Đường dẫn gốc của mục Dự án theo từng ngôn ngữ (khớp với menu trong lib/i18n.ts)
export const projectsBase: Record<Locale, string> = { vi: 'du-an', en: 'projects' };

// Giai đoạn dự án: khóa dùng trên đường dẫn (?stage=) và giá trị tương ứng của API
export type StageKey = 'ongoing' | 'completed';
export const stageKeys: StageKey[] = ['ongoing', 'completed'];
export const parseStage = (value?: string): StageKey | undefined => (stageKeys as string[]).includes(value ?? '') ? (value as StageKey) : undefined;
export const stageFromApi = (stage: 'ONGOING' | 'COMPLETED'): StageKey => (stage === 'ONGOING' ? 'ongoing' : 'completed');

export const projectUi: Record<Locale, {
  title: string; intro: string; all: string; empty: string; location: string; client: string; category: string;
  gallery: string; timeline: string; back: string; featured: string; prev: string; next: string; viewAll: string;
  stageLabel: string; stages: Record<StageKey, string>;
}> = {
  vi: {
    title: 'Dự án', intro: 'Các công trình HTC đã và đang thực hiện.', all: 'Tất cả', empty: 'Chưa có dự án nào được công bố.',
    location: 'Địa điểm', client: 'Chủ đầu tư', category: 'Hạng mục', gallery: 'Hình ảnh', timeline: 'Tiến độ & mốc quan trọng',
    back: '← Tất cả dự án', featured: 'Nổi bật', prev: '← Trước', next: 'Sau →', viewAll: 'Xem tất cả dự án',
    stageLabel: 'Tình trạng', stages: { ongoing: 'Đang thực hiện', completed: 'Đã thực hiện' },
  },
  en: {
    title: 'Projects', intro: 'Projects HTC has delivered and is building.', all: 'All', empty: 'No projects have been published yet.',
    location: 'Location', client: 'Client', category: 'Category', gallery: 'Gallery', timeline: 'Timeline & milestones',
    back: '← All projects', featured: 'Featured', prev: '← Previous', next: 'Next →', viewAll: 'View all projects',
    stageLabel: 'Status', stages: { ongoing: 'Ongoing', completed: 'Completed' },
  },
};

export type ProjectSummary = {
  id: string; isFeatured: boolean; stage: 'ONGOING' | 'COMPLETED'; slug: string; name: string; location: string | null; category: string | null;
  summary: string | null; cover: { url: string; alt: string | null } | null;
};

export type ProjectList = {
  locale: Locale; items: ProjectSummary[]; categories: string[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export type ProjectDetail = {
  id: string; locale: Locale; slug: string; name: string; description: string | null; location: string | null;
  client: string | null; category: string | null; metaTitle: string | null; metaDescription: string | null; isFeatured: boolean;
  stage: 'ONGOING' | 'COMPLETED';
  cover: { url: string; alt: string | null; width: number | null; height: number | null } | null;
  gallery: { id: string; caption: string | null; url: string; alt: string | null; width: number | null; height: number | null }[];
  milestones: { id: string; title: string; description: string | null; eventDate: string | null; image?: { url: string; alt: string | null; width: number | null; height: number | null } | null }[];
  alternates: { locale: Locale; slug: string }[];
};

async function get<T>(path: string): Promise<T | null> {
  const response = await fetch(`${API_URL}${path}`, { next: { revalidate: REVALIDATE_SECONDS } });

  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`API ${path} responded ${response.status}`);

  return (await response.json()) as T;
}

export function getProjects(locale: Locale, options: { page?: number; category?: string; stage?: StageKey; featured?: boolean; limit?: number } = {}) {
  const params = new URLSearchParams({ locale, limit: String(options.limit ?? 12), page: String(options.page ?? 1) });
  if (options.category) params.set('category', options.category);
  if (options.stage) params.set('stage', options.stage.toUpperCase());
  if (options.featured) params.set('featured', 'true');

  return get<ProjectList>(`/public/projects?${params}`);
}

export function getProject(slug: string, locale: Locale) {
  return get<ProjectDetail>(`/public/projects/${encodeURIComponent(slug)}?locale=${locale}`);
}

export function projectPaths(project: ProjectDetail): Partial<Record<Locale, string>> {
  const paths: Partial<Record<Locale, string>> = {};

  for (const locale of locales) {
    const alt = project.alternates.find((item) => item.locale === locale);
    if (alt) paths[locale] = `/${locale}/${projectsBase[locale]}/${alt.slug}`;
  }

  return paths;
}
