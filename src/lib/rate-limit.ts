// Simple per-address request limits for public endpoints (server only).
// Counts live in this server's memory, so they slow abuse down rather than stop it
// completely; a Vercel Firewall rate limit is the stronger guard.
import { NextResponse } from "next/server";

const buckets = new Map<string, { count: number; since: number }>();

export function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

// Returns a 429 response when this address has used up its requests, otherwise null.
export function rateLimit(request: Request, name: string, limit: number, windowSeconds: number) {
  const key = `${name}:${clientIp(request)}`;
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now - bucket.since > windowSeconds * 1000) {
    if (buckets.size > 10_000) buckets.clear(); // don't let the list grow without end
    buckets.set(key, { count: 1, since: now });
    return null;
  }
  bucket.count += 1;
  if (bucket.count <= limit) return null;
  return NextResponse.json(
    { error: "Too many requests. Please wait a few minutes and try again." },
    { status: 429, headers: { "Retry-After": String(windowSeconds) } },
  );
}
