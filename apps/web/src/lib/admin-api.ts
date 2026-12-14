// Client của trang quản trị. Mọi lệnh gọi đi qua /backend (rewrite của Next.js tới API),
// nên trình duyệt chỉ làm việc với cùng origin và cookie phiên hoạt động bình thường.
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: string[],
  ) {
    super(message);
  }
}

export async function api<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const response = await fetch(`/backend${path}`, {
    method: options.method ?? 'GET',
    credentials: 'same-origin',
    headers: options.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/login')) {
      window.location.href = '/admin/login';
    }

    const raw = data?.message;
    const details = Array.isArray(raw) ? (raw as string[]) : undefined;
    const message = details ? details.join('; ') : (raw ?? `Lỗi ${response.status}`);

    throw new ApiError(response.status, message, details);
  }

  return data as T;
}

// ---- Kiểu dữ liệu dùng trong trang quản trị ----
export type Locale = 'vi' | 'en';
export const LOCALES: Locale[] = ['vi', 'en'];

export type PageTranslation = {
  locale: Locale;
  slug: string;
  title: string;
  metaTitle: string | null;
  metaDescription: string | null;
};

export type PageListItem = {
  id: string;
  isHomePage: boolean;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  publishedVersion: number | null;
  hasDraftChanges: boolean;
  updatedAt: string;
  translations: PageTranslation[];
};

export type FieldDef = {
  key: string;
  label?: string;
  type: 'text' | 'textarea' | 'richtext' | 'image' | 'url' | 'number' | 'boolean' | 'select' | 'list';
  required?: boolean;
  options?: string[];
  itemFields?: FieldDef[];
  maxItems?: number;
};

export type SectionTemplate = {
  id: string;
  name: string;
  description?: string | null;
  isActive?: boolean;
  schema: { fields: FieldDef[] };
};

export type SectionRow = {
  id: string;
  type: string;
  sortOrder: number;
  isVisible: boolean;
  templateId: string | null;
  template?: SectionTemplate | null;
  translations: { locale: Locale; content: Record<string, unknown> }[];
};

export type PageDetail = PageListItem & {
  translations: PageTranslation[];
  sections: SectionRow[];
};

export type RevisionList = {
  publishedVersion: number | null;
  items: {
    id: string;
    version: number;
    note: string | null;
    createdAt: string;
    isPublished: boolean;
  }[];
};

export type MediaItem = {
  id: string;
  secureUrl: string;
  fileName: string | null;
  altText: string | null;
  width: number | null;
  height: number | null;
  size: number | null;
  format: string | null;
  createdAt: string;
};

export type MediaConfig = { enabled: boolean; cloudName: string | null; maxBytes: number; allowedFormats: string[] };

type Signature = {
  apiKey: string; uploadUrl: string; timestamp: number; folder: string; allowed_formats: string; signature: string;
};

/** Upload thẳng lên Cloudinary bằng chữ ký do API cấp, rồi đăng ký bản ghi vào thư viện. */
export async function uploadImage(file: File, config: MediaConfig): Promise<MediaItem> {
  if (file.size > config.maxBytes) throw new Error(`Ảnh vượt quá ${Math.round(config.maxBytes / 1048576)} MB`);

  const sign = await api<Signature>('/media/sign', { method: 'POST' });

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sign.apiKey);
  form.append('timestamp', String(sign.timestamp));
  form.append('folder', sign.folder);
  form.append('allowed_formats', sign.allowed_formats);
  form.append('signature', sign.signature);

  const response = await fetch(sign.uploadUrl, { method: 'POST', body: form });
  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.public_id) {
    throw new Error(result?.error?.message ?? 'Upload lên Cloudinary thất bại');
  }

  return api<MediaItem>('/media', {
    method: 'POST',
    body: {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      fileName: file.name.slice(0, 255),
      format: result.format,
      width: result.width,
      height: result.height,
      size: result.bytes,
    },
  });
}

export type ProjectTranslation = {
  locale: Locale;
  slug: string;
  name: string;
  description: string | null;
  location: string | null;
  client: string | null;
  category: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
};

export type ProjectListItem = {
  id: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  isFeatured: boolean;
  stage: 'ONGOING' | 'COMPLETED';
  sortOrder: number;
  updatedAt: string;
  translations: ProjectTranslation[];
  coverImage: { id: string; secureUrl: string } | null;
};

export type ProjectDetail = ProjectListItem & {
  coverImage: { id: string; secureUrl: string; altText: string | null } | null;
  milestones: { id: string; title: string; description: string | null; eventDate: string | null; media?: { id: string; secureUrl: string } | null }[];
  images: { id: string; caption: string | null; media: { id: string; secureUrl: string; altText: string | null } }[];
};
