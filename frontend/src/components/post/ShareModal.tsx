"use client";
import { useState } from "react";
import { Check, Search } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { closeShare, showToast } from "@/app/store/slices/uiSlice";
import { useSearchUsersInfiniteQuery } from "@/app/store/services/userApi";
import { useSharePostMutation } from "@/app/store/services/shareApi";
import { errorMessage } from "@/app/store/services/api";
import type { SearchUser } from "@/app/store/types";
import Modal from "@/components/ui/Modal";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { Input } from "@/components/ui/Input";
import { useDebounce } from "@/lib/useDebounce";
import { cn, LIMITS } from "@/lib/utils";

// "Send to" sheet: pick a user, add a note, send (POST /posts/:postId/share)
function ShareForm({ postId, onDone }: { postId: string; onDone: () => void }) {
  const dispatch = useAppDispatch();
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<SearchUser | null>(null);
  const [message, setMessage] = useState("");
  const term = useDebounce(q.trim().replace(/^@/, ""));
  const search = useSearchUsersInfiniteQuery(term, { skip: term === "" });
  const users = (search.data?.pages.flatMap((p) => p.users) ?? []).filter((u) => !u.isMe);
  const [share, s] = useSharePostMutation();

  const send = async () => {
    if (!picked) return;
    try {
      await share({ postId, username: picked.username, message: message.trim() || undefined }).unwrap();
      dispatch(showToast(`Sent to ${picked.username}`));
      onDone();
    } catch (e) {
      dispatch(showToast(errorMessage(e), "error"));
    }
  };

  return (
    <div className="flex flex-col">
      <div className="relative border-b border-line p-3">
        <Search className="pointer-events-none absolute top-1/2 left-6 size-4 -translate-y-1/2 text-muted" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people…" className="pl-9" autoFocus />
      </div>
      <div className="min-h-48 py-1">
        {term === "" ? (
          <p className="p-6 text-center text-sm text-muted">Type a username or name.</p>
        ) : search.isFetching && users.length === 0 ? (
          <Spinner />
        ) : users.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">No users found.</p>
        ) : (
          users.map((u) => {
            const active = picked?.id === u.id;
            return (
              <button key={u.id} onClick={() => setPicked(active ? null : u)} className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-surface">
                <Avatar user={u} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{u.username}</span>
                  {u.name && <span className="block truncate text-sm text-muted">{u.name}</span>}
                </span>
                <span className={cn("flex size-6 items-center justify-center rounded-full border-2", active ? "border-accent bg-accent text-white" : "border-line")}>
                  {active && <Check className="size-3.5" strokeWidth={3} />}
                </span>
              </button>
            );
          })
        )}
      </div>
      <div className="space-y-2 border-t border-line p-3">
        {picked && (
          <Input value={message} maxLength={LIMITS.SHARE_MESSAGE_MAX} onChange={(e) => setMessage(e.target.value)} placeholder={`Write a message to ${picked.username}… (optional)`} />
        )}
        <Button className="w-full" disabled={!picked} loading={s.isLoading} onClick={send}>
          Send
        </Button>
      </div>
    </div>
  );
}

export default function ShareModal() {
  const dispatch = useAppDispatch();
  const postId = useAppSelector((s) => s.ui.sharePostId);
  const close = () => dispatch(closeShare());
  return (
    <Modal open={postId !== null} onClose={close} title="Send to">
      {postId && <ShareForm key={postId} postId={postId} onDone={close} />}
    </Modal>
  );
}
