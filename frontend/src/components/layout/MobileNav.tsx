"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings } from "lucide-react";
import { useAppSelector } from "@/app/store/hooks";
import { Logo } from "@/components/ui/Logo";
import Avatar from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import ThemeToggle from "./ThemeToggle";
import { NAV, isActive } from "./nav";

// phones: logo bar on top
export function MobileTopBar() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/90 px-4 backdrop-blur md:hidden">
      <Link href="/">
        <Logo markClassName="size-7" />
      </Link>
      <div className="flex items-center">
        <ThemeToggle />
        <Link href="/settings" aria-label="Settings" className="rounded-lg p-2 hover:bg-surface">
          <Settings className="size-6" />
        </Link>
      </div>
    </header>
  );
}

// phones: tab bar at the bottom
export function MobileBottomNav() {
  const pathname = usePathname();
  const me = useAppSelector((s) => s.user.user)!;
  const profileHref = `/u/${me.username}`;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link key={href} href={href} aria-label={label} className={cn("p-2", active ? "text-accent" : "text-fg")}>
            <Icon className="size-6" strokeWidth={active ? 2.5 : 2} />
          </Link>
        );
      })}
      <Link href={profileHref} aria-label="Profile" className="p-2">
        <Avatar user={me} size={26} className={cn(isActive(pathname, profileHref) && "ring-2 ring-accent")} />
      </Link>
    </nav>
  );
}
