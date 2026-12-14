"use client";
import { useId } from "react";
import { cn } from "@/lib/utils";

// The MIVLO mark: story-gradient tile, rounded "M", flash dot (= the dot of the "i")
export function LogoMark({ className }: { className?: string }) {
  // unique id: two logos on one page (sidebar + mobile bar) must not share a gradient id,
  // or the visible one points at the gradient inside the hidden one
  const gid = `mivlo-g-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 64 64" className={cn("size-8 shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="64" x2="64" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--g1)" />
          <stop offset="0.55" stopColor="var(--g2)" />
          <stop offset="1" stopColor="var(--g3)" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${gid})`} />
      <path
        d="M19 46V25l13 13 13-13v21"
        fill="none"
        stroke="#fff"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="48.5" cy="15.5" r="3.4" fill="#fff" />
    </svg>
  );
}

export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className={markClassName} />
      <span className="text-xl font-bold tracking-tight">Mivlo</span>
    </span>
  );
}
