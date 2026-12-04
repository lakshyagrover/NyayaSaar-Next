-- AlterTable
ALTER TABLE "Case" ADD COLUMN     "bookmarked" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Citation" ADD COLUMN     "bookmarked" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Summary" ADD COLUMN     "reviewed" BOOLEAN NOT NULL DEFAULT false;
