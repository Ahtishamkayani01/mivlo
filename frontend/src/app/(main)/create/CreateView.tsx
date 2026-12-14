"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, ImagePlus, Play, Plus, X } from "lucide-react";
import { startPostUpload } from "@/app/store/services/postUpload";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import Button from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import Avatar from "@/components/ui/Avatar";
import { cn, LIMITS } from "@/lib/utils";

// same rules as backend/src/middleware/upload.middleware.ts
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
const MB = 1024 * 1024;

type Item = { key: string; file: File; url: string; isVideo: boolean };

export default function CreateView() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const me = useAppSelector((s) => s.user.user)!;
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState(0);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  // free every preview URL when leaving the page
  const itemsRef = useRef(items);
  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => () => itemsRef.current.forEach((it) => URL.revokeObjectURL(it.url)), []);

  // check each file like the backend does, then add the good ones (max MEDIA_MAX_FILES in total)
  const add = (list: FileList | null) => {
    setError(null);
    if (!list || list.length === 0) return;
    const room = LIMITS.MEDIA_MAX_FILES - items.length;
    const next: Item[] = [];
    let problem: string | null = null;

    for (const file of Array.from(list)) {
      const isVideo = VIDEO_TYPES.includes(file.type);
      if (!isVideo && !IMAGE_TYPES.includes(file.type)) {
        problem = `${file.name}: only JPG, PNG, WEBP images or MP4, MOV, WEBM videos`;
        continue;
      }
      const maxMb = isVideo ? LIMITS.VIDEO_MAX_MB : LIMITS.IMAGE_MAX_MB;
      if (file.size > maxMb * MB) {
        problem = `${file.name}: ${isVideo ? "videos" : "images"} can be at most ${maxMb} MB`;
        continue;
      }
      if (next.length >= room) {
        problem = `A post can have at most ${LIMITS.MEDIA_MAX_FILES} photos/videos`;
        break;
      }
      next.push({ key: crypto.randomUUID(), file, url: URL.createObjectURL(file), isVideo });
    }

    if (problem) setError(problem);
    if (next.length > 0) {
      setSelected(items.length); // show the first newly added file
      setItems((prev) => [...prev, ...next]);
    }
  };

  const remove = (i: number) => {
    URL.revokeObjectURL(items[i].url);
    setItems((prev) => prev.filter((_, j) => j !== i));
    setSelected((s) => Math.max(0, s > i || s === items.length - 1 ? s - 1 : s));
    setError(null);
  };

  // swap with the neighbour: the order here = the slide order of the post
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
    setSelected(j);
  };

  // hand the files to the background uploader and go back to the feed right away;
  // the progress card (UploadToasts) follows the upload and says when the post is live
  const submit = () => {
    if (items.length === 0) return;
    dispatch(startPostUpload(items.map((it) => it.file), caption.trim()));
    router.push("/");
  };

  const current = items[selected];
  const full = items.length >= LIMITS.MEDIA_MAX_FILES;
  const openPicker = () => inputRef.current?.click();
  const dropProps = {
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setDragging(true); },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files); },
  };

  return (
    <div className="w-full max-w-4xl p-4 sm:py-6">
      <h1 className="mb-4 text-2xl font-bold">New post</h1>
      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-3">
          {current ? (
            <div className={cn("relative aspect-square overflow-hidden rounded-2xl border border-line bg-black", dragging && "ring-2 ring-accent")} {...dropProps}>
              {current.isVideo ? (
                <video key={current.key} src={current.url} controls muted playsInline className="size-full object-contain" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- local blob preview
                <img src={current.url} alt={`Slide ${selected + 1}`} className="size-full object-contain" />
              )}
              {items.length > 1 && (
                <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">
                  {selected + 1}/{items.length}
                </span>
              )}
              <button onClick={() => remove(selected)} aria-label="Remove this file" className="absolute top-3 right-3 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80">
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={openPicker}
              {...dropProps}
              className={cn(
                "flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line bg-surface text-muted transition-colors hover:border-accent hover:text-accent",
                dragging && "border-accent text-accent",
              )}
            >
              <ImagePlus className="size-12" strokeWidth={1.5} />
              <span className="font-semibold">Drag photos or videos here, or click to choose</span>
              <span className="px-6 text-center text-xs">
                Up to {LIMITS.MEDIA_MAX_FILES} files · JPG, PNG, WEBP max {LIMITS.IMAGE_MAX_MB} MB · MP4, MOV, WEBM max {LIMITS.VIDEO_MAX_MB} MB
              </span>
            </button>
          )}

          {/* thumbnail strip: pick, reorder, add more */}
          {items.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {items.map((it, i) => (
                <div key={it.key} className="shrink-0">
                  <button
                    onClick={() => setSelected(i)}
                    aria-label={`Show file ${i + 1}`}
                    className={cn("relative block size-16 overflow-hidden rounded-lg border-2 bg-black", i === selected ? "border-accent" : "border-transparent opacity-80 hover:opacity-100")}
                  >
                    {it.isVideo ? (
                      <>
                        <video src={it.url} muted preload="metadata" className="size-full object-cover" />
                        <Play className="absolute top-1 right-1 size-3.5 fill-white text-white" />
                      </>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element -- local blob preview
                      <img src={it.url} alt="" className="size-full object-cover" />
                    )}
                  </button>
                  {items.length > 1 && i === selected && (
                    <div className="mt-1 flex justify-between">
                      <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier" className="rounded p-0.5 text-muted hover:text-fg disabled:opacity-30">
                        <ChevronLeft className="size-4" />
                      </button>
                      <button onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move later" className="rounded p-0.5 text-muted hover:text-fg disabled:opacity-30">
                        <ChevronRight className="size-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {!full && (
                <button onClick={openPicker} aria-label="Add more photos or videos" className="flex size-16 shrink-0 items-center justify-center rounded-lg border-2 border-dashed border-line text-muted hover:border-accent hover:text-accent">
                  <Plus className="size-5" />
                </button>
              )}
            </div>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={[...IMAGE_TYPES, ...VIDEO_TYPES].join(",")}
          hidden
          onChange={(e) => { add(e.target.files); e.target.value = ""; }}
        />

        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Avatar user={me} size={32} />
            <span className="text-sm font-semibold">{me.username}</span>
          </div>
          <div>
            <Textarea rows={8} value={caption} maxLength={LIMITS.CAPTION_MAX} onChange={(e) => setCaption(e.target.value)} placeholder="Write a caption…" />
            <p className="mt-1 text-right text-xs text-muted">{caption.length}/{LIMITS.CAPTION_MAX}</p>
          </div>
          {error && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
          <Button className="w-full" disabled={items.length === 0} onClick={submit}>
            {items.length > 1 ? `Share ${items.length} items` : "Share"}
          </Button>
          <p className="text-center text-xs text-muted">It uploads in the background, so you can keep browsing.</p>
        </div>
      </div>
    </div>
  );
}
