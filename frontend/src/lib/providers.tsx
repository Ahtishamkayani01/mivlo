"use client";
import { Provider } from "react-redux";
import { use, useState, type ReactNode } from "react";
import { browser } from "react-dom";
import { makeStore, type AppStore } from "@/app/store";
import AuthInitializer from "@/components/auth/AuthInitializer";
import ThemeSync from "@/components/ui/ThemeSync";
import Toasts from "@/components/ui/Toasts";

export default function Providers({ children }: { children: ReactNode }) {
  // MIVLO is client-rendered: the login token and theme live in localStorage,
  // so the server can't know what to draw. On the server this suspends to the
  // <Suspense> in app/layout.tsx (its fallback = the static shell); in the
  // browser it does nothing. This also keeps configureStore's Math.random()
  // out of prerendering, and avoids hydration mismatches.
  use(browser("Auth token and theme are stored in localStorage."));

  // one store per browser tab: created once (lazy useState), kept across re-renders
  const [store] = useState<AppStore>(makeStore);

  return (
    <Provider store={store}>
      <AuthInitializer />
      <ThemeSync />
      {children}
      <Toasts />
    </Provider>
  );
}
