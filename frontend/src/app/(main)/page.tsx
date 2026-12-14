import FeedView from "./FeedView";

// Client-rendered page behind login: opt out of instant-navigation validation
export const instant = false;

export default function HomePage() {
  return <FeedView />;
}
