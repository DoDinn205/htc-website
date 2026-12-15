import { locales, type Locale } from './i18n';

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';
const REVALIDATE_SECONDS = 30;

// Đường dẫn gốc từng mục theo ngôn ngữ (khớp với menu trong lib/i18n.ts)
export const sectionBase = {
  services: { vi: 'dich-vu', en: 'services' },
  news: { vi: 'tin-tuc', en: 'news' },
  careers: { vi: 'tuyen-dung', en: 'careers' },
  contact: { vi: 'lien-he', en: 'contact' },
} as const satisfies Record<string, Record<Locale, string>>;

export const contentUi: Record<Locale, {
  servicesTitle: string; servicesIntro: string; servicesEmpty: string; servicesBack: string; contactCta: string; contactLabel: string;
  newsTitle: string; newsIntro: string; newsEmpty: string; newsBack: string; prev: string; next: string; readMore: string; topicAll: string;
}> = {
  vi: {
    servicesTitle: 'Dịch vụ', servicesIntro: 'Các lĩnh vực và dịch vụ HTC cung cấp.', servicesEmpty: 'Chưa có dịch vụ nào được công bố.',
    servicesBack: '← Tất cả dịch vụ', contactCta: 'Bạn cần tư vấn về dịch vụ này?', contactLabel: 'Liên hệ với HTC',
    newsTitle: 'Tin tức', newsIntro: 'Hoạt động và thông tin mới từ HTC.', newsEmpty: 'Chưa có bài viết nào được đăng.',
    newsBack: '← Tất cả tin tức', prev: '← Trước', next: 'Sau →', readMore: 'Đọc tiếp', topicAll: 'Tất cả',
  },
  en: {
    servicesTitle: 'Services', servicesIntro: 'The fields and services HTC provides.', servicesEmpty: 'No services have been published yet.',
    servicesBack: '← All services', contactCta: 'Need advice on this service?', contactLabel: 'Contact HTC',
    newsTitle: 'News', newsIntro: 'Updates and activities from HTC.', newsEmpty: 'No articles have been posted yet.',
    newsBack: '← All news', prev: '← Previous', next: 'Next →', readMore: 'Read more', topicAll: 'All',
  },
};

export type GalleryImage = { id: string; caption: string | null; url: string; alt: string | null; width: number | null; height: number | null };
export type ServiceSummary = { id: string; slug: string; name: string; summary: string | null; cover?: { url: string; alt: string | null } | null };
export type ServiceDetail = {
  id: string; locale: Locale; slug: string; name: string; summary: string | null; description: string | null;
  cover?: { url: string; alt: string | null } | null; gallery?: GalleryImage[];
  alternates: { locale: Locale; slug: string }[];
};
// Nhóm tin: khóa dùng trên đường dẫn (?topic=) và giá trị tương ứng của API
export type TopicKey = 'company' | 'project' | 'market';
export const topicKeys: TopicKey[] = ['company', 'project', 'market'];
export const parseTopic = (value?: string): TopicKey | undefined => (topicKeys as string[]).includes(value ?? '') ? (value as TopicKey) : undefined;
export const topicFromApi = (topic: 'COMPANY' | 'PROJECT' | 'MARKET'): TopicKey => topic.toLowerCase() as TopicKey;
export const topicUi: Record<Locale, Record<TopicKey, string>> = {
  vi: { company: 'Tin công ty', project: 'Tin công trình', market: 'Tin thị trường' },
  en: { company: 'Company news', project: 'Project news', market: 'Market news' },
};

export type NewsSummary = {
  id: string; slug: string; title: string; excerpt: string | null; publishedAt: string | null; topics: ('COMPANY' | 'PROJECT' | 'MARKET')[];
  cover: { url: string; alt: string | null } | null;
};
export type NewsList = { locale: Locale; items: NewsSummary[]; pagination: { page: number; limit: number; total: number; totalPages: number } };
export type NewsDetail = {
  id: string; locale: Locale; slug: string; title: string; excerpt: string | null; content: string;
  metaTitle: string | null; metaDescription: string | null; publishedAt: string | null; topics: ('COMPANY' | 'PROJECT' | 'MARKET')[];
  cover: { url: string; alt: string | null } | null; gallery?: GalleryImage[]; alternates: { locale: Locale; slug: string }[];
};

async function get<T>(path: string): Promise<T | null> {
  const response = await fetch(`${API_URL}${path}`, { next: { revalidate: REVALIDATE_SECONDS } });

  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`API ${path} responded ${response.status}`);

  return (await response.json()) as T;
}

export const getServices = (locale: Locale) => get<{ items: ServiceSummary[] }>(`/public/services?locale=${locale}`);
export const getService = (slug: string, locale: Locale) => get<ServiceDetail>(`/public/services/${encodeURIComponent(slug)}?locale=${locale}`);
export const getNewsList = (locale: Locale, page = 1, topic?: TopicKey) =>
  get<NewsList>(`/public/news?locale=${locale}&page=${page}&limit=9${topic ? `&topic=${topic.toUpperCase()}` : ''}`);
export const getNews = (slug: string, locale: Locale) => get<NewsDetail>(`/public/news/${encodeURIComponent(slug)}?locale=${locale}`);

/** Đường dẫn của một nội dung ở từng ngôn ngữ có bản dịch, dùng cho nút đổi ngôn ngữ và hreflang */
export function alternatePaths(section: keyof typeof sectionBase, alternates: { locale: Locale; slug: string }[]) {
  const paths: Partial<Record<Locale, string>> = {};

  for (const locale of locales) {
    const alt = alternates.find((item) => item.locale === locale);
    if (alt) paths[locale] = `/${locale}/${sectionBase[section][locale]}/${alt.slug}`;
  }

  return paths;
}

// ---------------- Tuyển dụng & Liên hệ ----------------
export type JobSummary = {
  id: string; slug: string; title: string; department: string | null; location: string | null;
  employmentType: string | null; expiresAt: string | null;
};
export type JobDetail = JobSummary & {
  locale: Locale; description: string; datePosted?: string; alternates: { locale: Locale; slug: string }[];
};

export const getJobs = (locale: Locale) => get<{ items: JobSummary[] }>(`/public/jobs?locale=${locale}`);
export const getJob = (slug: string, locale: Locale) => get<JobDetail>(`/public/jobs/${encodeURIComponent(slug)}?locale=${locale}`);

export const careersUi: Record<Locale, {
  title: string; intro: string; empty: string; unavailable: string; back: string; deadline: string; howTo: string; contact: string;
}> = {
  vi: {
    title: 'Tuyển dụng', intro: 'Các vị trí HTC đang tìm kiếm ứng viên.', empty: 'Hiện chưa có vị trí nào đang tuyển.', unavailable: 'Không tải được danh sách tuyển dụng lúc này. Vui lòng thử lại sau ít phút.',
    back: '← Tất cả vị trí', deadline: 'Hạn nộp hồ sơ', howTo: 'Cần hỏi thêm về vị trí này?', contact: 'Liên hệ với HTC',
  },
  en: {
    title: 'Careers', intro: 'Open positions at HTC.', empty: 'There are no open positions right now.', unavailable: 'The job list is temporarily unavailable. Please try again in a few minutes.',
    back: '← All positions', deadline: 'Application deadline', howTo: 'Questions about this position?', contact: 'Contact HTC',
  },
};

export const contactUi: Record<Locale, {
  title: string; intro: string; fullName: string; email: string; phone: string; subject: string; message: string;
  address: string; hours: string; send: string; sending: string; success: string; errorGeneric: string; tooMany: string; optional: string;
}> = {
  vi: {
    title: 'Liên hệ', intro: 'Gửi thông tin cho HTC, chúng tôi sẽ phản hồi trong thời gian sớm nhất.',
    fullName: 'Họ và tên', email: 'Email', phone: 'Số điện thoại', subject: 'Chủ đề', message: 'Nội dung',
    address: 'Địa chỉ', hours: 'Giờ làm việc', send: 'Gửi liên hệ', sending: 'Đang gửi…', success: 'Cảm ơn bạn. HTC đã nhận được thông tin và sẽ phản hồi sớm.',
    errorGeneric: 'Không gửi được. Vui lòng kiểm tra thông tin và thử lại.',
    tooMany: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.', optional: '(không bắt buộc)',
  },
  en: {
    title: 'Contact', intro: 'Send us a message and HTC will get back to you as soon as possible.',
    fullName: 'Full name', email: 'Email', phone: 'Phone', subject: 'Subject', message: 'Message',
    address: 'Address', hours: 'Working hours', send: 'Send message', sending: 'Sending…', success: 'Thank you. HTC has received your message and will reply soon.',
    errorGeneric: 'Could not send. Please check your details and try again.',
    tooMany: 'Too many requests. Please try again later.', optional: '(optional)',
  },
};
