"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ImageOff, MessageCircle, Send } from "lucide-react";
import { useGetPostQuery } from "@/app/store/services/postApi";
import { useAppDispatch } from "@/app/store/hooks";
import { openShare } from "@/app/store/slices/uiSlice";
import Avatar from "@/components/ui/Avatar";
import Spinner from "@/components/ui/Spinner";
import EmptyState from "@/components/ui/EmptyState";
import LikeButton from "@/components/post/LikeButton";
import LikesModal from "@/components/post/LikesModal";
import PostMenu from "@/components/post/PostMenu";
import Caption from "@/components/post/Caption";
import MediaCarousel from "@/components/post/MediaCarousel";
import { CommentForm, CommentList } from "@/components/post/Comments";
import { buttonStyles } from "@/components/ui/Button";
import { formatCount, timeAgo } from "@/lib/utils";

export default function PostView() {
  const { postId } = useParams<{ postId: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { data, isLoading, isError } = useGetPostQuery(postId);
  const [showLikes, setShowLikes] = useState(false);

  if (isLoading) return <Spinner className="py-20" />;
  if (isError || !data)
    return (
      <EmptyState icon={ImageOff} title="Post not available" text="It may have been deleted, or the link is wrong.">
        <Link href="/" className={buttonStyles()}>Back to feed</Link>
      </EmptyState>
    );

  const post = data.post;
  return (
    <div className="w-full max-w-5xl sm:p-6">
      <button onClick={() => router.back()} className="mb-3 hidden items-center gap-1 text-sm text-muted hover:text-fg sm:flex">
        <ArrowLeft className="size-4" /> Back
      </button>
      <div className="overflow-hidden border-line sm:rounded-2xl sm:border md:grid md:grid-cols-[minmax(0,1fr)_380px]">
        <MediaCarousel
          media={post.media}
          fallbackUrl={post.imageUrl}
          alt={post.caption ?? `Post by ${post.author.username}`}
          fit="contain"
          sizes="(max-width: 768px) 100vw, 640px"
          priority
          className="aspect-square bg-black"
        />

        <div className="flex flex-col md:max-h-[640px]">
          <header className="flex items-center gap-3 border-b border-line px-4 py-3">
            <Link href={`/u/${post.author.username}`}><Avatar user={post.author} size={34} ring /></Link>
            <Link href={`/u/${post.author.username}`} className="flex-1 text-sm font-semibold">{post.author.username}</Link>
            <PostMenu post={post} onDeleted={() => router.replace(`/u/${post.author.username}`)} />
          </header>

          <div className="flex-1 overflow-y-auto">
            {post.caption && (
              <div className="flex gap-3 border-b border-line px-4 py-3 text-sm">
                <Avatar user={post.author} size={32} />
                <div className="min-w-0 flex-1">
                  <Caption username={post.author.username} text={post.caption} full />
                  <p className="mt-1 text-xs text-muted">
                    {timeAgo(post.createdAt)}
                    {post.updatedAt !== post.createdAt && " · edited"}
                  </p>
                </div>
              </div>
            )}
            <CommentList postId={post.id} postOwnerId={post.authorId} />
          </div>

          <div className="border-t border-line">
            <div className="flex items-center gap-1 px-2 pt-2">
              <LikeButton postId={post.id} likedByMe={post.likedByMe} />
              <label htmlFor="comment-input" className="cursor-pointer rounded-full p-1.5" aria-label="Comment"><MessageCircle className="size-6" /></label>
              <button onClick={() => dispatch(openShare(post.id))} aria-label="Send to someone" className="rounded-full p-1.5"><Send className="size-6" /></button>
            </div>
            <div className="px-4 pb-2 text-sm">
              <button onClick={() => setShowLikes(true)} disabled={post.likeCount === 0} className="font-semibold disabled:font-normal disabled:text-muted">
                {post.likeCount === 0 ? "Be the first to like this" : `${formatCount(post.likeCount)} ${post.likeCount === 1 ? "like" : "likes"}`}
              </button>
              <p className="text-xs text-muted">{new Date(post.createdAt).toLocaleDateString(undefined, { dateStyle: "long" })}</p>
            </div>
            <CommentForm postId={post.id} />
          </div>
        </div>
      </div>
      <LikesModal postId={showLikes ? post.id : null} onClose={() => setShowLikes(false)} />
    </div>
  );
}
