import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import Providers from "@/lib/providers";
import FullScreenLoader from "@/components/ui/FullScreenLoader";
import { themeScript } from "@/components/ui/ThemeSync";
import "./globals.css";

// Client-rendered page behind login: opt out of instant-navigation validation
export const instant = false;

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Mivlo", template: "%s · Mivlo" },
  description: "Share moments with the people you follow.",
  applicationName: "Mivlo",
  appleWebApp: { title: "Mivlo", capable: true, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0b12" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the theme script adds class="dark" before React loads
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full font-sans">
        {/* The Redux store is created in the browser (configureStore uses
            Math.random, and the login token lives in localStorage), so the
            prerendered shell is this loader and the app streams in after. */}
        <Suspense fallback={<FullScreenLoader />}>
          <Providers>{children}</Providers>
        </Suspense>
      </body>
    </html>
  );
}
