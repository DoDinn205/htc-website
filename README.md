# HTC Website Revamp

Monorepo for the HTC corporate website and its admin CMS.

## SEO

- `/sitemap.xml` được sinh động từ `GET /api/v1/public/sitemap` (chỉ nội dung đã xuất bản, kèm hreflang VI/EN); `/robots.txt` chặn `/admin`, `/backend`, trang preview.
- Cần đặt `NEXT_PUBLIC_SITE_URL` đúng tên miền thật khi build/chạy.
- JSON-LD: Organization (toàn site, lấy từ Cài đặt), NewsArticle (tin tức), JobPosting (tuyển dụng). Ảnh OG mặc định là logo (không dùng SVG).

## Stack
- Frontend: Next.js + React + TypeScript (`apps/web`)
- Backend: NestJS + TypeScript, REST (`apps/api`)
- Database: PostgreSQL + Prisma
- Local orchestration: Docker Compose
- Package manager: pnpm workspaces

## Prerequisites
- Node.js 22 LTS
- pnpm 10+
- Docker Desktop / Docker Engine with Compose

## Quick start
1. Copy `.env.example` to `.env` (and for Prisma commands also to `apps/api/.env`, or export the variables). Set `ADMIN_*` to your own values.
2. Start PostgreSQL:
   ```bash
   docker compose up -d db
   ```
3. Install dependencies:
   ```bash
   corepack enable
   pnpm install
   ```
4. Prepare the database:
   ```bash
   pnpm --filter @htc/api db:generate   # generate Prisma client
   pnpm --filter @htc/api db:deploy     # apply migrations
   pnpm --filter @htc/api db:seed       # create Super Admin + section templates
   pnpm --filter @htc/api db:seed:demo  # optional: sample home + about pages (VI/EN), already published
   ```
5. Start frontend and backend in separate terminals:
   ```bash
   pnpm --filter @htc/web dev
   pnpm --filter @htc/api start:dev
   ```
6. Open:
   - Frontend: http://localhost:3000
   - API health: http://localhost:4000/api/v1/health
   - PostgreSQL: localhost:5432

## API overview (`/api/v1`)
Admin endpoints require the session cookie from `POST /auth/login` and the `SUPER_ADMIN` role.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /auth/sessions`, `DELETE /auth/sessions/:id` |
| Users | `/users` CRUD (deactivate on delete) |
| Pages | `/pages` CRUD, `GET /pages/:id/preview?locale=`, `POST /pages/:id/publish`, `POST /pages/:id/unpublish`, `GET /pages/:id/revisions`, `POST /pages/:id/revisions/:version/restore` |
| Page sections | `/page-sections` CRUD, order and visibility updates |
| Section templates | `/section-templates` CRUD, status toggle |
| Media (Cloudinary) | `GET /media/config`, `POST /media/sign`, `GET /media`, `POST /media`, `PATCH /media/:id`, `DELETE /media/:id` |
| Projects | `GET /projects`, `GET /projects/:id`, `POST /projects`, `PUT /projects/:id` (replaces translations, milestones, gallery sent), `DELETE /projects/:id` |
| Services / News / Jobs | `GET/POST /services`, `/news`, `/jobs` (+ `GET/PUT/DELETE /…/:id`; PUT replaces the translations sent) |
| Contact inbox | `GET /inquiries`, `PATCH /inquiries/:id` (status, note), `DELETE /inquiries/:id` |
| Settings / Menus | `GET/PUT /settings` (groups general, contact, social, branding), `GET/PUT /menus/header|footer` (replaces all items) |
| Public (no auth) | `GET /public/pages/home?locale=vi`, `GET /public/pages/:slug?locale=vi` (slug is looked up in that language), `GET /public/projects?locale=&page=&category=&featured=`, `GET /public/projects/:slug?locale=`, `GET /public/services[/:slug]`, `GET /public/news[/:slug]`, `GET /public/jobs[/:slug]`, `POST /public/contact`, `GET /public/site?locale=` (settings + menus) |

## Draft / publish model
- Editing a page or its sections changes the **working copy** only and sets `hasDraftChanges`.
- `publish` stores an immutable snapshot as a new `PageRevision` and marks it as `publishedVersion`. The public API serves only that snapshot, so edits never go live by accident.
- `restore` loads an older revision back into the working copy (titles/meta and sections). Existing languages and all slugs are kept as they are. Publish again to make it live.
- `unpublish` returns the page to `DRAFT`; its revisions are kept.

## Languages and slugs
Slugs are per language and unique within a language: `/vi/gioi-thieu` and `/en/about` are the same page. The slug lives on the page translation (`PageTranslation.slug`) and takes effect immediately; titles, meta and sections only go live on publish. The home page has no slug in its URL (`/vi`, `/en`). The language switcher and `hreflang` links use the slug of each language.

## Public website (`apps/web`)
- Routes: `/{vi|en}` (home), `/{vi|en}/{slug}` (CMS page). `/` redirects to `/vi` (or `/en` when the browser prefers English).
- Server components call `API_URL` (see `.env.example`) and cache for 30 seconds; section types map to React components in `src/components/sections`.
- Placeholder artwork lives in `apps/web/public/placeholders/` and is meant to be replaced with official HTC assets.
- The header navigation is hard-coded in `src/lib/i18n.ts` until the Menus module exists. All menu links (Projects, Services, News, Careers, Contact) now have pages; menus are now editable in the admin (default menu used as fallback).

## Admin UI (`/admin`)
- Đăng nhập tại http://localhost:3000/admin/login (tài khoản tạo bởi `db:seed`). Giao diện Sáng/Tối, lưu lựa chọn trong trình duyệt.
- Trình duyệt gọi API qua `/backend/*` (rewrite của Next.js tới `API_URL`), nên cookie phiên cùng origin, không cần CORS. Rewrites được cố định lúc `next build`, vì vậy đặt `API_URL` trước khi build production.
- Trang: danh sách, tạo trang (VI/EN, slug riêng), chỉnh thông tin + SEO, sections sinh form từ `schema` của template (thêm, sửa, ẩn/hiện, xóa, đổi thứ tự), Xuất bản / Gỡ xuất bản, lịch sử phiên bản và khôi phục, Xem trước bản nháp (`/{locale}/preview/{id}`, cần đăng nhập, noindex).
- Thư viện media (`/admin/media`) và nút "Chọn từ thư viện" ở mọi trường ảnh. Cấu hình Cloudinary xem mục bên dưới.
- Giới hạn hiện tại: richtext là ô HTML (chưa WYSIWYG), chỉ có vai trò SUPER_ADMIN.

## Projects
- Quản lý tại `/admin/projects`: tên, slug, danh mục, địa điểm, chủ đầu tư, mô tả, SEO cho từng ngôn ngữ; ảnh bìa, thư viện ảnh (chọn từ Media), mốc thời gian (dùng chung hai ngôn ngữ), trạng thái, nổi bật, thứ tự.
- Khác với Trang, Dự án **không có lịch sử phiên bản**: trạng thái `PUBLISHED` hiện ra website sau tối đa 30 giây, `DRAFT`/`ARCHIVED` thì không. Xóa là xóa hẳn.
- Website: `/vi/du-an`, `/en/projects` (lọc theo danh mục, phân trang) và `/vi/du-an/{slug}`, `/en/projects/{slug}`. Một dự án chỉ hiện ở ngôn ngữ có bản dịch. Khối `project-grid` ở trang chủ tự lấy tối đa 6 dự án (ưu tiên nổi bật).

## Services, News, Jobs, Contact
- Admin: `/admin/services`, `/admin/news`, `/admin/jobs`, `/admin/inquiries`. Services/News/Jobs dùng chung một form cấu hình (`components/admin/ContentEditor.tsx`): tab VI/EN, slug riêng từng ngôn ngữ, trạng thái Nháp/Đã xuất bản/Lưu trữ. Nội dung HTML của Tin tức và Tuyển dụng được lọc bằng allow-list ở server trước khi lưu.
- Tin tức: có ảnh bìa, ngày đăng; đặt ngày tương lai để hẹn giờ hiển thị. Tuyển dụng: chỉ đăng tin (không nhận CV trực tuyến), có hạn nộp, quá hạn tự ẩn.
- Website: `/vi/dich-vu`, `/en/services`, `/vi/tin-tuc`, `/en/news`, `/vi/tuyen-dung`, `/en/careers` (danh sách + chi tiết, hreflang theo slug từng ngôn ngữ) và trang Liên hệ `/vi/lien-he`, `/en/contact` (form gửi qua `/backend/public/contact`).
- Liên hệ: `POST /public/contact` có ô ẩn chống bot (honeypot) và giới hạn 5 lần/giờ/IP (bộ nhớ tiến trình API). Đặt `TRUST_PROXY_HOPS` bằng số lớp proxy phía trước API (mặc định 1) để lấy đúng IP. Yêu cầu được lưu vào hộp thư `/admin/inquiries`; chưa gửi email thông báo (cần chọn dịch vụ SMTP).

## Menus & Settings
- `/admin/settings`: tên công ty, khẩu hiệu, ghi chú chân trang (VI/EN), địa chỉ, giờ làm việc, điện thoại, hotline, email, mạng xã hội, logo (chọn từ Media). Mỗi nhóm lưu thay thế cả nhóm.
- `/admin/menus`: menu đầu trang và chân trang, sửa riêng từng ngôn ngữ (tên, liên kết, ẩn/hiện, thứ tự), tối đa 12 mục mỗi ngôn ngữ, một cấp. Liên kết nội bộ viết dạng `/du-an` (tự thêm `/vi` hoặc `/en`); chấp nhận `http(s)://`, `mailto:`, `tel:`, `#neo`; từ chối `javascript:` và `//`.
- Website lấy cả hai qua `GET /public/site` (cache 30 giây). Chưa có dữ liệu hoặc API lỗi thì dùng menu mặc định trong `lib/i18n.ts` và giao diện mặc định (chữ "HTC.").

## Media (Cloudinary)
1. Tạo tài khoản Cloudinary (gói miễn phí đủ cho giai đoạn đầu), vào Settings > API Keys.
2. Điền `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (và tuỳ chọn `CLOUDINARY_FOLDER`, mặc định `htc`) vào `apps/api/.env`, rồi khởi động lại API.
3. Luồng upload: trình duyệt xin chữ ký từ API (`POST /media/sign`), upload **thẳng lên Cloudinary** (không qua VPS), rồi gọi `POST /media` để lưu bản ghi. API secret không bao giờ gửi xuống trình duyệt.
4. API chỉ nhận ảnh thuộc đúng tài khoản và thư mục Cloudinary của hệ thống, tối đa 10 MB, định dạng jpg/png/webp/gif/avif/svg. Ảnh đang được trang hoặc dự án sử dụng sẽ không xóa được (409).
5. Website công khai tự thêm `f_auto,q_auto` vào URL Cloudinary để trình duyệt nhận WebP/AVIF nhẹ hơn.

## Section templates
Each section references a `SectionTemplate` whose `schema.fields` define the editable fields. Supported types: `text`, `textarea`, `richtext`, `image`, `url`, `number`, `boolean`, `select`, `list` (repeating group with `itemFields`, one level deep). `richtext` is sanitized on the server before it is stored.

## Docker
`docker compose up --build` starts frontend, backend and database with development commands. For production add dedicated build targets, migration step, health checks, secrets management and a reverse proxy (see `infra/README.md`).

## Workspace layout
- `apps/web`: Next.js public website / future admin UI
- `apps/api`: NestJS REST API
- `packages/`: shared packages (reserved)
- `infra/`: deployment and infrastructure notes

## Environment
Never commit `.env`. Use `.env.example` as a template. Production secrets must be injected by the deployment environment.

## Status
Backend foundation, page builder API, publish workflow, the public home/CMS page rendering and the admin UI for pages/sections, the Media Library (Cloudinary) and Projects are implemented. Services, News, Careers and Contact are implemented too. Menus and Settings are implemented. SEO (sitemap.xml, robots.txt, Open Graph, JSON-LD) is implemented. Production Docker setup (see `infra/README.md`) is in place. Roles/permissions, email notification and tests are still to do. Do not publish placeholder content as official HTC information.
