import logger from './logger';

/**
 * Retry a promise‐returning function up to `retries` times,
 * waiting `delayMs` between each attempt if provided.
 *
 * @param requestFn    – the function to call
 * @param retries      – how many total attempts (default 3)
 * @param metadata     – arbitrary metadata to log if all fail
 * @param delayMs      – optional delay between attempts, in ms
 */
export const retryRequest = async <T>(
  requestFn: () => Promise<T>,
  retries = 3,
  metadata: Record<string, any> = {},
  delayMs: number = 0
): Promise<T> => {
  let lastError: unknown;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await requestFn();
    } catch (error) {
      lastError = error;

      // if not the last attempt, delay before retrying if delay was provided and is greater than 0 otherwise continue with loop and retry right away
      if (attempt < retries && delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  // all retries failed, log and rethrow
  logger.warn(`Request failed after ${retries} attempts`, { ...metadata, error: lastError });
  throw lastError;
};
