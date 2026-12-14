// Shapes returned by the MIVLO backend (see backend/src/docs/openapi.ts)

export type UserLite = {
  id: string;
  username: string;
  avatarUrl: string | null;
};

export type Me = UserLite & {
  email: string;
  name: string | null;
  bio: string | null;
  dateOfBirth: string;
  createdAt: string;
  updatedAt: string;
};

export type AuthResponse = { message: string; token: string; user: Me };

export type MediaType = "IMAGE" | "VIDEO";

// one slide of a post (image or video), sorted by position
export type PostMedia = {
  id: string;
  type: MediaType;
  url: string;
  thumbnailUrl: string | null; // video poster (first frame); null for images
  position: number;
};

export type Post = {
  id: string;
  shortCode: string; // 8 chars, used in share links: /p/aZ3k9Qx2
  imageUrl: string; // cover: first slide, or its thumbnail for a video
  caption: string | null;
  authorId: string;
  createdAt: string;
  updatedAt: string;
  author?: UserLite;
  likeCount?: number;
  commentCount?: number;
  likedByMe?: boolean;
  media?: PostMedia[]; // create / single post / feed
  mediaCount?: number; // profile grid: > 1 = carousel
  coverType?: MediaType; // profile grid: first slide's type
};

export type FeedPost = Post & {
  author: UserLite;
  media: PostMedia[];
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

export type PostDetail = Post & {
  author: UserLite;
  media: PostMedia[];
  likeCount: number;
  likedByMe: boolean;
};

export type UserProfile = UserLite & {
  name: string | null;
  bio: string | null;
  createdAt: string;
  postCount: number;
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
  isMe: boolean;
};

export type SearchUser = UserLite & {
  name: string | null;
  isFollowing: boolean;
  isMe: boolean;
};

export type Comment = {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  user: UserLite;
};

export type LikeUser = UserLite & { likedAt: string };
export type FollowUser = UserLite & { followedAt: string };

export type SharedPost = {
  id: string;
  shortCode: string;
  imageUrl: string;
  caption: string | null;
  author: UserLite;
};
export type InboxShare = {
  id: string;
  message: string | null;
  createdAt: string;
  sender: UserLite;
  post: SharedPost;
};
export type SentShare = {
  id: string;
  message: string | null;
  createdAt: string;
  receiver: UserLite;
  post: SharedPost;
};

// every list endpoint uses cursor pagination
export type Page = { nextCursor: string | null };
export type Cursor = string | null;

export type ApiError = { message: string; errors?: string[] };
