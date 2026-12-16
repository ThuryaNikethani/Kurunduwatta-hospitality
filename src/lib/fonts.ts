import { Cormorant_Garamond, Inter } from "next/font/google";

// The two typefaces, shared by the public website's layout and the admin dashboard's
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-cormorant",
});

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const fontClasses = `${cormorant.variable} ${inter.variable}`;

export const metadataBase = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
