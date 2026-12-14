import { LogoMark } from "./Logo";

export default function FullScreenLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <LogoMark className="size-14 animate-pulse" />
    </div>
  );
}
