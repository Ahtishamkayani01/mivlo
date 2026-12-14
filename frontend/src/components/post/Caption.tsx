"use client";
import { useState } from "react";
import Link from "next/link";

// "username caption…", folded after ~2 lines with a "more" button
export default function Caption({ username, text, full = false }: { username: string; text: string; full?: boolean }) {
  const [open, setOpen] = useState(full);
  const long = text.length > 140;
  return (
    <p className="break-words whitespace-pre-line">
      <Link href={`/u/${username}`} className="mr-1.5 font-semibold">{username}</Link>
      {open || !long ? text : `${text.slice(0, 140).trimEnd()}… `}
      {!open && long && (
        <button onClick={() => setOpen(true)} className="text-muted">more</button>
      )}
    </p>
  );
}
