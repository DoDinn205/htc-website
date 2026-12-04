# Build từ thư mục gốc repo:  docker build -f infra/docker/api.Dockerfile --target api .
FROM node:22-bookworm-slim AS base
# Prisma cần openssl; ca-certificates để gọi HTTPS
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN corepack enable
WORKDIR /app

FROM base AS build
# prisma.config.ts đọc DATABASE_URL khi nạp; giá trị này không dùng để kết nối lúc build
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter @htc/api...
COPY apps/api apps/api
RUN pnpm --filter @htc/api build
# tsc không chép file engine của Prisma sang dist: chép thủ công cạnh client đã biên dịch
RUN cd apps/api && for f in generated/prisma/*.node generated/prisma/schema.prisma; do \
      if [ -e "$f" ]; then cp "$f" dist/generated/prisma/; fi; \
    done

# Chạy migration (và seed lần đầu); cần pnpm + prisma CLI nên giữ nguyên toàn bộ node_modules
FROM build AS migrate
WORKDIR /app
CMD ["pnpm", "--filter", "@htc/api", "db:deploy"]

# Dịch vụ API
FROM build AS api
WORKDIR /app/apps/api
ENV NODE_ENV=production PORT=4000
USER node
EXPOSE 4000
CMD ["node", "dist/src/main.js"]
