"use client";
import { useState } from "react";
import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import {
  useCreateCommentMutation,
  useDeleteCommentMutation,
  useGetCommentsInfiniteQuery,
  useUpdateCommentMutation,
} from "@/app/store/services/commentApi";
import { errorMessage } from "@/app/store/services/api";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { showToast } from "@/app/store/slices/uiSlice";
import type { Comment } from "@/app/store/types";
import Avatar from "@/components/ui/Avatar";
import Spinner from "@/components/ui/Spinner";
import { Textarea } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { LIMITS, timeAgo } from "@/lib/utils";

function CommentItem({ c, postId, postOwnerId }: { c: Comment; postId: string; postOwnerId: string }) {
  const dispatch = useAppDispatch();
  const meId = useAppSelector((s) => s.user.user?.id);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(c.content);
  const [update, upd] = useUpdateCommentMutation();
  const [remove, del] = useDeleteCommentMutation();

  const isMine = c.user.id === meId;
  const canDelete = isMine || postOwnerId === meId; // writer OR post owner (same rule as backend)
  const edited = c.updatedAt !== c.createdAt;

  const save = async () => {
    try {
      await update({ commentId: c.id, postId, content: text }).unwrap();
      setEditing(false);
    } catch (e) {
      dispatch(showToast(errorMessage(e), "error"));
    }
  };
  const onDelete = async () => {
    try {
      await remove({ commentId: c.id, postId }).unwrap();
    } catch (e) {
      dispatch(showToast(errorMessage(e), "error"));
    }
  };

  return (
    <li className="group flex gap-3 px-4 py-2.5">
      <Link href={`/u/${c.user.username}`}>
        <Avatar user={c.user} size={32} />
      </Link>
      <div className="min-w-0 flex-1 text-sm">
        {editing ? (
          <div className="space-y-2">
            <Textarea rows={2} value={text} maxLength={LIMITS.COMMENT_MAX} onChange={(e) => setText(e.target.value)} autoFocus />
            <div className="flex gap-2">
              <Button size="sm" onClick={save} loading={upd.isLoading} disabled={!text.trim()}>Save</Button>
              <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setText(c.content); }}>Cancel</Button>
            </div>
          </div>
        ) : (
          <p className="break-words whitespace-pre-line">
            <Link href={`/u/${c.user.username}`} className="mr-1.5 font-semibold">{c.user.username}</Link>
            {c.content}
          </p>
        )}
        <p className="mt-1 text-xs text-muted">
          {timeAgo(c.createdAt)}
          {edited && " · edited"}
        </p>
      </div>
      {!editing && (isMine || canDelete) && (
        <div className="flex items-start gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
          {isMine && (
            <button onClick={() => setEditing(true)} aria-label="Edit comment" className="rounded p-1 text-muted hover:text-fg">
              <Pencil className="size-4" />
            </button>
          )}
          {canDelete && (
            <button onClick={onDelete} disabled={del.isLoading} aria-label="Delete comment" className="rounded p-1 text-muted hover:text-danger">
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      )}
    </li>
  );
}

export function CommentList({ postId, postOwnerId }: { postId: string; postOwnerId: string }) {
  const q = useGetCommentsInfiniteQuery(postId);
  const comments = q.data?.pages.flatMap((p) => p.comments) ?? [];
  if (q.isLoading) return <Spinner />;
  if (comments.length === 0) return <p className="px-4 py-8 text-center text-sm text-muted">No comments yet. Start the conversation.</p>;
  return (
    <>
      <ul className="py-1">
        {comments.map((c) => (
          <CommentItem key={c.id} c={c} postId={postId} postOwnerId={postOwnerId} />
        ))}
      </ul>
      {q.hasNextPage && (
        <button onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage} className="w-full py-2 text-sm font-semibold text-muted hover:text-fg">
          {q.isFetchingNextPage ? "Loading…" : "Load more comments"}
        </button>
      )}
    </>
  );
}

export function CommentForm({ postId }: { postId: string }) {
  const dispatch = useAppDispatch();
  const [text, setText] = useState("");
  const [create, c] = useCreateCommentMutation();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await create({ postId, content: text }).unwrap();
      setText("");
    } catch (err) {
      dispatch(showToast(errorMessage(err), "error"));
    }
  };
  return (
    <form onSubmit={submit} className="flex items-center gap-2 border-t border-line px-4 py-3">
      <input
        id="comment-input"
        value={text}
        maxLength={LIMITS.COMMENT_MAX}
        onChange={(e) => setText(e.target.value)}
        placeholder="Add a comment…"
        className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
      />
      <button type="submit" disabled={!text.trim() || c.isLoading} className="text-sm font-semibold text-accent disabled:opacity-40">
        Post
      </button>
    </form>
  );
}
