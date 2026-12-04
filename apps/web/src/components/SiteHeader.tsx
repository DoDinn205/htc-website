import { HeaderView } from '@/components/SiteChrome';
import type { Locale } from '@/lib/i18n';
import { getSite } from '@/lib/site';

type SiteHeaderProps = {
  locale: Locale;
  // Đường dẫn tương ứng của trang hiện tại ở từng ngôn ngữ (thiếu thì về trang chủ ngôn ngữ đó)
  switchPaths: Partial<Record<Locale, string>>;
};

// Server component bất đồng bộ: lấy logo và menu từ CMS (có giá trị mặc định khi API lỗi)
export async function SiteHeader({ locale, switchPaths }: SiteHeaderProps) {
  return <HeaderView locale={locale} switchPaths={switchPaths} site={await getSite(locale)} />;
}
