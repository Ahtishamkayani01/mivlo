"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { useDeletePostMutation, useUpdatePostMutation } from "@/app/store/services/postApi";
import { errorMessage } from "@/app/store/services/api";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { showToast } from "@/app/store/slices/uiSlice";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { LIMITS, postPath, postUrl } from "@/lib/utils";

type Props = {
  post: { id: string; shortCode: string; authorId: string; caption: string | null };
  onDeleted?: () => void;
};

export default function PostMenu({ post, onDeleted }: Props) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const meId = useAppSelector((s) => s.user.user?.id);
  const isMine = post.authorId === meId;

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [caption, setCaption] = useState(post.caption ?? "");
  const ref = useRef<HTMLDivElement>(null);

  const [updatePost, upd] = useUpdatePostMutation();
  const [deletePost, del] = useDeletePostMutation();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const copyLink = async () => {
    setOpen(false);
    await navigator.clipboard.writeText(postUrl(post));
    dispatch(showToast("Link copied"));
  };

  const save = async () => {
    try {
      await updatePost({ postId: post.id, caption }).unwrap();
      setEditing(false);
      dispatch(showToast("Caption updated"));
    } catch (e) {
      dispatch(showToast(errorMessage(e), "error"));
    }
  };

  const remove = async () => {
    try {
      await deletePost(post.id).unwrap();
      setConfirmDelete(false);
      dispatch(showToast("Post deleted"));
      onDeleted?.();
    } catch (e) {
      dispatch(showToast(errorMessage(e), "error"));
    }
  };

  const item = "block w-full px-4 py-2.5 text-left text-sm hover:bg-surface";

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-label="Post options" className="rounded-full p-1.5 text-muted hover:bg-surface hover:text-fg">
        <MoreHorizontal className="size-5" />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-xl border border-line bg-bg py-1 shadow-lg">
          <button className={item} onClick={() => { setOpen(false); router.push(postPath(post)); }}>Go to post</button>
          <button className={item} onClick={copyLink}>Copy link</button>
          {isMine && (
            <>
              <button className={item} onClick={() => { setOpen(false); setCaption(post.caption ?? ""); setEditing(true); }}>Edit caption</button>
              <button className={`${item} font-semibold text-danger`} onClick={() => { setOpen(false); setConfirmDelete(true); }}>Delete</button>
            </>
          )}
        </div>
      )}

      <Modal open={editing} onClose={() => setEditing(false)} title="Edit caption">
        <div className="space-y-3 p-4">
          <Textarea rows={5} value={caption} maxLength={LIMITS.CAPTION_MAX} onChange={(e) => setCaption(e.target.value)} placeholder="Write a caption…" autoFocus />
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">{caption.length}/{LIMITS.CAPTION_MAX}</span>
            <Button onClick={save} loading={upd.isLoading}>Save</Button>
          </div>
        </div>
      </Modal>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete post?">
        <div className="space-y-4 p-4 text-center">
          <p className="text-sm text-muted">This removes the post, its likes, comments and shares. It cannot be undone.</p>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button variant="danger" className="flex-1" onClick={remove} loading={del.isLoading}>Delete</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
