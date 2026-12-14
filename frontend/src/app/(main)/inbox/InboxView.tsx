"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Inbox, Send, Undo2 } from "lucide-react";
import { useDeleteShareMutation, useGetInboxInfiniteQuery, useGetSentInfiniteQuery } from "@/app/store/services/shareApi";
import { errorMessage } from "@/app/store/services/api";
import { useAppDispatch } from "@/app/store/hooks";
import { showToast } from "@/app/store/slices/uiSlice";
import type { SharedPost, UserLite } from "@/app/store/types";
import Avatar from "@/components/ui/Avatar";
import Spinner from "@/components/ui/Spinner";
import LoadMore from "@/components/ui/LoadMore";
import EmptyState from "@/components/ui/EmptyState";
import { cn, postPath, timeAgo } from "@/lib/utils";

function ShareItem({
  person,
  verb,
  message,
  createdAt,
  post,
  action,
}: {
  person: UserLite;
  verb: string;
  message: string | null;
  createdAt: string;
  post: SharedPost;
  action?: React.ReactNode;
}) {
  return (
    <li className="flex gap-3 px-4 py-3">
      <Link href={`/u/${person.username}`}><Avatar user={person} size={44} /></Link>
      <div className="min-w-0 flex-1 text-sm">
        <p>
          <Link href={`/u/${person.username}`} className="font-semibold">{person.username}</Link>{" "}
          <span className="text-muted">{verb} a post by</span>{" "}
          <Link href={`/u/${post.author.username}`} className="font-semibold">{post.author.username}</Link>
          <span className="text-muted"> · {timeAgo(createdAt)}</span>
        </p>
        {message && <p className="mt-1.5 inline-block rounded-2xl rounded-tl-sm bg-accent-soft px-3 py-1.5 break-words">{message}</p>}
        {action && <div className="mt-1.5">{action}</div>}
      </div>
      <Link href={postPath(post)} className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-surface" aria-label="Open post">
        <Image src={post.imageUrl} alt={post.caption ?? "Shared post"} fill sizes="56px" className="object-cover" />
      </Link>
    </li>
  );
}

function InboxList() {
  const q = useGetInboxInfiniteQuery();
  const shares = q.data?.pages.flatMap((p) => p.shares) ?? [];
  if (q.isLoading) return <Spinner />;
  if (shares.length === 0) return <EmptyState icon={Inbox} title="No messages yet" text="When someone sends you a post, it shows up here." />;
  return (
    <ul className="divide-y divide-line">
      {shares.map((s) => (
        <ShareItem key={s.id} person={s.sender} verb="sent you" message={s.message} createdAt={s.createdAt} post={s.post} />
      ))}
      <LoadMore hasMore={!!q.hasNextPage} loading={q.isFetchingNextPage} onLoad={() => q.fetchNextPage()} />
    </ul>
  );
}

function SentList() {
  const dispatch = useAppDispatch();
  const q = useGetSentInfiniteQuery();
  const [unsend, u] = useDeleteShareMutation();
  const shares = q.data?.pages.flatMap((p) => p.shares) ?? [];

  const onUnsend = async (shareId: string) => {
    try {
      await unsend(shareId).unwrap();
      dispatch(showToast("Unsent"));
    } catch (e) {
      dispatch(showToast(errorMessage(e), "error"));
    }
  };

  if (q.isLoading) return <Spinner />;
  if (shares.length === 0) return <EmptyState icon={Send} title="Nothing sent yet" text="Tap the paper plane on any post to send it to someone." />;
  return (
    <ul className="divide-y divide-line">
      {shares.map((s) => (
        <ShareItem
          key={s.id}
          person={s.receiver}
          verb="← you sent"
          message={s.message}
          createdAt={s.createdAt}
          post={s.post}
          action={
            <button onClick={() => onUnsend(s.id)} disabled={u.isLoading} className="flex items-center gap-1 text-xs font-semibold text-muted hover:text-danger">
              <Undo2 className="size-3.5" /> Unsend
            </button>
          }
        />
      ))}
      <LoadMore hasMore={!!q.hasNextPage} loading={q.isFetchingNextPage} onLoad={() => q.fetchNextPage()} />
    </ul>
  );
}

export default function InboxView() {
  const [tab, setTab] = useState<"inbox" | "sent">("inbox");
  const tabClass = (t: typeof tab) =>
    cn("flex-1 border-b-2 py-3 text-sm font-semibold transition-colors", tab === t ? "border-accent text-accent" : "border-transparent text-muted hover:text-fg");
  return (
    <div className="w-full max-w-[600px] sm:py-6">
      <h1 className="hidden px-4 pb-2 text-2xl font-bold sm:block">Messages</h1>
      <div className="sticky top-14 z-10 flex bg-bg md:top-0">
        <button className={tabClass("inbox")} onClick={() => setTab("inbox")}>Received</button>
        <button className={tabClass("sent")} onClick={() => setTab("sent")}>Sent</button>
      </div>
      {tab === "inbox" ? <InboxList /> : <SentList />}
    </div>
  );
}
