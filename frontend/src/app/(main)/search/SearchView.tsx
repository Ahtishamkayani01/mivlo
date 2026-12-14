"use client";
import { useState } from "react";
import { Search, X } from "lucide-react";
import { useSearchUsersInfiniteQuery } from "@/app/store/services/userApi";
import { errorMessage } from "@/app/store/services/api";
import { Input } from "@/components/ui/Input";
import UserRow from "@/components/user/UserRow";
import FollowButton from "@/components/user/FollowButton";
import Spinner from "@/components/ui/Spinner";
import LoadMore from "@/components/ui/LoadMore";
import { useDebounce } from "@/lib/useDebounce";

export default function SearchView() {
  const [q, setQ] = useState("");
  const term = useDebounce(q.trim().replace(/^@/, ""));
  const search = useSearchUsersInfiniteQuery(term, { skip: term === "" });
  const users = search.data?.pages.flatMap((p) => p.users) ?? [];

  return (
    <div className="w-full max-w-[600px] py-4 sm:py-6">
      <h1 className="mb-4 hidden px-4 text-2xl font-bold sm:block">Search</h1>
      <div className="relative px-4">
        <Search className="pointer-events-none absolute top-1/2 left-7 size-4 -translate-y-1/2 text-muted" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by username or name" className="pr-9 pl-9" autoFocus maxLength={50} />
        {q && (
          <button onClick={() => setQ("")} aria-label="Clear" className="absolute top-1/2 right-7 -translate-y-1/2 text-muted hover:text-fg">
            <X className="size-4" />
          </button>
        )}
      </div>

      <div className="mt-2">
        {term === "" ? (
          <p className="px-4 py-12 text-center text-sm text-muted">Find friends by their username or name.</p>
        ) : search.isError ? (
          <p className="px-4 py-12 text-center text-sm text-danger">{errorMessage(search.error)}</p>
        ) : search.isFetching && users.length === 0 ? (
          <Spinner />
        ) : users.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-muted">No users match “{term}”.</p>
        ) : (
          <>
            {users.map((u) => (
              <UserRow
                key={u.id}
                user={u}
                subtitle={u.name ?? undefined}
                action={u.isMe ? <span className="text-xs text-muted">You</span> : <FollowButton username={u.username} isFollowing={u.isFollowing} />}
              />
            ))}
            <LoadMore hasMore={!!search.hasNextPage} loading={search.isFetchingNextPage} onLoad={() => search.fetchNextPage()} />
          </>
        )}
      </div>
    </div>
  );
}
