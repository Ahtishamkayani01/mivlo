import clsx, { type ClassValue } from "clsx";

export const cn = (...c: ClassValue[]) => clsx(c);

// Post page URL uses the 8-char shortCode: /p/aZ3k9Qx2 (backend also accepts the uuid)
export const postPath = (post: { shortCode: string }) => `/p/${post.shortCode}`;
export const postUrl = (post: { shortCode: string }) => `${location.origin}${postPath(post)}`;

// "2m", "3h", "5d", then a date
export function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export const formatCount = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
  : n >= 10_000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`
  : n.toLocaleString();

// same rules as the backend (backend/src/constants/message.ts)
export const LIMITS = {
  CAPTION_MAX: 2200,
  COMMENT_MAX: 500,
  NAME_MAX: 50,
  BIO_MAX: 150,
  SHARE_MESSAGE_MAX: 300,
  IMAGE_MAX_MB: 10,
  VIDEO_MAX_MB: 100,
  MEDIA_MAX_FILES: 10,
  USERNAME_REGEX: /^[a-z0-9._]{3,30}$/,
};
