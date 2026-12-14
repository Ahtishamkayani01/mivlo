-- Short share links: /p/aZ3k9Qx2 instead of /p/<36-char uuid>

-- 1. Add the column as OPTIONAL, so existing posts don't break the ALTER
ALTER TABLE "Post" ADD COLUMN "shortCode" VARCHAR(8);

-- 2. Backfill: a random 8-char base62 code for every existing post.
--    A function (VOLATILE) runs once PER ROW; a plain subquery would run once
--    and give every post the SAME code.
CREATE FUNCTION pg_temp.random_short_code() RETURNS TEXT AS $$
  SELECT string_agg(
    substr('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
           floor(random() * 62)::int + 1, 1),
    '')
  FROM generate_series(1, 8);
$$ LANGUAGE sql VOLATILE;

UPDATE "Post" SET "shortCode" = pg_temp.random_short_code() WHERE "shortCode" IS NULL;

-- 3. Now every row has a code: make it required + unique
ALTER TABLE "Post" ALTER COLUMN "shortCode" SET NOT NULL;
CREATE UNIQUE INDEX "Post_shortCode_key" ON "Post"("shortCode");
