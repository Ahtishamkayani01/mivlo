"use client";
import Link from "next/link";
import { Camera, Users } from "lucide-react";
import { useAppSelector } from "@/app/store/hooks";
import { useGetFeedInfiniteQuery } from "@/app/store/services/feedApi";
import { useGetFollowingInfiniteQuery } from "@/app/store/services/followApi";
import { errorMessage } from "@/app/store/services/api";
import PostCard from "@/components/post/PostCard";
import Avatar from "@/components/ui/Avatar";
import Spinner from "@/components/ui/Spinner";
import LoadMore from "@/components/ui/LoadMore";
import EmptyState from "@/components/ui/EmptyState";
import Button, { buttonStyles } from "@/components/ui/Button";

// row of people I follow, with the story-gradient ring (tap → their profile)
function FollowingStrip() {
  const me = useAppSelector((s) => s.user.user)!;
  const { data } = useGetFollowingInfiniteQuery(me.username);
  const users = data?.pages[0]?.users ?? [];
  return (
    <div className="flex gap-4 overflow-x-auto px-4 py-4 [scrollbar-width:none] sm:rounded-2xl sm:border sm:border-line sm:bg-surface">
      <Link href="/create" className="flex w-16 shrink-0 flex-col items-center gap-1">
        <span className="relative">
          <Avatar user={me} size={58} />
          <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border-2 border-bg bg-accent text-sm leading-none font-bold text-white">+</span>
        </span>
        <span className="w-full truncate text-center text-xs text-muted">New post</span>
      </Link>
      {users.map((u) => (
        <Link key={u.id} href={`/u/${u.username}`} className="flex w-16 shrink-0 flex-col items-center gap-1">
          <Avatar user={u} size={58} ring />
          <span className="w-full truncate text-center text-xs">{u.username}</span>
        </Link>
      ))}
    </div>
  );
}

export default function FeedView() {
  const q = useGetFeedInfiniteQuery();
  const posts = q.data?.pages.flatMap((p) => p.posts) ?? [];

  return (
    <div className="w-full max-w-[600px] space-y-4 sm:py-6">
      <FollowingStrip />
      {q.isLoading ? (
        <Spinner />
      ) : q.isError ? (
        <div className="p-8 text-center text-sm text-muted">
          <p>{errorMessage(q.error)}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => q.refetch()}>Try again</Button>
        </div>
      ) : posts.length === 0 ? (
        <EmptyState icon={Users} title="Your feed is empty" text="Follow people to see their posts here, or share your first photo.">
          <div className="flex gap-2">
            <Link href="/search" className={buttonStyles()}>Find people</Link>
            <Link href="/create" className={buttonStyles("secondary")}><Camera className="size-4" /> New post</Link>
          </div>
        </EmptyState>
      ) : (
        <>
          {posts.map((p, i) => (
            <PostCard key={p.id} post={p} priority={i === 0} />
          ))}
          <LoadMore hasMore={!!q.hasNextPage} loading={q.isFetchingNextPage} onLoad={() => q.fetchNextPage()} />
          {!q.hasNextPage && <p className="py-6 text-center text-sm text-muted">You&apos;re all caught up ✨</p>}
        </>
      )}
    </div>
  );
}
