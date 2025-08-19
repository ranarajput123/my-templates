import { NextFunction, Response, Request } from 'express';
import logger from '../common/utilities/logger';

/**
 * Request middleware to intercept requests and do something before service methods
 * @param request Request object
 * @param response Response object
 * @param next Next callback
 */
export function requestMiddleware(request: Request, response: Response, next: NextFunction) {
  if (request.url === '/.well-known/health-check') {
    return next();
  }

  logger.info(`Request received for ${request.url}`);

  response.on('finish', () => {
    logger.info(`Response sent with ${response.statusCode} for ${request.url} `, {
      status: response.statusCode,
    });
  });

  next();
}
