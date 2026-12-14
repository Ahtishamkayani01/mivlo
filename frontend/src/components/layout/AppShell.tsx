"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { RequireAuth } from "@/components/auth/Guards";
import ShareModal from "@/components/post/ShareModal";
import UploadToasts from "@/components/post/UploadToasts";
import Sidebar from "./Sidebar";
import RightPanel from "./RightPanel";
import { MobileBottomNav, MobileTopBar } from "./MobileNav";

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  return (
    <RequireAuth>
      <div className="flex min-h-dvh">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileTopBar />
          <main className="flex flex-1 justify-center pb-16 md:pb-0">{children}</main>
        </div>
        {isHome && <RightPanel />}
        <MobileBottomNav />
        <ShareModal />
        <UploadToasts />
      </div>
    </RequireAuth>
  );
}
