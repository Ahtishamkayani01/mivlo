import AppShell from "@/components/layout/AppShell";

// Client-rendered page behind login: opt out of instant-navigation validation
export const instant = false;

// Every page in (main) needs login (AppShell → RequireAuth).
// The <Suspense> in the root layout already covers these pages
// (useParams / usePathname need one with Cache Components). Don't add
// another one here: a nested boundary hydrates AFTER the auth check has
// changed the Redux state, which causes a hydration mismatch.
export default function MainLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
