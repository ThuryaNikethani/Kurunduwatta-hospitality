"use client";

import { useEffect, useState } from "react";
import { useAdminT } from "@/components/admin/AdminLanguage";

// A WhatsApp link can only carry text, so the QR code goes as a picture instead: shared through
// the device's share menu (choose WhatsApp), copied to paste into WhatsApp Web, or downloaded.
// The card and message go to the guest, so they stay in English; the buttons follow the staff language.

const W = 600;
const H = 800;

type Card = { heading: string; guest: string; sub: string; lines: [string, string] };

// The QR code on a small card: hotel name, what it is for, the guest, and what to do
async function qrCard(qrSvg: string, card: Card): Promise<Blob> {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#1d5c32";
  ctx.font = "bold 30px Arial, sans-serif";
  ctx.fillText("KURUNDUWATTA VILLA", W / 2, 62);
  ctx.fillStyle = "#13281b";
  ctx.font = "26px Arial, sans-serif";
  ctx.fillText(card.heading, W / 2, 104);
  ctx.drawImage(img, 80, 130, 440, 440);
  ctx.font = "bold 24px Arial, sans-serif";
  ctx.fillText(card.guest.slice(0, 40), W / 2, 618);
  ctx.font = "22px Arial, sans-serif";
  ctx.fillStyle = "#444444";
  ctx.fillText(card.sub.slice(0, 44), W / 2, 652);
  ctx.fillText(card.lines[0], W / 2, 712);
  ctx.fillText(card.lines[1], W / 2, 742);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"));
}

// Defaults: the guest's QR code for ordering to their room. The check-in form passes its own wording.
export default function QrShare({
  qrSvg,
  url,
  guest,
  stay,
  heading = "Order to your room",
  lines = ["Scan with your phone camera to order", "food, drinks, activities and more."],
  message = `Welcome to Kurunduwatta Villa! Scan this QR code, or open ${url}, to order food, drinks and activities to your room.`,
  filePrefix = "kurunduwatta-order-qr",
}: {
  qrSvg: string;
  url: string;
  guest: string;
  stay: string;
  heading?: string;
  lines?: [string, string];
  message?: string;
  filePrefix?: string;
}) {
  const { t } = useAdminT();
  const card: Card = { heading, guest, sub: stay, lines };
  const [canShare, setCanShare] = useState(false);
  const [canCopy, setCanCopy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const fileName = `${filePrefix}-${guest.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "guest"}.png`;

  // What this browser can do (checked after the page loads)
  useEffect(() => {
    const probe = new File([new Blob()], "qr.png", { type: "image/png" });
    setCanShare(typeof navigator.canShare === "function" && navigator.canShare({ files: [probe] }));
    setCanCopy(typeof ClipboardItem !== "undefined" && Boolean(navigator.clipboard?.write));
  }, []);

  async function share() {
    setStatus(null);
    try {
      const file = new File([await qrCard(qrSvg, card)], fileName, { type: "image/png" });
      await navigator.share({ files: [file], text: message });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return; // closed the share menu
      setStatus(t("Couldn't open the share menu. Use Copy or Download instead."));
    }
  }

  async function copy() {
    setStatus(null);
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": qrCard(qrSvg, card) })]);
      setStatus(`✓ ${t("QR picture copied. In WhatsApp, open the guest's chat and paste it (Ctrl+V).")}`);
    } catch {
      setStatus(t("Couldn't copy the picture here. Use Download instead."));
    }
  }

  async function download() {
    setStatus(null);
    const href = URL.createObjectURL(await qrCard(qrSvg, card));
    const a = document.createElement("a");
    a.href = href;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    setStatus(`✓ ${t("QR picture saved. Attach it in WhatsApp (📎 → Photos & videos).")}`);
  }

  const link = "text-leaf-deep underline";
  return (
    <>
      {canShare && (
        <button type="button" onClick={share} className={link}>
          {t("Share QR picture (WhatsApp…)")}
        </button>
      )}
      {canCopy && (
        <button type="button" onClick={copy} className={link}>
          {t("Copy QR picture")}
        </button>
      )}
      <button type="button" onClick={download} className={link}>
        {t("Download QR picture")}
      </button>
      {status && (
        <span role="status" className="basis-full text-xs text-muted">
          {status}
        </span>
      )}
    </>
  );
}
