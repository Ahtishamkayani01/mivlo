import type { Metadata } from "next";
import SearchView from "./SearchView";

// Client-rendered page behind login: opt out of instant-navigation validation
export const instant = false;

export const metadata: Metadata = { title: "Search" };

export default function SearchPage() {
  return <SearchView />;
}
