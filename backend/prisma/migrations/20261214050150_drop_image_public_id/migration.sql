/*
  Warnings:

  - You are about to drop the column `imagePublicId` on the `Post` table. All the data in the column will be lost.
    (Safe: backfill_post_media copied every value into PostMedia.publicId first.)

*/
-- AlterTable
ALTER TABLE "Post" DROP COLUMN "imagePublicId";
