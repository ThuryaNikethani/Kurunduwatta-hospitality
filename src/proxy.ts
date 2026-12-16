import { NextResponse, type NextRequest } from "next/server";
import { isSiteLanguage, SITE_LANGUAGE_COOKIE, validSiteLanguage } from "@/lib/i18n/site";

// Serves each public page in the language the visitor picked (kept in a cookie), while the
// address in the browser stays the same: /about is answered by app/[lang]/about as /si/about.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isSiteLanguage(pathname.split("/")[1])) return NextResponse.next(); // already has a language, e.g. the preview image
  const url = request.nextUrl.clone();
  url.pathname = `/${validSiteLanguage(request.cookies.get(SITE_LANGUAGE_COOKIE)?.value)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Not the admin dashboard, the server's own addresses or files (anything with a dot, e.g. photos)
  matcher: ["/((?!admin|api|_next|_vercel|.*\\..*).*)"],
};
