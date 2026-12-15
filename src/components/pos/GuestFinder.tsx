"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import { useAdminT } from "@/components/admin/AdminLanguage";

const button = "border px-4 py-2.5 text-xs uppercase tracking-[0.15em] transition-colors disabled:opacity-40";

// A guest's ordering QR code holds a link like https://.../order/<32-character code>
const tokenIn = (text: string) => text.match(/\/order\/([A-Za-z0-9_-]{32})(?:[/?#]|$)/)?.[1] ?? (/^[A-Za-z0-9_-]{32}$/.test(text) ? text : null);
const referenceIn = (text: string) => (/^KV-[0-9A-F]{6}$/i.test(text) ? text.toUpperCase() : null);

// Reception: find a guest by typing (name, reference, phone, email, room), with a USB / Bluetooth
// QR scanner (it types the code into the box), or with this device's camera.
export default function GuestFinder({ initial }: { initial: string }) {
  const router = useRouter();
  const { t, messageT } = useAdminT();
  const [q, setQ] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // Ready for a handheld scanner straight away
  useEffect(() => input.current?.focus(), []);

  async function openGuest(token: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/pos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "find-token", token }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ? messageT(data.error) : t("Couldn't find this guest."));
      router.push(`/admin/pos/${data.reference}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Couldn't find this guest."));
      setBusy(false);
    }
  }

  function go(text: string) {
    const value = text.trim();
    const token = tokenIn(value);
    if (token) return openGuest(token);
    const reference = referenceIn(value);
    if (reference) return router.push(`/admin/pos/${reference}`);
    router.push(value ? `/admin/pos/guests?q=${encodeURIComponent(value)}` : "/admin/pos/guests");
  }

  // Camera: read frames until a QR code is found
  useEffect(() => {
    if (!camera) return;
    let stream: MediaStream | null = null;
    let frame = 0;
    let stopped = false;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    function scan() {
      if (stopped) return;
      const v = video.current;
      if (v && ctx && v.readyState >= 2 && v.videoWidth) {
        canvas.width = v.videoWidth;
        canvas.height = v.videoHeight;
        ctx.drawImage(v, 0, 0);
        const code = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, { inversionAttempts: "dontInvert" });
        if (code?.data) {
          const token = tokenIn(code.data.trim());
          if (token) {
            setCamera(false);
            openGuest(token);
            return;
          }
          setError(t("That QR code isn't a guest's ordering code."));
        }
      }
      frame = requestAnimationFrame(scan);
    }

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((s) => {
        stream = s;
        if (stopped) return s.getTracks().forEach((track) => track.stop());
        if (video.current) {
          video.current.srcObject = s;
          void video.current.play();
        }
        frame = requestAnimationFrame(scan);
      })
      .catch(() => {
        setError(t("The camera couldn't be opened. Allow camera access in the browser, or use a QR scanner or type the guest's name."));
        setCamera(false);
      });
    if (!navigator.mediaDevices) {
      setError(t("This browser can't use the camera here. Use a QR scanner or type the guest's name."));
      setCamera(false);
    }
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
    };
    // openGuest only changes the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);

  return (
    <div className="mb-8 border border-forest/10 bg-cream p-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(q);
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <label className="min-w-[240px] flex-1 text-xs uppercase tracking-[0.15em] text-muted">
          {t("Find a guest - name, booking reference, phone, email or room, or scan their QR code")}
          <input
            ref={input}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("e.g. Perera, KV-3C734C, 0771234567, Cottage 02")}
            className="mt-1 block w-full border border-forest/20 bg-white px-3 py-2.5 text-sm normal-case tracking-normal"
          />
        </label>
        <button type="submit" disabled={busy} className={`${button} border-forest bg-forest text-cream hover:bg-moss`}>
          {busy ? t("Opening…") : t("Find")}
        </button>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setCamera((c) => !c);
          }}
          className={`${button} border-amber bg-amber text-forest hover:bg-amber-light`}
        >
          {camera ? t("Close camera") : `📷 ${t("Scan QR with camera")}`}
        </button>
      </form>
      {camera && (
        <div className="mt-4">
          <video ref={video} playsInline muted className="mx-auto max-h-72 w-full max-w-sm bg-black" aria-label={t("Camera")} />
          <p className="mt-2 text-center text-xs text-muted">{t("Hold the guest's QR code in front of the camera.")}</p>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-amber-deep">{error}</p>}
    </div>
  );
}
