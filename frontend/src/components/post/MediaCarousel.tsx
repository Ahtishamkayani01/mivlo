"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";
import type { PostMedia } from "@/app/store/types";
import { cn } from "@/lib/utils";

type Props = {
  media: PostMedia[] | undefined;
  fallbackUrl: string; // the post's cover (imageUrl), used if media is missing
  alt: string;
  fit?: "cover" | "contain";
  sizes: string;
  priority?: boolean;
  className?: string; // size/aspect of the box, e.g. "aspect-square"
};

// Swipeable slides (CSS scroll-snap): images + videos, arrows on desktop, dots + "2/5" counter.
export default function MediaCarousel({ media, fallbackUrl, alt, fit = "cover", sizes, priority, className }: Props) {
  const slides: PostMedia[] =
    media && media.length > 0
      ? media
      : [{ id: "cover", type: "IMAGE", url: fallbackUrl, thumbnailUrl: null, position: 0 }];
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const many = slides.length > 1;

  const goTo = (i: number) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  // which slide is in view (rounded, so it flips half-way through a swipe)
  const onScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div
        ref={trackRef}
        onScroll={many ? onScroll : undefined}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((m, i) => (
          <div key={m.id} className="relative h-full w-full shrink-0 snap-center snap-always">
            {m.type === "VIDEO" ? (
              <VideoSlide media={m} fit={fit} />
            ) : (
              <Image
                src={m.url}
                alt={many ? `${alt} (${i + 1} of ${slides.length})` : alt}
                fill
                sizes={sizes}
                className={fit === "cover" ? "object-cover" : "object-contain"}
                priority={priority && i === 0}
                draggable={false}
              />
            )}
          </div>
        ))}
      </div>

      {many && (
        <>
          <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">
            {index + 1}/{slides.length}
          </span>
          {index > 0 && (
            <button
              onClick={() => goTo(index - 1)}
              onDoubleClick={(e) => e.stopPropagation()}
              aria-label="Previous slide"
              className="absolute top-1/2 left-2 hidden -translate-y-1/2 rounded-full bg-white/85 p-1 text-black shadow hover:bg-white sm:block"
            >
              <ChevronLeft className="size-5" />
            </button>
          )}
          {index < slides.length - 1 && (
            <button
              onClick={() => goTo(index + 1)}
              onDoubleClick={(e) => e.stopPropagation()}
              aria-label="Next slide"
              className="absolute top-1/2 right-2 hidden -translate-y-1/2 rounded-full bg-white/85 p-1 text-black shadow hover:bg-white sm:block"
            >
              <ChevronRight className="size-5" />
            </button>
          )}
          <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1">
            {slides.map((m, i) => (
              <span key={m.id} className={cn("size-1.5 rounded-full transition-colors", i === index ? "bg-white" : "bg-white/45")} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// Plays (muted) while at least 60% visible, pauses when scrolled/swiped away. Tap the speaker to unmute.
function VideoSlide({ media, fit }: { media: PostMedia; fit: "cover" | "contain" }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {}); // autoplay can be refused; the poster stays
        else video.pause();
      },
      { threshold: 0.6 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <video
        ref={ref}
        src={media.url}
        poster={media.thumbnailUrl ?? undefined}
        muted={muted}
        loop
        playsInline
        preload="metadata"
        className={cn("size-full bg-black", fit === "cover" ? "object-cover" : "object-contain")}
      />
      <button
        onClick={() => setMuted((m) => !m)}
        onDoubleClick={(e) => e.stopPropagation()}
        aria-label={muted ? "Unmute" : "Mute"}
        className="absolute right-3 bottom-3 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
      >
        {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
      </button>
    </>
  );
}
