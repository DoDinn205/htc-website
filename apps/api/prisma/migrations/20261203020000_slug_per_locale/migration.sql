-- Slugs become per-language: /vi/gioi-thieu and /en/about can differ.
-- Existing rows keep their current slug for every language (backfilled from the parent row).

-- pages
ALTER TABLE "page_translations" ADD COLUMN "slug" TEXT;
UPDATE "page_translations" AS t SET "slug" = p."slug" FROM "pages" AS p WHERE t."pageId" = p."id";
ALTER TABLE "page_translations" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "page_translations_locale_slug_key" ON "page_translations"("locale", "slug");
DROP INDEX "pages_slug_key";
ALTER TABLE "pages" DROP COLUMN "slug";

-- projects
ALTER TABLE "project_translations" ADD COLUMN "slug" TEXT;
UPDATE "project_translations" AS t SET "slug" = p."slug" FROM "projects" AS p WHERE t."projectId" = p."id";
ALTER TABLE "project_translations" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "project_translations_locale_slug_key" ON "project_translations"("locale", "slug");
DROP INDEX "projects_slug_key";
ALTER TABLE "projects" DROP COLUMN "slug";

-- services
ALTER TABLE "service_translations" ADD COLUMN "slug" TEXT;
UPDATE "service_translations" AS t SET "slug" = p."slug" FROM "services" AS p WHERE t."serviceId" = p."id";
ALTER TABLE "service_translations" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "service_translations_locale_slug_key" ON "service_translations"("locale", "slug");
DROP INDEX "services_slug_key";
ALTER TABLE "services" DROP COLUMN "slug";

-- news
ALTER TABLE "news_translations" ADD COLUMN "slug" TEXT;
UPDATE "news_translations" AS t SET "slug" = p."slug" FROM "news" AS p WHERE t."newsId" = p."id";
ALTER TABLE "news_translations" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "news_translations_locale_slug_key" ON "news_translations"("locale", "slug");
DROP INDEX "news_slug_key";
ALTER TABLE "news" DROP COLUMN "slug";

-- job_posts
ALTER TABLE "job_post_translations" ADD COLUMN "slug" TEXT;
UPDATE "job_post_translations" AS t SET "slug" = p."slug" FROM "job_posts" AS p WHERE t."jobPostId" = p."id";
ALTER TABLE "job_post_translations" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "job_post_translations_locale_slug_key" ON "job_post_translations"("locale", "slug");
DROP INDEX "job_posts_slug_key";
ALTER TABLE "job_posts" DROP COLUMN "slug";
