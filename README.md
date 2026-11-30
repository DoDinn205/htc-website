# HTC Website Revamp — DEV-01 Foundation
Monorepo starter for the approved HTC architecture.

## Stack
- Frontend: Next.js + React + TypeScript
- Backend: NestJS + TypeScript
- Database: PostgreSQL
- Local orchestration: Docker Compose
- Package manager: pnpm workspaces

## Prerequisites
- Node.js 22 LTS
- pnpm 10+
- Docker Desktop / Docker Engine with Compose

## Quick start
1. Copy `.env.example` to `.env`.
2. Start PostgreSQL:
   ```bash
   docker compose up -d db
   ```
3. Install dependencies:
   ```bash
   corepack enable
   pnpm install
   ```
4. Start frontend and backend in separate terminals:
   ```bash
   pnpm --filter @htc/web dev
   pnpm --filter @htc/api start:dev
   ```
5. Open:
   - Frontend: http://localhost:3000
   - API health: http://localhost:4000/api/v1/health
   - PostgreSQL: localhost:5432

## Docker
`docker compose up --build` starts frontend, backend and database. The app containers use development commands; for production, add dedicated build targets, migrations, health checks, secrets management and a reverse proxy.

## Workspace layout
- `apps/web`: Next.js public website / future admin UI
- `apps/api`: NestJS REST API
- `packages/`: shared packages (reserved)
- `infra/`: deployment and infrastructure notes

## Environment
Never commit `.env`. Use `.env.example` as a template. Production secrets must be injected by the deployment environment.

## Important
This is a clean foundation scaffold, not a completed website. No real CMS modules, authentication, database schema/migrations, Cloudinary or SMTP integration are implemented yet. Those are subsequent DEV tasks. Do not publish placeholder content as official HTC information.
