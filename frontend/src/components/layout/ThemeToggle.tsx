"use client";
import { Moon, Sun } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { setTheme } from "@/app/store/slices/uiSlice";
import { cn } from "@/lib/utils";

export default function ThemeToggle({ withLabel = false, className }: { withLabel?: boolean; className?: string }) {
  const theme = useAppSelector((s) => s.ui.theme);
  const dispatch = useAppDispatch();
  const next = theme === "dark" ? "light" : "dark";
  const Icon = theme === "dark" ? Sun : Moon;
  return (
    <button
      onClick={() => dispatch(setTheme(next))}
      aria-label={`Switch to ${next} mode`}
      className={cn("flex items-center gap-3 rounded-lg p-2 hover:bg-surface", className)}
    >
      <Icon className="size-6" />
      {withLabel && <span className="text-[15px]">{theme === "dark" ? "Light mode" : "Dark mode"}</span>}
    </button>
  );
}
