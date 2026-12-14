import type { Metadata } from "next";
import PostView from "./PostView";

// Client-rendered page behind login: opt out of instant-navigation validation
export const instant = false;

export const metadata: Metadata = { title: "Post" };

// the client view reads postId with useParams (inside the layout's Suspense)
export default function PostPage() {
  return <PostView />;
}
