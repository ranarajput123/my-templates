/**
 * Throttler to be attached with an api client or base api client
 */

interface ThrottlerOpt {
  endpointsToThrottle: string[];
}
interface NotToThrottleOpt {
  endpointsNotToThrottle: string[];
}

type ConstructorArgs = { maxRequestsPerSecond: number; opt?: ThrottlerOpt | NotToThrottleOpt };
export class Throttler {
  private queue: (() => Promise<void>)[] = [];
  private isProcessing = false;
  private maxRequestsPerSecond: number;
  private endpointsToThrottle?: RegExp[];
  private endpointsNotToThrottle?: RegExp[];

  /**
   *
   * @param maxRequestsPerSecond How many requests per second can be sent
   * @param endpointsToThrottle  list of endpoints regex patters to throttle, if not provided, all endpoints will be throttled
   */
  constructor({ maxRequestsPerSecond, opt }: ConstructorArgs) {
    this.maxRequestsPerSecond = maxRequestsPerSecond;
    // Convert patterns with `{param}` placeholders into RegExp
    if (opt && 'endpointsToThrottle' in opt)
      this.endpointsToThrottle = opt?.endpointsToThrottle?.map(this.convertToRegExp);
    else if (opt && 'endpointsNotToThrottle' in opt)
      this.endpointsNotToThrottle = opt?.endpointsNotToThrottle?.map(this.convertToRegExp);
  }

  private async processQueue(): Promise<void> {
    if (this.isProcessing) return;

    this.isProcessing = true;
    const interval = 1000 / this.maxRequestsPerSecond;

    const processNext = async () => {
      if (this.queue.length === 0) {
        this.isProcessing = false;
        return;
      }

      const nextRequest = this.queue.shift();
      if (nextRequest) {
        await nextRequest();
      }

      setTimeout(processNext, interval);
    };

    processNext();
  }

  public enqueue<J extends () => any>(requestFn: J): Promise<ReturnType<J>> {
    return new Promise((resolve, reject) => {
      this.queue.push(() => requestFn().then(resolve).catch(reject));
      this.processQueue();
    });
  }

  /**
   * Convert endpoint patterns with `{param}` placeholders into RegExp
   */
  private convertToRegExp(pattern: string): RegExp {
    // Normalize the pattern by removing leading and trailing slashes
    const normalizedPattern = pattern.replace(/^\/|\/$/g, '');

    // Replace `{param}` with a regex pattern to match dynamic segments
    const regexString = normalizedPattern.replace(/{[^}]+}/g, '[^/]+');

    // Add start and end anchors for exact matching
    return new RegExp(`^${regexString}$`);
  }

  public shouldBeThrottled(path: string): boolean {
    // Normalize the path by removing leading and trailing slashes
    const normalizedPath = path.split('?')[0].replace(/^\/|\/$/g, '');

    // Check if the normalized path matches any regex pattern
    if (this.endpointsToThrottle?.length) {
      return this.endpointsToThrottle?.some((regex) => regex.test(normalizedPath));
    } else if (this.endpointsNotToThrottle?.length) {
      return !this.endpointsNotToThrottle?.some((regex) => regex.test(normalizedPath));
    } else {
      return true;
    }
  }
}
