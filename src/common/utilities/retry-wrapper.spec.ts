import logger from './logger';
import { retryRequest } from './retry-wrapper';

jest.mock('./logger', () => ({
  warn: jest.fn(),
}));

describe('retryRequest', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return the result on the first attempt when requestFn succeeds immediately', async () => {
    const requestFn = jest.fn().mockResolvedValueOnce('success');

    const result = await retryRequest(requestFn);
    expect(requestFn).toHaveBeenCalledTimes(1);
    expect(result).toBe('success');
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('should retry and return the result when requestFn fails initially then succeeds', async () => {
    const requestFn = jest
      .fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValueOnce('success');

    const result = await retryRequest(requestFn);
    expect(requestFn).toHaveBeenCalledTimes(2);
    expect(result).toBe('success');
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('should throw the last error after all default retries fail', async () => {
    const error = new Error('fail');
    const requestFn = jest.fn().mockRejectedValue(error);

    await expect(retryRequest(requestFn)).rejects.toThrow('fail');
    // With the default retries of 3, requestFn should be called 3 times
    expect(requestFn).toHaveBeenCalledTimes(3);
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(logger.warn).toHaveBeenCalledWith(
      'Request failed after 3 attempts',
      expect.objectContaining({ error })
    );
  });

  it('should include provided metadata in the logger.warn call when all attempts fail', async () => {
    const error = new Error('fail');
    const requestFn = jest.fn().mockRejectedValue(error);
    const metadata = { requestId: 'abc123', someKey: 'someValue' };

    await expect(retryRequest(requestFn, 3, metadata)).rejects.toThrow('fail');
    expect(logger.warn).toHaveBeenCalledWith(
      'Request failed after 3 attempts',
      expect.objectContaining({ requestId: 'abc123', someKey: 'someValue', error })
    );
  });

  it('should respect a custom number of retries and succeed on the final attempt', async () => {
    const requestFn = jest
      .fn()
      .mockRejectedValueOnce(new Error('error1'))
      .mockRejectedValueOnce(new Error('error2'))
      .mockRejectedValueOnce(new Error('error3'))
      .mockResolvedValueOnce('final result');

    const result = await retryRequest(requestFn, 4);
    expect(requestFn).toHaveBeenCalledTimes(4);
    expect(result).toBe('final result');
    expect(logger.warn).not.toHaveBeenCalled();
  });
});
