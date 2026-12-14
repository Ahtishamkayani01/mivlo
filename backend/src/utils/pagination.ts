import { Request } from "express";
import { PAGE_DEFAULT, PAGE_MAX } from "../constants/message";

// read ?limit=&cursor= from the URL (limit always 1..PAGE_MAX)
export function getPageParams(req: Request) {
  const limit = Math.min(
    Math.max(Number(req.query.limit) || PAGE_DEFAULT, 1),
    PAGE_MAX,
  );
  const cursor =
    typeof req.query.cursor === "string" ? req.query.cursor : undefined;
  return { limit, cursor };
}

// the Prisma part: take 1 extra, start after the cursor row
export function cursorArgs(limit: number, cursor?: string) {
  return {
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  };
}

// remove the extra row and return the next cursor (or null on the last page)
export function getNextCursor<T extends { id: string }>(rows: T[], limit: number) {
  const hasMore = rows.length > limit;
  if (hasMore) rows.pop();
  return hasMore ? rows[rows.length - 1].id : null;
}