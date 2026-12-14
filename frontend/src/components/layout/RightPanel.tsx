"use client";
import Link from "next/link";
import { useAppSelector } from "@/app/store/hooks";
import { useGetFollowingInfiniteQuery } from "@/app/store/services/followApi";
import Avatar from "@/components/ui/Avatar";
import { useLogout } from "./Sidebar";

// wide screens only: me + people I follow
export default function RightPanel() {
  const me = useAppSelector((s) => s.user.user)!;
  const logout = useLogout();
  const { data } = useGetFollowingInfiniteQuery(me.username);
  const following = data?.pages[0]?.users.slice(0, 6) ?? [];
  const total = data?.pages[0]?.count ?? 0;

  return (
    <aside className="sticky top-0 hidden h-dvh w-80 shrink-0 space-y-6 py-8 pr-6 pl-2 xl:block">
      <div className="flex items-center gap-3">
        <Link href={`/u/${me.username}`}>
          <Avatar user={me} size={44} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/u/${me.username}`} className="block truncate text-sm font-semibold">
            {me.username}
          </Link>
          <p className="truncate text-sm text-muted">{me.name ?? me.email}</p>
        </div>
        <button onClick={logout} className="text-xs font-semibold text-accent hover:text-accent-hover">
          Log out
        </button>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-muted">Following</h3>
          {total > 0 && <span className="text-xs text-muted">{total}</span>}
        </div>
        {following.length === 0 ? (
          <p className="text-sm text-muted">
            You don&apos;t follow anyone yet.{" "}
            <Link href="/search" className="font-semibold text-accent">
              Find people
            </Link>
          </p>
        ) : (
          <ul className="space-y-3">
            {following.map((u) => (
              <li key={u.id}>
                <Link href={`/u/${u.username}`} className="flex items-center gap-3">
                  <Avatar user={u} size={32} />
                  <span className="truncate text-sm font-medium">{u.username}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="px-1 text-xs text-muted">© Mivlo</p>
    </aside>
  );
}
