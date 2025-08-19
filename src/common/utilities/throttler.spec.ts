import { Throttler } from './throttler';

describe('Throttler', () => {
  it('should throttle endpoints matching endpointsToThrottle', () => {
    const throttler = new Throttler({
      maxRequestsPerSecond: 10,
      opt: { endpointsToThrottle: ['/api/users/{id}'] },
    });

    // Internally, paths are normalized (removing leading/trailing slashes).
    expect(throttler.shouldBeThrottled('/api/users/123')).toBe(true);
    // A non-matching endpoint should not be throttled.
    expect(throttler.shouldBeThrottled('/api/orders/123')).toBe(false);
  });

  it('should not throttle endpoints matching endpointsNotToThrottle', () => {
    const throttler = new Throttler({
      maxRequestsPerSecond: 10,
      opt: { endpointsNotToThrottle: ['/health', '/status'] },
    });

    expect(throttler.shouldBeThrottled('/health')).toBe(false);
    expect(throttler.shouldBeThrottled('/status')).toBe(false);
    // Any endpoint not on the "not-to-throttle" list should be throttled.
    expect(throttler.shouldBeThrottled('/api/data')).toBe(true);
  });

  it('should throttle any endpoint when no options are provided', () => {
    const throttler = new Throttler({
      maxRequestsPerSecond: 10,
    });

    expect(throttler.shouldBeThrottled('/any/path')).toBe(true);
    expect(throttler.shouldBeThrottled('/another/path')).toBe(true);
  });

  it('should correctly convert endpoint patterns with placeholders into RegExp', () => {
    const throttler = new Throttler({
      maxRequestsPerSecond: 10,
      opt: { endpointsToThrottle: ['/api/products/{productId}/reviews'] },
    });

    // The pattern should match paths with any segment in place of {productId}
    expect(throttler.shouldBeThrottled('/api/products/999/reviews')).toBe(true);
    expect(throttler.shouldBeThrottled('/api/products/abc/reviews')).toBe(true);
    // A non-matching endpoint should not be throttled.
    expect(throttler.shouldBeThrottled('/api/products/999')).toBe(false);
  });

  it('should process enqueued requests in order', async () => {
    // Use modern fake timers.
    jest.useFakeTimers({ advanceTimers: true });
    // For a very high rate, the interval = 1000/1000 = 1ms.
    const throttler = new Throttler({ maxRequestsPerSecond: 1000 });
    const results: string[] = [];

    const request1 = () => Promise.resolve('first');
    const request2 = () => Promise.resolve('second');

    const promise1 = throttler.enqueue(() =>
      request1().then((res) => {
        results.push(res);
        return res;
      })
    );
    const promise2 = throttler.enqueue(() =>
      request2().then((res) => {
        results.push(res);
        return res;
      })
    );

    // Advance timers by 10ms, which is more than enough for two 1ms intervals.
    jest.advanceTimersByTime(10);
    // Allow any pending microtasks to complete.
    await Promise.resolve();

    const res1 = await promise1;
    const res2 = await promise2;

    expect(res1).toBe('first');
    expect(res2).toBe('second');
    expect(results).toEqual(['first', 'second']);

    jest.useRealTimers();
  });

  it('should delay processing of enqueued requests according to maxRequestsPerSecond', async () => {
    // Use modern fake timers so Date.now() is controlled.
    jest.useFakeTimers({ advanceTimers: true });
    // With maxRequestsPerSecond = 1, the interval = 1000ms.
    const throttler = new Throttler({ maxRequestsPerSecond: 1 });
    const timestamps: number[] = [];

    // Helper that returns the current time.
    const recordTimestamp = () => Promise.resolve(Date.now());

    const promise1 = throttler.enqueue(() =>
      recordTimestamp().then((t) => {
        timestamps.push(t);
        return t;
      })
    );
    const promise2 = throttler.enqueue(() =>
      recordTimestamp().then((t) => {
        timestamps.push(t);
        return t;
      })
    );

    // Process the first request immediately.
    jest.advanceTimersByTime(0);
    await Promise.resolve();

    // Advance time by 1000ms to trigger the second request.
    jest.advanceTimersByTime(1000);
    await Promise.resolve();

    const time1 = await promise1;
    const time2 = await promise2;

    expect(time2 - time1).toBeGreaterThanOrEqual(1000);

    jest.useRealTimers();
  });
});
