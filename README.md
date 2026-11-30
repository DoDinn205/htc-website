# HTC Website Revamp

Monorepo for the HTC corporate website and its admin CMS.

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
| Pages | `/pages` CRUD, `POST /pages/:id/publish`, `POST /pages/:id/unpublish`, `GET /pages/:id/revisions`, `POST /pages/:id/revisions/:version/restore` |
| Page sections | `/page-sections` CRUD, order and visibility updates |
| Section templates | `/section-templates` CRUD, status toggle |
| Public (no auth) | `GET /public/pages/home?locale=vi`, `GET /public/pages/:slug?locale=vi` |

## Draft / publish model
- Editing a page or its sections changes the **working copy** only and sets `hasDraftChanges`.
- `publish` stores an immutable snapshot as a new `PageRevision` and marks it as `publishedVersion`. The public API serves only that snapshot, so edits never go live by accident.
- `restore` loads an older revision back into the working copy (sections and translations; slug and home-page flag are kept). Publish again to make it live.
- `unpublish` returns the page to `DRAFT`; its revisions are kept.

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
Backend foundation, page builder API and publish workflow are implemented. Admin UI, public site rendering, Media/Cloudinary, Projects, Services, News, Careers, Contacts, Menus and Settings are still to do. Do not publish placeholder content as official HTC information.
