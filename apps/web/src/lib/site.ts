import type { Locale } from './i18n';

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';

type Localized = { vi?: string; en?: string };

export type SiteSettings = {
  general: { companyName?: Localized; tagline?: Localized; footerNote?: Localized };
  contact: { address?: Localized; workingHours?: Localized; phone?: string; hotline?: string; email?: string };
  social: { facebook?: string; youtube?: string; linkedin?: string; zalo?: string };
  branding: { logoUrl?: string };
};

export type MenuLink = { label: string; url: string };

export type Site = {
  settings: SiteSettings;
  menus: { header: MenuLink[]; footer: MenuLink[] };
};

export const emptySite: Site = {
  settings: { general: {}, contact: {}, social: {}, branding: {} },
  menus: { header: [], footer: [] },
};

/** Cài đặt và menu của website. Không bao giờ ném lỗi: API lỗi thì dùng giá trị mặc định để trang vẫn hiển thị. */
export async function getSite(locale: Locale): Promise<Site> {
  try {
    const response = await fetch(`${API_URL}/public/site?locale=${locale}`, { next: { revalidate: 30 } });

    if (!response.ok) return emptySite;

    const data = (await response.json()) as Partial<Site>;

    return {
      settings: { ...emptySite.settings, ...data.settings },
      menus: { header: data.menus?.header ?? [], footer: data.menus?.footer ?? [] },
    };
  } catch {
    return emptySite;
  }
}

export const pick = (value: Localized | undefined, locale: Locale): string => value?.[locale]?.trim() || value?.vi?.trim() || '';
