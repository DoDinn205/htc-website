# Triển khai production (một VPS)

Kiến trúc: `Caddy (80/443, tự cấp HTTPS) → web (Next.js) → api (NestJS) → db (PostgreSQL)`. Chỉ Caddy mở cổng ra ngoài; PostgreSQL và API chỉ nằm trong mạng Docker nội bộ. Trình duyệt gọi API qua `/backend/*` của web nên cookie đăng nhập cùng origin.

## Chuẩn bị
- VPS Linux có Docker + Docker Compose plugin; mở cổng 80, 443 (TCP) và 443 (UDP).
- Tên miền trỏ A record về IP của VPS (cần xong trước khi chạy, để Caddy xin được chứng chỉ).

## Triển khai lần đầu
```bash
git clone <repo> /opt/htc-website && cd /opt/htc-website
cp .env.prod.example .env.prod      # điền DOMAIN, DATABASE_PASSWORD, ADMIN_*, CLOUDINARY_*
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build

# Tạo Super Admin (một lần, dùng ADMIN_* trong .env.prod)
docker compose -f docker-compose.prod.yml --env-file .env.prod run --rm migrate pnpm --filter @htc/api db:seed
```
`DOMAIN` được cố định vào bản build của web (`NEXT_PUBLIC_SITE_URL`, rewrite `/backend`). Đổi tên miền thì phải build lại: `up -d --build`.

## Cập nhật phiên bản
```bash
git pull
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```
Dịch vụ `migrate` tự áp dụng migration mới trước khi API khởi động; API chỉ chạy khi migrate thành công.

## Kiểm tra
- `docker compose -f docker-compose.prod.yml --env-file .env.prod ps` — các dịch vụ phải `healthy`.
- `docker compose ... logs -f api` (hoặc `web`, `caddy`) — log đã giới hạn 10 MB x 5 file mỗi dịch vụ.
- Mở `https://<DOMAIN>/sitemap.xml`, `/robots.txt`, `/admin/login`.

## Sao lưu và khôi phục
Ảnh nằm trên Cloudinary nên chỉ cần sao lưu database.
```bash
./infra/backup.sh                    # tạo backups/htc_YYYYMMDD_HHMMSS.dump, giữ 14 ngày (KEEP_DAYS)
crontab -e                           # 30 2 * * * cd /opt/htc-website && ./infra/backup.sh >> backups/backup.log 2>&1
```
Khôi phục (ghi đè dữ liệu hiện tại):
```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod stop api web
docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T db \
  sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' < backups/htc_XXXX.dump
docker compose -f docker-compose.prod.yml --env-file .env.prod start api web
```
Nên chép thư mục `backups/` sang nơi khác (máy khác, object storage) định kỳ; sao lưu cùng ổ đĩa với VPS không cứu được khi mất VPS. Hãy thử khôi phục thử ít nhất một lần.

## Lưu ý bảo mật
- `.env.prod` chỉ nằm trên VPS, không commit (đã bị `.gitignore` chặn). Mật khẩu DB chỉ dùng chữ và số.
- Đổi mật khẩu Super Admin ngay sau lần đăng nhập đầu.
- Bật tường lửa chỉ cho phép 22, 80, 443 (ví dụ `ufw`), tắt đăng nhập SSH bằng mật khẩu.
- `TRUST_PROXY_HOPS=2` (Caddy + web) để giới hạn gửi form liên hệ theo đúng IP khách. Nếu thêm/bớt lớp proxy phải chỉnh lại.
- Chưa có SMTP: thông báo email cho form liên hệ sẽ làm sau khi chọn nhà cung cấp.

## Phát triển local
`docker-compose.yml` (gốc repo) chỉ dành cho dev; dùng `docker-compose.prod.yml` cho production.
