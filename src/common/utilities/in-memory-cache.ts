/**
 * A generic in-memory cache with TTL support.
 *
 * Note: This cache is per-instance and stored in memory.
 * For distributed caching (across multiple pods/instances),
 * consider using a shared cache like Redis.
 */
class InMemCache {
  /**
   * Underlying storage for cache items.
   * Each entry stores the cached value along with its expiration timestamp.
   */
  private cache = new Map<string, { value: any; expiresAt: number }>();

  /**
   * Default time-to-live for cache entries in seconds.
   */
  private defaultTTL: number;

  /**
   * A timer that periodically cleans up expired cache entries.
   */
  static cleanupInterval: NodeJS.Timeout[] = [];

  /**
   * Creates an instance of Cache.
   *
   * @param defaultTTL - The default TTL (in seconds) for each cache entry if not specified otherwise.
   * @param cleanupIntervalMs - Interval (in milliseconds) to run the cleanup job.
   */
  constructor(defaultTTL: number = 60, cleanupIntervalMs: number = 60000) {
    this.defaultTTL = defaultTTL;
    InMemCache.cleanupInterval.push(
      setInterval(() => {
        this.cleanup();
      }, cleanupIntervalMs)
    );
  }

  /**
   * Inserts or updates a cache entry.
   *
   * @param key - The key under which the value is stored.
   * @param value - The value to cache.
   * @param ttl - Optional TTL (in seconds) for this entry. If not provided, the defaultTTL is used.
   */
  set(key: string, value: any, ttl?: number): void {
    const expiresAt = Date.now() + (ttl ?? this.defaultTTL) * 1000;
    this.cache.set(key, { value, expiresAt });
  }

  /**
   * Retrieves a cached value.
   *
   * @param key - The key of the cached entry.
   * @returns The cached value, or null if not found or expired.
   */
  get(key: string): any | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return entry.value;
  }

  /**
   * Checks if a key exists in the cache and is not expired.
   *
   * @param key - The key to check.
   * @returns True if the key exists and is valid; false otherwise.
   */
  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }
    return true;
  }

  /**
   * Deletes an entry from the cache.
   *
   * @param key - The key to remove.
   */
  delete(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Clears all entries from the cache.
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Optionally stops the automatic cleanup interval.
   * Call this if you no longer need the cache or before shutting down the service.
   */
  static stopCleanup(): void {
    if (InMemCache.cleanupInterval.length) {
      InMemCache.cleanupInterval.forEach((interval) => clearInterval(interval));
      InMemCache.cleanupInterval = [];
    }
  }

  /**
   * Retrieves the cached value for a key, or if it doesn't exist (or is expired),
   * it calls the provided fetch function to get a new value, caches it, and returns it.
   *
   * @param key - The key to lookup.
   * @param fetchFunction - An async function that retrieves the value.
   * @param ttl - Optional TTL (in seconds) for this entry.
   * @returns The cached or freshly fetched value.
   */
  async getOrSet<T>(key: string, fetchFunction: () => Promise<T>, ttl?: number): Promise<T> {
    const cached = this.get(key);
    if (cached !== null) {
      return cached as T; // Ensure the correct return type
    }
    const value = await fetchFunction();
    this.set(key, value, ttl);
    return value;
  }

  /**
   * Internal method to clean up expired entries.
   */
  private cleanup(): void {
    const now = Date.now();
    for (const [key, { expiresAt }] of this.cache.entries()) {
      if (now > expiresAt) {
        this.cache.delete(key);
      }
    }
  }
}
export default InMemCache;
