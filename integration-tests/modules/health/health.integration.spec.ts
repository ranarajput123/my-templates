import axios from 'axios';
import { TestServerURL } from '../../helpers/constants';

const http = axios.create({
  baseURL: TestServerURL,
  timeout: 5000,
  validateStatus: () => true, // don't throw on 4xx/5xx; let Jest assert
});

describe('Health Check Integration Test', () => {
  it('should return 200 with a healthy status', async () => {
    const res = await http.get('/.well-known/health-check');
    expect(res.status).toBe(200);
    expect(res.data).toEqual({ status: 'Healthy' });
  });

  it('should return 404 for unknown routes', async () => {
    const res = await http.get('/unknown-route');
    expect(res.status).toBe(404);
  });
});
