"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Camera, Heart, Layers2, MessageCircle, Play, UserX } from "lucide-react";
import { useGetProfileQuery } from "@/app/store/services/userApi";
import { useGetUserPostsInfiniteQuery } from "@/app/store/services/postApi";
import Avatar from "@/components/ui/Avatar";
import Spinner from "@/components/ui/Spinner";
import LoadMore from "@/components/ui/LoadMore";
import EmptyState from "@/components/ui/EmptyState";
import { buttonStyles } from "@/components/ui/Button";
import FollowButton from "@/components/user/FollowButton";
import FollowListModal from "@/components/user/FollowListModal";
import { formatCount, postPath } from "@/lib/utils";

function PostGrid({ username, isMe }: { username: string; isMe: boolean }) {
  const q = useGetUserPostsInfiniteQuery(username);
  const posts = q.data?.pages.flatMap((p) => p.posts) ?? [];
  if (q.isLoading) return <Spinner />;
  if (posts.length === 0)
    return (
      <EmptyState icon={Camera} title={isMe ? "Share your first photo" : "No posts yet"} text={isMe ? "When you share photos, they will appear on your profile." : undefined}>
        {isMe && <Link href="/create" className={buttonStyles()}>New post</Link>}
      </EmptyState>
    );
  return (
    <>
      <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
        {posts.map((p) => (
          <Link key={p.id} href={postPath(p)} className="group relative aspect-square overflow-hidden bg-surface">
            <Image src={p.imageUrl} alt={p.caption ?? "Post"} fill sizes="(max-width: 768px) 33vw, 300px" className="object-cover transition-transform group-hover:scale-105" />
            {/* corner icon like Instagram: play = video cover, stacked squares = carousel */}
            {(p.coverType === "VIDEO" || (p.mediaCount ?? 1) > 1) && (
              <span className="absolute top-2 right-2 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                {p.coverType === "VIDEO" ? (
                  <Play className="size-5 fill-white" aria-label="Video" />
                ) : (
                  <Layers2 className="size-5" aria-label="Several photos" />
                )}
              </span>
            )}
            <span className="absolute inset-0 hidden items-center justify-center gap-5 bg-black/40 font-semibold text-white group-hover:flex">
              <span className="flex items-center gap-1.5"><Heart className="size-5 fill-white" /> {formatCount(p.likeCount ?? 0)}</span>
              <span className="flex items-center gap-1.5"><MessageCircle className="size-5 fill-white" /> {formatCount(p.commentCount ?? 0)}</span>
            </span>
          </Link>
        ))}
      </div>
      <LoadMore hasMore={!!q.hasNextPage} loading={q.isFetchingNextPage} onLoad={() => q.fetchNextPage()} />
    </>
  );
}

export default function ProfileView() {
  const params = useParams<{ username: string }>();
  const username = decodeURIComponent(params.username).toLowerCase();
  const { data, isLoading, isError } = useGetProfileQuery(username);
  const [list, setList] = useState<"followers" | "following" | null>(null);

  if (isLoading) return <Spinner className="py-20" />;
  if (isError || !data)
    return (
      <EmptyState icon={UserX} title="User not found" text={`There is no account called “${username}”.`}>
        <Link href="/search" className={buttonStyles()}>Search people</Link>
      </EmptyState>
    );

  const u = data.user;
  const stat = (n: number, label: string, onClick?: () => void) => (
    <button onClick={onClick} disabled={!onClick} className="text-center sm:text-left">
      <span className="block font-bold sm:inline">{formatCount(n)}</span>{" "}
      <span className="text-sm text-muted sm:text-base sm:text-fg">{label}</span>
    </button>
  );

  return (
    <div className="w-full max-w-4xl sm:px-6 sm:py-8">
      <header className="flex items-center gap-6 px-4 py-6 sm:gap-16 sm:px-8">
        <Avatar user={u} size={88} ring className="sm:hidden" />
        <Avatar user={u} size={150} ring className="hidden sm:block" />
        <div className="min-w-0 flex-1 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="truncate text-xl font-semibold">{u.username}</h1>
            {u.isMe ? (
              <Link href="/settings" className={buttonStyles("secondary", "sm")}>Edit profile</Link>
            ) : (
              <FollowButton username={u.username} isFollowing={u.isFollowing} />
            )}
          </div>
          <div className="hidden gap-8 sm:flex">
            {stat(u.postCount, u.postCount === 1 ? "post" : "posts")}
            {stat(u.followerCount, u.followerCount === 1 ? "follower" : "followers", () => setList("followers"))}
            {stat(u.followingCount, "following", () => setList("following"))}
          </div>
          <div className="hidden text-sm sm:block">
            {u.name && <p className="font-semibold">{u.name}</p>}
            {u.bio && <p className="whitespace-pre-line">{u.bio}</p>}
          </div>
        </div>
      </header>

      {/* phones: bio + stats under the header */}
      <div className="px-4 pb-4 text-sm sm:hidden">
        {u.name && <p className="font-semibold">{u.name}</p>}
        {u.bio && <p className="whitespace-pre-line">{u.bio}</p>}
      </div>
      <div className="flex justify-around border-y border-line py-3 sm:hidden">
        {stat(u.postCount, "posts")}
        {stat(u.followerCount, "followers", () => setList("followers"))}
        {stat(u.followingCount, "following", () => setList("following"))}
      </div>

      <div className="sm:border-t sm:border-line sm:pt-1">
        <PostGrid username={u.username} isMe={u.isMe} />
      </div>

      <FollowListModal username={u.username} kind={list} onClose={() => setList(null)} />
    </div>
  );
}
