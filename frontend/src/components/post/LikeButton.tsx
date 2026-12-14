"use client";
import { useState } from "react";
import { Heart } from "lucide-react";
import { useLikePostMutation, useUnlikePostMutation } from "@/app/store/services/likeApi";
import { cn } from "@/lib/utils";

export function useToggleLike(postId: string, likedByMe: boolean) {
  const [like] = useLikePostMutation();
  const [unlike] = useUnlikePostMutation();
  return () => (likedByMe ? unlike(postId) : like(postId));
}

export default function LikeButton({ postId, likedByMe }: { postId: string; likedByMe: boolean }) {
  const toggle = useToggleLike(postId, likedByMe);
  const [pop, setPop] = useState(0);
  return (
    <button
      onClick={() => {
        if (!likedByMe) setPop((n) => n + 1);
        toggle();
      }}
      aria-label={likedByMe ? "Unlike" : "Like"}
      aria-pressed={likedByMe}
      className="rounded-full p-1.5 transition-transform hover:scale-110"
    >
      <Heart
        key={pop}
        className={cn("size-6", likedByMe && "animate-heart fill-accent text-accent")}
      />
    </button>
  );
}
