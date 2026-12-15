"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QrShare from "@/components/pos/QrShare";
import { useAdminT } from "@/components/admin/AdminLanguage";

type Props = {
  url: string | null; // the guest's link while it can be used
  qrSvg: string | null; // QR code of the link (made on the server)
  submittedAt: string | null;
  guestPhone: string;
  guestName: string;
  hours: number;
};

const when = (iso: string, locale: string) => new Date(iso).toLocaleTimeString(locale, { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit" });

// Staff: the QR code a walk-in guest scans to fill their part of the check-in form on their
// own phone. While waiting, the page checks every few seconds and shows the answers when they arrive.
export default function GuestLinkPanel({ url, qrSvg, submittedAt, guestPhone, guestName, hours }: Props) {
  const router = useRouter();
  const { t, locale } = useAdminT();
  const [copied, setCopied] = useState(false);
  const waiting = Boolean(url);

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [waiting, router]);

  if (!url && submittedAt) {
    return (
      <p className="mb-6 border-l-2 border-leaf-deep bg-leaf/15 px-4 py-3 text-sm print:hidden">
        ✓ {t("The guest filled in their part at {time}. Check it, tick the information you gave, sign as staff and save.", { time: when(submittedAt, locale) })}
      </p>
    );
  }
  if (!url || !qrSvg) return null;

  const phone = guestPhone.replace(/[^\d]/g, "");
  return (
    <div className="mb-6 flex flex-col gap-6 border border-forest/10 bg-cream p-6 sm:flex-row sm:items-center print:hidden">
      <div className="mx-auto w-48 shrink-0 bg-white p-2 sm:mx-0" role="img" aria-label={t("QR code for the guest's check-in form")} dangerouslySetInnerHTML={{ __html: qrSvg }} />
      <div className="min-w-0 text-sm">
        <p className="font-display text-2xl">{t("Waiting for the guest…")}</p>
        <p className="mt-2 text-muted">
          {t(
            "Ask the guest to scan this QR code with their phone camera, fill in their details and sign. Their answers appear here automatically. The link works for {hours} hours, once.",
            { hours },
          )}
        </p>
        <input readOnly value={url} onFocus={(e) => e.target.select()} aria-label={t("Guest's link")} className="mt-3 w-full border border-forest/15 bg-white px-2 py-1 text-xs" />
        <div className="mt-3 flex flex-wrap gap-3 text-xs">
          <button
            type="button"
            onClick={async () => setCopied(await navigator.clipboard?.writeText(url).then(() => true, () => false))}
            className="text-leaf-deep underline"
          >
            {copied ? t("Copied") : t("Copy link")}
          </button>
          {phone && (
            <a
              href={`https://wa.me/${phone}?text=${encodeURIComponent(`Welcome to Kurunduwatta Villa! Please fill in your check-in form here: ${url}`)}`}
              target="_blank"
              rel="noreferrer"
              className="text-leaf-deep underline"
            >
              {t("Send link on WhatsApp")}
            </a>
          )}
          <QrShare
            qrSvg={qrSvg}
            url={url}
            guest={guestName || "Guest"}
            stay={`Link works for ${hours} hours, once`}
            heading="Guest check-in form"
            lines={["Scan with your phone camera to fill in", "your check-in form and sign it."]}
            message={`Welcome to Kurunduwatta Villa! Scan this QR code, or open ${url}, to fill in your check-in form.`}
            filePrefix="kurunduwatta-check-in-qr"
          />
        </div>
      </div>
    </div>
  );
}
