-- AlterTable
ALTER TABLE "pages" ADD COLUMN     "publishedVersion" INTEGER,
ADD COLUMN     "publishedAt" TIMESTAMP(3),
ADD COLUMN     "hasDraftChanges" BOOLEAN NOT NULL DEFAULT false;

-- Pages already marked PUBLISHED before this migration had no published snapshot.
-- Return them to DRAFT so the public API never serves unreviewed live edits.
UPDATE "pages" SET "status" = 'DRAFT' WHERE "status" = 'PUBLISHED';
