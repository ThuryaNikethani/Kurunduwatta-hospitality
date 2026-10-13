"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ReviewAction, ReviewStatus } from "@/lib/review-store";

// Approve / Reject / Move back buttons and the public reply for one review.
export default function ReviewModeration({ id, status, reply }: { id: number; status: ReviewStatus; reply: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<ReviewAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState(reply);
  const [savedReply, setSavedReply] = useState(false);

  async function run(action: ReviewAction) {
    setBusy(action);
    setError(null);
    setSavedReply(false);
    const res = await fetch("/api/admin/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, reply: draft }),
    });
    if (res.ok) {
      if (action === "reply") setSavedReply(true);
      router.refresh();
    } else setError((await res.json()).error ?? "Couldn't update the review.");
    setBusy(null);
  }

  const button = "border px-3 py-2 text-[11px] uppercase tracking-[0.15em] transition-colors disabled:opacity-40";

  return (
    <div>
      <label className="block">
        <span className="eyebrow">Public reply (optional)</span>
        <textarea
          rows={2}
          value={draft}
          maxLength={2000}
          onChange={(e) => {
            setDraft(e.target.value);
            setSavedReply(false);
          }}
          placeholder="Thank you for staying with us…"
          className="mt-2 w-full border border-forest/15 bg-cream p-2 text-sm placeholder:text-muted/60"
        />
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {status !== "approved" && (
          <button type="button" disabled={busy !== null} onClick={() => run("approve")} className={`${button} border-leaf-deep bg-leaf/20 hover:bg-leaf`}>
            {busy === "approve" ? "…" : "Approve & publish"}
          </button>
        )}
        {status === "approved" && (
          <button type="button" disabled={busy !== null} onClick={() => run("reply")} className={`${button} border-forest/30 hover:border-forest`}>
            {busy === "reply" ? "…" : "Save reply"}
          </button>
        )}
        {status !== "rejected" && (
          <button type="button" disabled={busy !== null} onClick={() => run("reject")} className={`${button} border-amber-deep/40 text-amber-deep hover:bg-amber/10`}>
            {busy === "reject" ? "…" : status === "approved" ? "Unpublish" : "Reject"}
          </button>
        )}
        {status === "rejected" && (
          <button type="button" disabled={busy !== null} onClick={() => run("pending")} className={`${button} border-forest/30 hover:border-forest`}>
            {busy === "pending" ? "…" : "Move back to waiting"}
          </button>
        )}
        {savedReply && <span className="text-xs text-leaf-deep">Reply saved</span>}
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-amber-deep">{error}</p>}
    </div>
  );
}
