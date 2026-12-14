"use client";
import { useEffect } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { hideToast, type Toast } from "@/app/store/slices/uiSlice";

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    const t = setTimeout(() => dispatch(hideToast(toast.id)), 3200);
    return () => clearTimeout(t);
  }, [dispatch, toast.id]);
  const Icon = toast.kind === "success" ? CheckCircle2 : XCircle;
  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm shadow-lg"
    >
      <Icon className={toast.kind === "success" ? "size-4 text-accent" : "size-4 text-danger"} />
      {toast.text}
    </div>
  );
}

export default function Toasts() {
  const toasts = useAppSelector((s) => s.ui.toasts);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <ToastItem toast={t} />
        </div>
      ))}
    </div>
  );
}
