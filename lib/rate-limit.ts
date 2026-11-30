// CATATAN: in-memory Map. Di Vercel serverless, memori TIDAK dibagi antar instance,
// jadi ini hanya pelindung dasar. Untuk produksi ketat, ganti dengan Upstash Redis
// (@upstash/ratelimit) dengan antarmuka yang sama.
import type { NextRequest } from 'next/server';

const hits = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of Array.from(hits)) if (v.reset < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  h.count += 1;
  return h.count <= limit;
}

export function getIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}
