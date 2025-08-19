import logger from './logger';

type SafeRequestResult<T> = [T | null, Error | null];

/**
 * Handle asynchronous operations safely by returning a tuple containing the result and any error encountered.
 * This eliminates the need for explicit try-catch blocks, simplifying error handling and improving code readability.
 */

export async function safeRequest<T>(
  request: () => Promise<T>,
  errorMessage?: string
): Promise<SafeRequestResult<T>> {
  try {
    const response = await request();
    return [response, null];
  } catch (error) {
    if (errorMessage) {
      logger.error(errorMessage, {
        error,
      });
    }
    return [null, error as Error];
  }
}
