"use client";
import { useFollowUserMutation, useUnfollowUserMutation } from "@/app/store/services/followApi";
import { errorMessage } from "@/app/store/services/api";
import { useAppDispatch } from "@/app/store/hooks";
import { showToast } from "@/app/store/slices/uiSlice";
import Button from "@/components/ui/Button";

export default function FollowButton({
  username,
  isFollowing,
  size = "sm",
  className,
}: {
  username: string;
  isFollowing: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  const dispatch = useAppDispatch();
  const [follow, f] = useFollowUserMutation();
  const [unfollow, u] = useUnfollowUserMutation();

  const onClick = async () => {
    try {
      if (isFollowing) await unfollow(username).unwrap();
      else await follow(username).unwrap();
    } catch (e) {
      dispatch(showToast(errorMessage(e), "error"));
    }
  };

  return (
    <Button
      size={size}
      variant={isFollowing ? "secondary" : "primary"}
      onClick={onClick}
      disabled={f.isLoading || u.isLoading}
      className={className}
    >
      {isFollowing ? "Following" : "Follow"}
    </Button>
  );
}
