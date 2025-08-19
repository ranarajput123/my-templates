import { Request, Response, NextFunction } from 'express';
import { ValidateError } from 'tsoa';
import { HttpError } from '../common/types';
import logger from '../common/utilities/logger';

/**
 * Generic global error handler for the service
 * @param error Error thrown propagated from the service methods
 * @param _request Request object
 * @param _response Response object
 * @param next next callback
 */
export function errorHandlerMiddleware(
  error: any,
  _request: Request,
  response: Response,
  _next: NextFunction
) {
  let status = 500;
  let errors: string[] = [];
  let additionalData: Record<string, any> | undefined = undefined;

  if (error instanceof ValidateError) {
    // Set fallback to 400 since it is validation error
    status = error.status || 400;
    // Collect all field error messages
    errors = Object.values(error.fields).map((fieldError: any) => fieldError.message);
  } else if (error instanceof HttpError) {
    status = error.statusCode || 500;
    additionalData = error.data;
    errors = [error.message];
  } else if (error.status || error.statusCode) {
    status = error.status || error.statusCode;
    errors = [error.message || 'An error occurred'];
  } else {
    errors = [error.message || 'Internal Server Error'];
  }

  logger.error('Error detected', { error, statusCode: status, ...(additionalData || {}) });

  // Send the error response as JSON
  response.status(status).json({ errors, ...(additionalData || {}) });
}
