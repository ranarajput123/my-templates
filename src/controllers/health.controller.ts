import { Controller, Get, Route } from 'tsoa';

/**
 * Returns health of the service
 */
@Route('.well-known/health-check')
export class HealthController extends Controller {
  @Get()
  public async healthCheck() {
    return { status: 'Healthy' };
  }
}
