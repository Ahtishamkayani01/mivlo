"use client";
import { useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, Film, Loader2, RotateCcw, X, XCircle } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import type { UploadJob } from "@/app/store/slices/uploadSlice";
import { dismissPostUpload, retryPostUpload } from "@/app/store/services/postUpload";

// Bottom-right cards that follow every background post upload across pages.
export default function UploadToasts() {
  const jobs = useAppSelector((s) => s.upload.jobs);
  const busy = jobs.some((j) => j.status === "uploading" || j.status === "processing");

  // a reload/close would kill the upload: ask the browser to confirm first
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  if (jobs.length === 0) return null;
  return (
    <div className="fixed inset-x-3 bottom-20 z-[60] flex flex-col gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:w-80">
      {jobs.map((j) => (
        <UploadCard key={j.id} job={j} />
      ))}
    </div>
  );
}

function UploadCard({ job }: { job: UploadJob }) {
  const dispatch = useAppDispatch();
  const dismiss = () => dispatch(dismissPostUpload(job.id));

  // a finished upload hides itself after a few seconds
  useEffect(() => {
    if (job.status !== "done") return;
    const t = setTimeout(() => dispatch(dismissPostUpload(job.id)), 6000);
    return () => clearTimeout(t);
  }, [dispatch, job.id, job.status]);

  const what = job.count > 1 ? `${job.count} items` : job.hasVideo ? "video" : "photo";
  const title =
    job.status === "uploading" ? `Uploading ${what}… ${job.progress}%`
    : job.status === "processing" ? (job.hasVideo ? "Processing video…" : "Finishing up…")
    : job.status === "done" ? "Your post is shared"
    : "Upload failed";

  return (
    <div role="status" aria-live="polite" className="overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
      <div className="flex items-center gap-3 p-3">
        <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-line/60">
          {job.previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview
            <img src={job.previewUrl} alt="" className="size-full object-cover" />
          ) : (
            <Film className="m-auto mt-3 size-5 text-muted" />
          )}
        </div>

        <div className="min-w-0 flex-1 text-sm">
          <p className="flex items-center gap-1.5 font-semibold">
            {job.status === "done" && <CheckCircle2 className="size-4 shrink-0 text-accent" />}
            {job.status === "error" && <XCircle className="size-4 shrink-0 text-danger" />}
            {job.status === "processing" && <Loader2 className="size-4 shrink-0 animate-spin text-muted" />}
            <span className="truncate">{title}</span>
          </p>
          {job.status === "uploading" || job.status === "processing" ? (
            <p className="text-xs text-muted">You can keep browsing</p>
          ) : job.status === "done" && job.shortCode ? (
            <Link href={`/p/${job.shortCode}`} onClick={dismiss} className="text-xs font-semibold text-accent hover:underline">
              View post
            </Link>
          ) : (
            <p className="line-clamp-2 text-xs text-danger">{job.error}</p>
          )}
        </div>

        {job.status === "error" && (
          <button onClick={() => dispatch(retryPostUpload(job.id))} aria-label="Retry upload" className="rounded-full p-1.5 text-muted hover:bg-line/60 hover:text-fg">
            <RotateCcw className="size-4" />
          </button>
        )}
        {(job.status === "done" || job.status === "error") && (
          <button onClick={dismiss} aria-label="Close" className="rounded-full p-1.5 text-muted hover:bg-line/60 hover:text-fg">
            <X className="size-4" />
          </button>
        )}
      </div>

      {/* progress bar: real % while sending, a moving stripe while the server works */}
      {(job.status === "uploading" || job.status === "processing") && (
        <div className="h-1 bg-line/60">
          {job.status === "uploading" ? (
            <div className="h-full bg-accent transition-[width] duration-200" style={{ width: `${job.progress}%` }} />
          ) : (
            <div className="h-full w-1/3 animate-[upload-slide_1.2s_ease-in-out_infinite] bg-accent" />
          )}
        </div>
      )}
    </div>
  );
}
