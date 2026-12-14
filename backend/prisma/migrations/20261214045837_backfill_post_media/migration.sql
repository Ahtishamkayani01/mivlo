-- This is an empty migration.
INSERT INTO "PostMedia" ("id", "postId", "type", "url", "publicId", "thumbnailUrl", "position")
SELECT
  gen_random_uuid()::text,   -- new id for the media row
  p."id",                    -- which post it belongs to
  'IMAGE'::"MediaType",      -- old posts were always images
  p."imageUrl",
  p."imagePublicId",
  NULL,                      -- images have no thumbnail
  0                          -- the only slide = position 0
FROM "Post" p
WHERE p."imagePublicId" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM "PostMedia" m WHERE m."postId" = p."id"
  );