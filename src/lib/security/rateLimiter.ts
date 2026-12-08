import type { NextRequest } from "next/server";

interface Bucket {
  timestamps: number[];
}

const WINDOW_MS = 60_000;
const MAX_REQUESTS = Math.max(
  5,
  Number(process.env.RATE_LIMIT_MAX_PER_MIN ?? 30)
);

class SlidingWindowRateLimiter {
  private buckets = new Map<string, Bucket>();

  check(key: string, limit = MAX_REQUESTS): {
    allowed: boolean;
    remaining: number;
    retryAfterSeconds: number;
  } {
    const now = Date.now();
    const cutoff = now - WINDOW_MS;
    const bucket = this.buckets.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

    if (bucket.timestamps.length >= limit) {
      const oldest = bucket.timestamps[0] ?? now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + WINDOW_MS - now) / 1000)
      );
      this.buckets.set(key, bucket);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    bucket.timestamps.push(now);
    this.buckets.set(key, bucket);

    // Occasional cleanup to prevent unbounded memory growth
    if (this.buckets.size > 2000) {
      for (const [k, b] of this.buckets.entries()) {
        if (b.timestamps.every((t) => t <= cutoff)) {
          this.buckets.delete(k);
        }
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, limit - bucket.timestamps.length),
      retryAfterSeconds: 0,
    };
  }
}

const globalForRateLimiter = globalThis as unknown as {
  __axiomRateLimiter?: SlidingWindowRateLimiter;
};

export const rateLimiter =
  globalForRateLimiter.__axiomRateLimiter ?? new SlidingWindowRateLimiter();

if (process.env.NODE_ENV !== "production") {
  globalForRateLimiter.__axiomRateLimiter = rateLimiter;
}

export function getClientIp(req: NextRequest): string {
  const cfIp = req.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  return "127.0.0.1";
}
