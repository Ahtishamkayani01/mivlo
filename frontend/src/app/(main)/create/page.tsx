import type { Metadata } from "next";
import CreateView from "./CreateView";

// Client-rendered page behind login: opt out of instant-navigation validation
export const instant = false;

export const metadata: Metadata = { title: "New post" };

export default function CreatePage() {
  return <CreateView />;
}
