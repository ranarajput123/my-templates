import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';
import { Throttler } from './throttler';
import logger from './logger';
import { HttpError } from '../types';
import { toQuery } from './query-string';

// We can add more if needed later here
type BaseApiConfig = Pick<AxiosRequestConfig, 'headers'>;

type RequestConfig = Omit<AxiosRequestConfig, 'data'> & {
  path: string;
  baseUrl?: string;
  queryParams?: Record<string, any>;
  body?: Record<string, any>;
};

export type ParsedResponse<T> = {
  status: number;
  body: T;
  statusText: string;
};

/**
 * Base api client which can be extended by other service's clients or used on its own for simpler operations
 */
export class BaseApiClient {
  private baseUrl: string;
  protected serviceName: string;
  getToken?(): Promise<string>;
  private config?: BaseApiConfig;
  private throttler?: Throttler;

  constructor(args: {
    baseUrl: string;
    config?: BaseApiConfig;
    throttler?: Throttler;
    serviceName: string;
  }) {
    const { baseUrl, config, throttler, serviceName } = args;
    this.baseUrl = baseUrl;
    this.config = config;
    this.throttler = throttler;
    this.serviceName = serviceName;
  }

  public async request<T = any>(args: RequestConfig): Promise<ParsedResponse<T>> {
    const { queryParams, baseUrl, path, body, method } = args;
    const reqUrl = baseUrl || this.baseUrl;
    const queryString = queryParams ? toQuery(queryParams) : '';
    const endpoint = `${reqUrl}${path}${queryString ? '?' + queryString : ''}`;

    // Build initial headers (merge any custom headers from config)
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((this.config?.headers as Record<string, string>) || {}),
    };

    const requestFn = async (): Promise<ParsedResponse<T>> => {
      // Get auth header if available
      const authHeader = await this.getAuthorizationHeader();
      if (authHeader) {
        headers.Authorization = authHeader;
      }

      // Build Axios config
      const axiosConfig: AxiosRequestConfig = {
        url: endpoint,
        method: method as AxiosRequestConfig['method'],
        headers,
        data: body ?? undefined,
        validateStatus: (status) => status >= 200 && status < 300,
      };

      try {
        const response: AxiosResponse<T> = await axios(axiosConfig);
        return {
          status: response.status,
          body: response.data,
          statusText: response.statusText,
        };
      } catch (error: any) {
        let axiosErrorDetails: (Partial<AxiosError> & Record<string, any>) | undefined = undefined;
        if (axios.isAxiosError(error)) {
          axiosErrorDetails = {
            cause: error?.cause,
            stack: error?.stack,
            status: error?.status,
            message: error?.message,
            name: error?.name,
            code: error?.code,
            errorResponse: error?.response?.data,
            url: error.config?.url,
          };
        }
        logger.error(`Error during ${this.serviceName} request`, {
          method,
          endpoint,
          serviceName: this.serviceName,
          baseUrl,
          ...(axiosErrorDetails ? axiosErrorDetails : { error }),
        });
        throw new HttpError(
          `Error during ${this.serviceName} request`,
          axiosErrorDetails?.status || error.status || 500,
          axiosErrorDetails
        );
      }
    };

    // Use the throttler if provided and if throttling is required for this path.
    if (this.throttler && this.throttler.shouldBeThrottled(path)) {
      logger.debug('Throttler Enabled', { endpoint, method });
      return this.throttler.enqueue(requestFn);
    } else {
      // If throttler wasn't provided, do process normally
      return requestFn();
    }
  }

  /**
   * Helper method to retrieve the Authorization header.
   */
  private async getAuthorizationHeader(): Promise<string | undefined> {
    const token = await this.getToken?.();
    return token ? `Bearer ${token}` : undefined;
  }
}
