export const locales = ['vi', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'vi';

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

// Điều hướng chính. Các trang Dự án/Dịch vụ/Tin tức/Tuyển dụng/Liên hệ sẽ có nội dung
// khi các module tương ứng hoàn thiện; sau này lấy từ module Menus.
export const navItems: Record<Locale, { label: string; href: string }[]> = {
  vi: [
    { label: 'Giới thiệu', href: '/gioi-thieu' },
    { label: 'Dự án', href: '/du-an' },
    { label: 'Dịch vụ', href: '/dich-vu' },
    { label: 'Tin tức', href: '/tin-tuc' },
    { label: 'Tuyển dụng', href: '/tuyen-dung' },
    { label: 'Liên hệ', href: '/lien-he' },
  ],
  en: [
    { label: 'About', href: '/about' },
    { label: 'Projects', href: '/projects' },
    { label: 'Services', href: '/services' },
    { label: 'News', href: '/news' },
    { label: 'Careers', href: '/careers' },
    { label: 'Contact', href: '/contact' },
  ],
};

export const ui: Record<
  Locale,
  {
    skip: string;
    menu: string;
    language: string;
    notFoundTitle: string;
    notFoundBody: string;
    backHome: string;
    errorTitle: string;
    errorBody: string;
    retry: string;
    rights: string;
  }
> = {
  vi: {
    skip: 'Chuyển đến nội dung chính',
    menu: 'Menu',
    language: 'Ngôn ngữ',
    notFoundTitle: 'Không tìm thấy trang',
    notFoundBody: 'Trang bạn tìm không tồn tại hoặc chưa được xuất bản.',
    backHome: 'Về trang chủ',
    errorTitle: 'Chưa tải được nội dung',
    errorBody: 'Hệ thống đang gặp sự cố tạm thời. Vui lòng thử lại sau ít phút.',
    retry: 'Thử lại',
    rights: 'Bảo lưu mọi quyền.',
  },
  en: {
    skip: 'Skip to main content',
    menu: 'Menu',
    language: 'Language',
    notFoundTitle: 'Page not found',
    notFoundBody: 'The page you are looking for does not exist or has not been published.',
    backHome: 'Back to home',
    errorTitle: 'Content is unavailable',
    errorBody: 'The system is temporarily unavailable. Please try again in a few minutes.',
    retry: 'Try again',
    rights: 'All rights reserved.',
  },
};

// Đường dẫn trong nội dung CMS (ví dụ "/du-an") được tự thêm tiền tố ngôn ngữ.
export function localizeHref(href: string, locale: Locale): string {
  if (!href || href.startsWith('#')) return href || '#';
  if (/^(https?:|mailto:|tel:)/i.test(href)) return href;
  if (!href.startsWith('/')) return href;
  if (locales.some((l) => href === `/${l}` || href.startsWith(`/${l}/`))) return href;
  return href === '/' ? `/${locale}` : `/${locale}${href}`;
}

export function isExternal(href: string): boolean {
  return /^(https?:|mailto:|tel:)/i.test(href);
}
