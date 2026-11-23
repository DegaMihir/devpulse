import type { NextFunction, Request, Response } from 'express';

/**
 * Lightweight in-memory per-IP rate limiter. Guards the LLM-backed endpoints
 * from accidental abuse. Swappable for Redis-backed limiting in production.
 */
const hits = new Map<string, number[]>();

export function rateLimiter({ windowMs = 60_000, max = 120 } = {}) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip ?? 'unknown';
    const now = Date.now();
    const windowStart = now - windowMs;
    const recent = (hits.get(key) ?? []).filter((t) => t > windowStart);

    if (recent.length >= max) {
      res.status(429).json({
        error: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down and try again shortly.' },
      });
      return;
    }

    recent.push(now);
    hits.set(key, recent);
    next();
  };
}
