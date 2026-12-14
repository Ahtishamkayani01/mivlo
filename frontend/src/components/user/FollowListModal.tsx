"use client";
import { useGetFollowersInfiniteQuery, useGetFollowingInfiniteQuery } from "@/app/store/services/followApi";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";
import LoadMore from "@/components/ui/LoadMore";
import { timeAgo } from "@/lib/utils";
import UserRow from "./UserRow";

type Kind = "followers" | "following";

function List({ username, kind, onClose }: { username: string; kind: Kind; onClose: () => void }) {
  const followers = useGetFollowersInfiniteQuery(username, { skip: kind !== "followers" });
  const following = useGetFollowingInfiniteQuery(username, { skip: kind !== "following" });
  const q = kind === "followers" ? followers : following;
  const users = q.data?.pages.flatMap((p) => p.users) ?? [];

  if (q.isLoading) return <Spinner />;
  if (users.length === 0)
    return <p className="p-8 text-center text-sm text-muted">{kind === "followers" ? "No followers yet." : "Not following anyone yet."}</p>;
  return (
    <div className="py-2">
      {users.map((u) => (
        <UserRow key={u.id} user={u} subtitle={`followed · ${timeAgo(u.followedAt)}`} onNavigate={onClose} />
      ))}
      <LoadMore hasMore={!!q.hasNextPage} loading={q.isFetchingNextPage} onLoad={() => q.fetchNextPage()} />
    </div>
  );
}

export default function FollowListModal({
  username,
  kind,
  onClose,
}: {
  username: string;
  kind: Kind | null;
  onClose: () => void;
}) {
  return (
    <Modal open={kind !== null} onClose={onClose} title={kind === "following" ? "Following" : "Followers"}>
      {kind && <List username={username} kind={kind} onClose={onClose} />}
    </Modal>
  );
}
