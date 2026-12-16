"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { site } from "@/lib/site";
import { trackEvent } from "@/lib/analytics";
import { useSiteT } from "@/components/i18n/SiteLanguage";

const message = "Hello Kurunduwatta Villa & Cottages, I'd like to ask about a stay.";

// Floating "Chat on WhatsApp" button shown on every page.
export default function WhatsAppButton() {
  const pathname = usePathname();
  const { t } = useSiteT();
  const [visible, setVisible] = useState(false);

  // Desktop: fade in shortly after load. Phones: appear once the visitor scrolls
  // past the top of the page, so it never covers the hero's main buttons.
  useEffect(() => {
    let ready = false;
    const update = () => setVisible(ready && (window.innerWidth >= 768 || window.scrollY > window.innerHeight * 0.6));
    const timer = setTimeout(() => {
      ready = true;
      update();
    }, 1500);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  if (pathname.startsWith("/admin")) return null; // not on staff pages

  return (
    <a
      href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(t(message))}`}
      target="_blank"
      rel="noreferrer"
      onClick={() => trackEvent("whatsapp_click")}
      aria-label={t("Chat with us on WhatsApp")}
      className={`group fixed bottom-5 end-5 z-40 flex items-center gap-3 rounded-full bg-[#25d366] p-3.5 text-white shadow-lg shadow-black/25 transition-all duration-500 hover:bg-[#1ebe5b] md:bottom-8 md:end-8 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <svg viewBox="0 0 32 32" className="h-7 w-7 fill-current" aria-hidden>
        <path d="M16.04 3C9.42 3 4.04 8.38 4.04 15c0 2.12.55 4.18 1.6 6L4 28l7.2-1.6A11.9 11.9 0 0 0 16.04 27C22.66 27 28 21.62 28 15S22.66 3 16.04 3zm0 21.8c-1.8 0-3.56-.48-5.1-1.4l-.37-.22-4.27.95.92-4.16-.24-.39A9.76 9.76 0 0 1 6.24 15c0-5.4 4.4-9.8 9.8-9.8 5.4 0 9.76 4.4 9.76 9.8 0 5.4-4.36 9.8-9.76 9.8zm5.37-7.33c-.29-.15-1.74-.86-2.01-.96-.27-.1-.47-.15-.66.15-.2.29-.76.96-.93 1.15-.17.2-.34.22-.63.07-.29-.15-1.24-.46-2.36-1.46-.87-.78-1.46-1.74-1.63-2.03-.17-.29-.02-.45.13-.6.13-.13.29-.34.44-.51.15-.17.2-.29.29-.49.1-.2.05-.37-.02-.51-.07-.15-.66-1.6-.9-2.18-.24-.57-.48-.49-.66-.5h-.56c-.2 0-.51.07-.78.37-.27.29-1.02 1-1.02 2.44 0 1.44 1.05 2.83 1.2 3.03.15.2 2.06 3.15 5 4.42.7.3 1.24.48 1.67.62.7.22 1.34.19 1.84.12.56-.08 1.74-.71 1.98-1.4.24-.69.24-1.28.17-1.4-.07-.12-.27-.2-.56-.34z" />
      </svg>
      <span className="hidden max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium transition-all duration-500 group-hover:max-w-40 md:inline">
        {t("Chat with us")}
      </span>
    </a>
  );
}
