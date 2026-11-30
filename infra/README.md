# Infrastructure notes
- Local development uses Docker Compose and PostgreSQL named volume `htc_pgdata`.
- Production deployment must add TLS reverse proxy, secrets management, database backup/restore, monitoring and log retention.
- Do not expose PostgreSQL publicly in production.
- Cloudinary and SMTP credentials are intentionally not included; add them to secret storage when integration work begins.
