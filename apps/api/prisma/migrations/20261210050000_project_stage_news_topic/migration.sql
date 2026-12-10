-- CreateEnum
CREATE TYPE "ProjectStage" AS ENUM ('ONGOING', 'COMPLETED');

-- CreateEnum
CREATE TYPE "NewsTopic" AS ENUM ('COMPANY', 'PROJECT', 'MARKET');

-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "stage" "ProjectStage" NOT NULL DEFAULT 'COMPLETED';

-- AlterTable
ALTER TABLE "news" ADD COLUMN     "topic" "NewsTopic" NOT NULL DEFAULT 'COMPANY';
