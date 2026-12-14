"use client";
import { useEffect } from "react";
import { useAppDispatch } from "@/app/store/hooks";
import { setTheme } from "@/app/store/slices/uiSlice";

// the inline script in layout.tsx already set the <html> class (no flash);
// this copies that choice into Redux so the toggle shows the right state
export default function ThemeSync() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    dispatch(setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light"));
  }, [dispatch]);
  return null;
}

// runs before React, in <head>: saved theme, else the OS setting
export const themeScript = `(function(){try{var t=localStorage.getItem("mivlo_theme");if(!t){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}if(t==="dark")document.documentElement.classList.add("dark")}catch(e){}})()`;
