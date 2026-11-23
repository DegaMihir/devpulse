import { config } from '../config';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Minimal in-memory TTL cache with lazy expiry pruning and an LRU-style
 * eviction when the entry cap is reached. Used for both raw GitHub responses
 * and fully-built repository analyses. Swappable for Redis in production.
 */
export class CacheService {
  private store = new Map<string, CacheEntry<unknown>>();

  constructor(
    private readonly ttlMs: number,
    private readonly maxEntries: number,
  ) {}

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh recency so frequently used keys survive longer.
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs?: number): void {
    if (this.store.size >= this.maxEntries) {
      this.evict();
    }
    const expiresAt = Date.now() + (ttlMs ?? this.ttlMs);
    this.store.set(key, { value, expiresAt });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }

  private evict(): void {
    const now = Date.now();
    for (const [key, entry] of this.store) {
      if (entry.expiresAt < now) {
        this.store.delete(key);
      }
    }
    if (this.store.size >= this.maxEntries) {
      // Fall back to dropping the least-recently-used (first inserted) key.
      const oldest = this.store.keys().next();
      if (!oldest.done) this.store.delete(oldest.value);
    }
  }
}

/** Raw GitHub response cache (protects against rate limits). */
export const githubCache = new CacheService(config.cache.githubTtlMs, config.cache.maxEntries);

/** Fully-built analysis cache (makes repeated lookups instant). */
export const analysisCache = new CacheService(config.cache.analysisTtlMs, config.cache.maxEntries);
