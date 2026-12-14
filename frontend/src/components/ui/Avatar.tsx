import Image from "next/image";
import { cn } from "@/lib/utils";

type Props = {
  user: { username: string; avatarUrl: string | null };
  size?: number;
  ring?: boolean; // story-gradient ring
  className?: string;
};

export default function Avatar({ user, size = 36, ring = false, className }: Props) {
  const inner = user.avatarUrl ? (
    <Image
      src={user.avatarUrl}
      alt={user.username}
      width={size}
      height={size}
      className="size-full rounded-full object-cover"
    />
  ) : (
    // no avatar yet: first letter on the gradient
    <span
      className="flex size-full items-center justify-center rounded-full bg-story font-semibold text-white uppercase"
      style={{ fontSize: size * 0.42 }}
    >
      {user.username[0]}
    </span>
  );

  if (!ring) {
    return (
      <span className={cn("block shrink-0 overflow-hidden rounded-full", className)} style={{ width: size, height: size }}>
        {inner}
      </span>
    );
  }
  return (
    <span
      className={cn("block shrink-0 rounded-full bg-story p-[2px]", className)}
      style={{ width: size + 6, height: size + 6 }}
    >
      <span className="block size-full rounded-full bg-bg p-[2px]">{inner}</span>
    </span>
  );
}
