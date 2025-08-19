import axios, { AxiosResponse } from 'axios';
import { BaseApiClient } from './base-api-client';

jest.mock('axios');
const mockedAxios = axios as jest.MockedFunction<typeof axios>;

describe('BaseApiClient', () => {
  beforeEach(() => mockedAxios.mockClear());
  describe('Successful Requests', () => {
    it('should process requests with correct responses', async () => {
      const axiosResponse = {
        data: { data: 100 },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      } as AxiosResponse;

      mockedAxios.mockResolvedValue(axiosResponse);

      const client = new BaseApiClient({
        baseUrl: 'http://localhost:8080',
        serviceName: 'test-service',
      });

      const response = await client.request({
        path: '/.wellknown/health-check',
        method: 'GET',
      });

      expect(response).toEqual({
        body: { data: 100 },
        status: 200,
        statusText: 'OK',
      });

      expect(mockedAxios).toHaveBeenCalledTimes(1);
      mockedAxios.mockClear();
    });
  });

  describe('Error Responses', () => {
    it('should handle error responses correctly', async () => {
      const axiosError = {
        isAxiosError: true,
        response: {
          status: 400,
          statusText: 'Bad Request',
          data: { message: 'Invalid request' },
        },
        message: 'Request failed with status code 400',
        name: 'AxiosError',
        code: 'ERR_BAD_REQUEST',
        config: {},
      };

      mockedAxios.mockRejectedValue(axiosError);

      const client = new BaseApiClient({
        baseUrl: 'http://localhost:8080',
        serviceName: 'test-service',
      });

      await expect(
        client.request({ path: '/.wellknown/health-check', method: 'GET' })
      ).rejects.toThrow('Error during test-service request');

      expect(mockedAxios).toHaveBeenCalledTimes(1);
      mockedAxios.mockClear();
    });
  });
});
