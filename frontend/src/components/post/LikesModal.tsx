"use client";
import { useGetPostLikesInfiniteQuery } from "@/app/store/services/likeApi";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";
import LoadMore from "@/components/ui/LoadMore";
import UserRow from "@/components/user/UserRow";
import { timeAgo } from "@/lib/utils";

function List({ postId, onClose }: { postId: string; onClose: () => void }) {
  const q = useGetPostLikesInfiniteQuery(postId);
  const users = q.data?.pages.flatMap((p) => p.users) ?? [];
  if (q.isLoading) return <Spinner />;
  if (users.length === 0) return <p className="p-8 text-center text-sm text-muted">No likes yet.</p>;
  return (
    <div className="py-2">
      {users.map((u) => (
        <UserRow key={u.id} user={u} subtitle={`liked · ${timeAgo(u.likedAt)}`} onNavigate={onClose} />
      ))}
      <LoadMore hasMore={!!q.hasNextPage} loading={q.isFetchingNextPage} onLoad={() => q.fetchNextPage()} />
    </div>
  );
}

export default function LikesModal({ postId, onClose }: { postId: string | null; onClose: () => void }) {
  return (
    <Modal open={postId !== null} onClose={onClose} title="Likes">
      {postId && <List postId={postId} onClose={onClose} />}
    </Modal>
  );
}
