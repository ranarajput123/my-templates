import { default as Cache } from './in-memory-cache';

describe('InMemoryCache', () => {
  let cache: Cache;
  const TTL = 1; // Use a short TTL for expiration tests

  beforeEach(() => {
    cache = new Cache(TTL); // Fresh cache instance before each test
  });

  afterEach(() => {
    Cache.stopCleanup();
  });

  test('should store and retrieve a value', () => {
    cache.set('key1', 42);
    expect(cache.get('key1')).toBe(42);
  });

  test('should return undefined for non-existent keys', () => {
    expect(cache.get('missing-key')).toBeNull();
  });

  test('should delete a key', () => {
    cache.set('key1', 100);
    cache.delete('key1');
    expect(cache.get('key1')).toBeNull();
  });

  test('should clear all entries', () => {
    cache.set('key1', 1);
    cache.set('key2', 2);
    cache.clear();
    expect(cache.get('key1')).toBeNull();
    expect(cache.get('key2')).toBeNull();
  });

  test('should respect TTL and remove expired items', async () => {
    cache.set('key1', 99);
    expect(cache.get('key1')).toBe(99);

    // Wait for TTL to expire
    await new Promise((res) => setTimeout(res, TTL * 1000 + 100));

    expect(cache.get('key1')).toBeNull();
  });

  test('getOrSet should return existing value if present', async () => {
    cache.set('key1', 88);
    const value = await cache.getOrSet('key1', async () => 999);
    expect(value).toBe(88);
  });

  test('getOrSet should call fetchFunction if value is missing', async () => {
    const fetchFunction = jest.fn(async () => 1234);
    const value = await cache.getOrSet('new-key', fetchFunction);

    expect(value).toBe(1234);
    expect(fetchFunction).toHaveBeenCalledTimes(1);
  });

  test('getOrSet should cache the fetchFunction result', async () => {
    const fetchFunction = jest.fn(async () => 5678);
    await cache.getOrSet('keyX', fetchFunction);

    // Now retrieve the cached value
    const cachedValue = cache.get('keyX');
    expect(cachedValue).toBe(5678);
    expect(fetchFunction).toHaveBeenCalledTimes(1);
  });

  test('getOrSet should respect TTL and re-fetch expired values', async () => {
    let counter = 0;
    const fetchFunction = jest.fn(async () => ++counter);

    // First call caches result
    const value1 = await cache.getOrSet('expiring-key', fetchFunction);
    expect(value1).toBe(1);

    // Wait for TTL to expire
    await new Promise((res) => setTimeout(res, TTL * 1000 + 100));

    // Second call should re-fetch
    const value2 = await cache.getOrSet('expiring-key', fetchFunction);
    expect(value2).toBe(2);
    expect(fetchFunction).toHaveBeenCalledTimes(2);
  });
});

describe('InMemoryCache - Integration Test with API Mocking', () => {
  let cache: Cache;
  const TTL = 1; // Set a short TTL for testing

  beforeEach(() => {
    cache = new Cache(TTL); // Fresh cache before each test
  });

  afterEach(() => {
    Cache.stopCleanup();
  });

  test('should call API once and return cached value on second call', async () => {
    const apiCall = jest.fn(async () => 'mocked response');

    // First call: Should call the API and store result in cache
    const firstResult = await cache.getOrSet('api-key', apiCall);
    expect(firstResult).toBe('mocked response');
    expect(apiCall).toHaveBeenCalledTimes(1);

    // Second call: Should return cached value without calling the API
    const secondResult = await cache.getOrSet('api-key', apiCall);
    expect(secondResult).toBe('mocked response');
    expect(apiCall).toHaveBeenCalledTimes(1); // Still 1, meaning API was NOT called again
  });

  test('should re-fetch API data after TTL expires', async () => {
    let apiCounter = 0;
    const apiCall = jest.fn(async () => `response-${++apiCounter}`);

    // First API call: Should call the API and cache the result
    const firstResult = await cache.getOrSet('expiring-key', apiCall);
    expect(firstResult).toBe('response-1');
    expect(apiCall).toHaveBeenCalledTimes(1);

    // Wait for TTL to expire
    await new Promise((res) => setTimeout(res, TTL * 1000 + 100));

    // Second API call: Should call API again because cache expired
    const secondResult = await cache.getOrSet('expiring-key', apiCall);
    expect(secondResult).toBe('response-2');
    expect(apiCall).toHaveBeenCalledTimes(2); // API was called again
  });
});
