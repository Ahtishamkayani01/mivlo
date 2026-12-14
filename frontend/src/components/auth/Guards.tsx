"use client";
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/app/store/hooks";
import FullScreenLoader from "@/components/ui/FullScreenLoader";

// pages that need login: send guests to /login
export function RequireAuth({ children }: { children: ReactNode }) {
  const status = useAppSelector((s) => s.user.status);
  const router = useRouter();
  useEffect(() => {
    if (status === "guest") router.replace("/login");
  }, [status, router]);
  if (status !== "authenticated") return <FullScreenLoader />;
  return <>{children}</>;
}

// login / signup: logged-in users go to the feed
export function GuestOnly({ children }: { children: ReactNode }) {
  const status = useAppSelector((s) => s.user.status);
  const router = useRouter();
  useEffect(() => {
    if (status === "authenticated") router.replace("/");
  }, [status, router]);
  if (status !== "guest") return <FullScreenLoader />;
  return <>{children}</>;
}
