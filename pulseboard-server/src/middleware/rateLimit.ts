import type { NextFunction, Request, Response } from 'express';

interface Bucket {
  count: number;
  reset: number;
}

/**
 * In-memory fixed-window limiter. One instance is enough for this app; if the
 * service is ever scaled horizontally, move the bucket to Redis.
 */
export function rateLimit(max = 30, windowMs = 60_000) {
  const buckets = new Map<string, Bucket>();

  // keep the map from growing without bound
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (bucket.reset <= now) buckets.delete(key);
    }
  }, windowMs);
  sweep.unref?.();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip ?? 'unknown';
    const now = Date.now();
    const bucket = buckets.get(key);

    if (!bucket || bucket.reset <= now) {
      buckets.set(key, { count: 1, reset: now + windowMs });
      return next();
    }

    bucket.count += 1;

    if (bucket.count > max) {
      res.setHeader('Retry-After', Math.ceil((bucket.reset - now) / 1000));
      return res.status(429).json({
        error: 'rate-limited',
        message: `Too many requests. Try again in ${Math.ceil((bucket.reset - now) / 1000)}s.`,
      });
    }

    return next();
  };
}
