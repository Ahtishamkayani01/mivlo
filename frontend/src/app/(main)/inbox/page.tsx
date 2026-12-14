import type { Metadata } from "next";
import InboxView from "./InboxView";

// Client-rendered page behind login: opt out of instant-navigation validation
export const instant = false;

export const metadata: Metadata = { title: "Messages" };

export default function InboxPage() {
  return <InboxView />;
}
