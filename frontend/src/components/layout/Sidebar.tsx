"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Settings } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { clearUserData } from "@/app/store/slices/userSlice";
import { api } from "@/app/store/services/api";
import { Logo, LogoMark } from "@/components/ui/Logo";
import Avatar from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import ThemeToggle from "./ThemeToggle";
import { NAV, isActive } from "./nav";

export function useLogout() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  return () => {
    dispatch(clearUserData());
    dispatch(api.util.resetApiState()); // forget the old user's cached data
    router.replace("/login");
  };
}

// desktop / tablet left menu (hidden on phones)
export default function Sidebar() {
  const pathname = usePathname();
  const me = useAppSelector((s) => s.user.user)!;
  const logout = useLogout();
  const profileHref = `/u/${me.username}`;

  const linkClass = (active: boolean) =>
    cn(
      "flex items-center gap-4 rounded-lg p-3 transition-colors hover:bg-surface",
      active && "bg-accent-soft font-semibold text-accent",
    );

  return (
    <aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col border-r border-line px-3 py-6 md:flex xl:w-60">
      <Link href="/" className="mb-8 px-2">
        <Logo className="hidden xl:inline-flex" />
        <LogoMark className="xl:hidden" />
      </Link>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link key={href} href={href} className={linkClass(active)} title={label}>
              <Icon className="size-6 shrink-0" strokeWidth={active ? 2.5 : 2} />
              <span className="hidden text-[15px] xl:inline">{label}</span>
            </Link>
          );
        })}
        <Link href={profileHref} className={linkClass(isActive(pathname, profileHref))} title="Profile">
          <Avatar user={me} size={24} />
          <span className="hidden text-[15px] xl:inline">Profile</span>
        </Link>
      </nav>

      <div className="flex flex-col gap-1">
        <ThemeToggle withLabel className="p-3 [&>span]:hidden xl:[&>span]:inline" />
        <Link href="/settings" className={linkClass(isActive(pathname, "/settings"))} title="Settings">
          <Settings className="size-6 shrink-0" />
          <span className="hidden text-[15px] xl:inline">Settings</span>
        </Link>
        <button onClick={logout} className={linkClass(false)} title="Log out">
          <LogOut className="size-6 shrink-0" />
          <span className="hidden text-[15px] xl:inline">Log out</span>
        </button>
      </div>
    </aside>
  );
}
