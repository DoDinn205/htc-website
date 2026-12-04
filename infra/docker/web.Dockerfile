# Build từ thư mục gốc repo:  docker build -f infra/docker/web.Dockerfile .
FROM node:22-bookworm-slim AS build
RUN corepack enable
WORKDIR /app
# NEXT_PUBLIC_* và rewrites được cố định lúc build, nên phải truyền đúng giá trị thật tại đây
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG API_URL=http://api:4000/api/v1
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    API_URL=$API_URL \
    NEXT_TELEMETRY_DISABLED=1
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --filter @htc/web...
COPY apps/web apps/web
RUN mkdir -p apps/web/public && pnpm --filter @htc/web build

FROM node:22-bookworm-slim AS web
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /app/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
