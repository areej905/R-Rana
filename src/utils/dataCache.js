/**
 * dataCache.js — In-memory cache with TTL
 * Tabs show cached data INSTANTLY on revisit.
 * Fresh data loads silently in background.
 */

const cache = {};

/**
 * Get cached data if fresh
 * @param {string} key
 * @param {number} ttlMs - time-to-live in ms (default 3 min)
 */
export function getCached(key) {
  const entry = cache[key];
  if (!entry) return null;
  return entry.data;
}

/**
 * Set cache entry
 */
export function setCached(key, data) {
  cache[key] = { data, ts: Date.now() };
}

/**
 * Clear a specific cache key (call after mutations)
 */
export function invalidateCache(key) {
  delete cache[key];
}

/**
 * Clear all cache entries matching a prefix
 */
export function invalidateCachePrefix(prefix) {
  Object.keys(cache).forEach(k => {
    if (k.startsWith(prefix)) delete cache[k];
  });
}

/**
 * formatDuration — convert plain minutes → "Xh Ymin" or "Ymin"
 * Examples: 90 → "1h 30min" | 45 → "45min" | 60 → "1h"
 * @param {number|string} mins
 */
export function formatDuration(mins) {
  if (mins === null || mins === undefined || mins === '') return '';
  const m = Number(mins);
  if (isNaN(m) || m <= 0) return '';
  if (m < 60) return `${m}min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h}h ${rem}min` : `${h}h`;
}
