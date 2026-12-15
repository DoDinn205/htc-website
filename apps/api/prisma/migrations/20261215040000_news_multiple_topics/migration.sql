-- Một tin có thể thuộc nhiều mục: chuyển cột topic (một giá trị) thành topics (mảng)
ALTER TABLE "news" ADD COLUMN "topics" "NewsTopic"[] DEFAULT ARRAY['COMPANY']::"NewsTopic"[];

UPDATE "news" SET "topics" = ARRAY["topic"]::"NewsTopic"[];

ALTER TABLE "news" DROP COLUMN "topic";
