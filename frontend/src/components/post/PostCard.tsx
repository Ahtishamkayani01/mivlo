"use client";
import { useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Send } from "lucide-react";
import type { FeedPost } from "@/app/store/types";
import { useAppDispatch } from "@/app/store/hooks";
import { openShare } from "@/app/store/slices/uiSlice";
import Avatar from "@/components/ui/Avatar";
import { formatCount, postPath, timeAgo } from "@/lib/utils";
import LikeButton, { useToggleLike } from "./LikeButton";
import LikesModal from "./LikesModal";
import PostMenu from "./PostMenu";
import Caption from "./Caption";
import MediaCarousel from "./MediaCarousel";

export default function PostCard({ post, priority }: { post: FeedPost; priority?: boolean }) {
  const dispatch = useAppDispatch();
  const toggleLike = useToggleLike(post.id, post.likedByMe);
  const [showLikes, setShowLikes] = useState(false);
  const [burst, setBurst] = useState(0);

  // double-tap the photo to like (never unlikes, like Instagram)
  const onDoubleClick = () => {
    setBurst((n) => n + 1);
    if (!post.likedByMe) toggleLike();
  };

  return (
    <article className="border-b border-line pb-4 sm:rounded-2xl sm:border sm:bg-surface sm:pb-3">
      <header className="flex items-center gap-3 px-3 py-3">
        <Link href={`/u/${post.author.username}`}>
          <Avatar user={post.author} size={34} ring />
        </Link>
        <div className="min-w-0 flex-1 text-sm">
          <Link href={`/u/${post.author.username}`} className="font-semibold">{post.author.username}</Link>
          <span className="text-muted"> · {timeAgo(post.createdAt)}</span>
        </div>
        <PostMenu post={post} />
      </header>

      <div className="relative w-full select-none bg-line/40" onDoubleClick={onDoubleClick}>
        <MediaCarousel
          media={post.media}
          fallbackUrl={post.imageUrl}
          alt={post.caption ?? `Post by ${post.author.username}`}
          sizes="(max-width: 640px) 100vw, 600px"
          priority={priority}
          className="aspect-square w-full"
        />
        {burst > 0 && (
          <Heart key={burst} className="animate-heart pointer-events-none absolute top-1/2 left-1/2 size-24 -translate-1/2 fill-white text-white opacity-90 drop-shadow-lg [animation-duration:0.6s]" />
        )}
      </div>

      <div className="flex items-center gap-1 px-2 pt-2">
        <LikeButton postId={post.id} likedByMe={post.likedByMe} />
        <Link href={postPath(post)} aria-label="Comments" className="rounded-full p-1.5 transition-transform hover:scale-110">
          <MessageCircle className="size-6" />
        </Link>
        <button onClick={() => dispatch(openShare(post.id))} aria-label="Send to someone" className="rounded-full p-1.5 transition-transform hover:scale-110">
          <Send className="size-6" />
        </button>
      </div>

      <div className="space-y-1 px-3 text-sm">
        {post.likeCount > 0 && (
          <button onClick={() => setShowLikes(true)} className="font-semibold">
            {formatCount(post.likeCount)} {post.likeCount === 1 ? "like" : "likes"}
          </button>
        )}
        {post.caption && <Caption username={post.author.username} text={post.caption} />}
        {post.commentCount > 0 && (
          <Link href={postPath(post)} className="block text-muted">
            View {post.commentCount === 1 ? "1 comment" : `all ${formatCount(post.commentCount)} comments`}
          </Link>
        )}
      </div>

      <LikesModal postId={showLikes ? post.id : null} onClose={() => setShowLikes(false)} />
    </article>
  );
}
