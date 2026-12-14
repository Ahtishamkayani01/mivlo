import { GuestOnly } from "@/components/auth/Guards";
import { Logo } from "@/components/ui/Logo";

// Client-rendered page behind login: opt out of instant-navigation validation
export const instant = false;

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <GuestOnly>
      <div className="flex min-h-dvh">
        {/* brand panel (desktop) */}
        <div className="relative hidden flex-1 items-center justify-center overflow-hidden bg-story lg:flex">
          <div className="max-w-sm px-10 text-white">
            <div className="mb-6 flex size-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
              <svg viewBox="0 0 64 64" className="size-10" aria-hidden="true">
                <path d="M19 46V25l13 13 13-13v21" fill="none" stroke="#fff" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="48.5" cy="15.5" r="3.4" fill="#fff" />
              </svg>
            </div>
            <h2 className="text-4xl leading-tight font-bold">Share the moments that matter.</h2>
            <p className="mt-4 text-white/80">Post photos, follow friends, and send posts to the people you care about.</p>
          </div>
        </div>
        {/* form */}
        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="w-full max-w-sm">
            <Logo className="mb-8" markClassName="size-10" />
            {children}
          </div>
        </div>
      </div>
    </GuestOnly>
  );
}
