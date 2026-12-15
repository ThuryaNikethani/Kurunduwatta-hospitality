"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ReviewAction, ReviewStatus } from "@/lib/review-store";
import { useAdminT } from "@/components/admin/AdminLanguage";

// Approve / Reject / Move back buttons and the public reply for one review.
export default function ReviewModeration({ id, status, reply }: { id: number; status: ReviewStatus; reply: string }) {
  const router = useRouter();
  const { t, messageT } = useAdminT();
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
    } else {
      const message = (await res.json()).error;
      setError(message ? messageT(message) : t("Couldn't update the review."));
    }
    setBusy(null);
  }

  const button = "border px-3 py-2 text-[11px] uppercase tracking-[0.15em] transition-colors disabled:opacity-40";

  return (
    <div>
      <label className="block">
        <span className="eyebrow">{t("Public reply (optional, in English)")}</span>
        <textarea
          rows={2}
          value={draft}
          maxLength={2000}
          onChange={(e) => {
            setDraft(e.target.value);
            setSavedReply(false);
          }}
          placeholder="Thank you for staying with us…" // check-translations: ignore (the reply is public, in English)
          className="mt-2 w-full border border-forest/15 bg-cream p-2 text-sm placeholder:text-muted/60"
        />
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {status !== "approved" && (
          <button type="button" disabled={busy !== null} onClick={() => run("approve")} className={`${button} border-leaf-deep bg-leaf/20 hover:bg-leaf`}>
            {busy === "approve" ? "…" : t("Approve & publish")}
          </button>
        )}
        {status === "approved" && (
          <button type="button" disabled={busy !== null} onClick={() => run("reply")} className={`${button} border-forest/30 hover:border-forest`}>
            {busy === "reply" ? "…" : t("Save reply")}
          </button>
        )}
        {status !== "rejected" && (
          <button type="button" disabled={busy !== null} onClick={() => run("reject")} className={`${button} border-amber-deep/40 text-amber-deep hover:bg-amber/10`}>
            {busy === "reject" ? "…" : status === "approved" ? t("Unpublish") : t("Reject")}
          </button>
        )}
        {status === "rejected" && (
          <button type="button" disabled={busy !== null} onClick={() => run("pending")} className={`${button} border-forest/30 hover:border-forest`}>
            {busy === "pending" ? "…" : t("Move back to waiting")}
          </button>
        )}
        {savedReply && <span className="text-xs text-leaf-deep">{t("Reply saved")}</span>}
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-amber-deep">{error}</p>}
    </div>
  );
}
