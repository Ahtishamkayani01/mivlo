import Link from "next/link";
import type { ReactNode } from "react";
import Avatar from "@/components/ui/Avatar";

// one person in a list (search, likes, followers...)
export default function UserRow({
  user,
  subtitle,
  action,
  onNavigate,
}: {
  user: { username: string; avatarUrl: string | null };
  subtitle?: ReactNode;
  action?: ReactNode;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <Link href={`/u/${user.username}`} onClick={onNavigate} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar user={user} size={44} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{user.username}</span>
          {subtitle && <span className="block truncate text-sm text-muted">{subtitle}</span>}
        </span>
      </Link>
      {action}
    </div>
  );
}
