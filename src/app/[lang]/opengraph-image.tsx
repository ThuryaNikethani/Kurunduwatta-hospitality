import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

// Preview image shown when the website is shared on Facebook, WhatsApp, etc.
export const alt = `${site.name}, a tea garden hotel in Pitigala, Sri Lanka`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const logo = await readFile(path.join(process.cwd(), "src/app/icon.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #22432d 0%, #13281b 100%)",
          color: "#f7f6ee",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={112} height={112} alt="" style={{ borderRadius: 16 }} />
          <div style={{ display: "flex", fontSize: 26, letterSpacing: 6, textTransform: "uppercase", color: "#b5d343" }}>
            Tea Garden Hotel · Pitigala
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 76, lineHeight: 1.1, fontWeight: 600 }}>{site.name}</div>
          <div style={{ display: "flex", marginTop: 20, fontSize: 32, color: "rgba(247,246,238,0.75)" }}>
            Villa rooms and garden cottages in a living tea estate, with a free Tea Factory visit
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 26 }}>
          <div style={{ display: "flex", color: "#ffa91a" }}>Rated 4.7 on Google</div>
          <div style={{ display: "flex", color: "rgba(247,246,238,0.7)" }}>kurunduwattavilla.com</div>
        </div>
      </div>
    ),
    size,
  );
}
