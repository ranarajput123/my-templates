import * as winston from 'winston';
import * as Transport from 'winston-transport';
import { AppConfig } from '../../core';

export interface Logger {
  log(level: string, message: string, meta?: { [key: string]: any }): void;
  error(message: string, meta?: { [key: string]: any }): void;
  warn(message: string, meta?: { [key: string]: any }): void;
  info(message: string, meta?: { [key: string]: any }): void;
  debug(message: string, meta?: { [key: string]: any }): void;
}

/**
 * Creates service logger
 * @param node_env Node environment
 * @returns Service Logger
 */
const createServiceLogger = (node_env: string | undefined): Logger => {
  const transports: Transport[] = [];

  transports.push(new winston.transports.Console({ level: 'debug' }));

  const logger = winston.createLogger({
    exitOnError: false,
    silent: node_env === 'test',
    transports,
  });

  return {
    error(message: string, meta?: { [key: string]: any } | undefined) {
      const errorMeta: Record<string, any> = {};
      if (meta?.error instanceof AggregateError) {
        errorMeta.errorString = meta.error.toString();
        errorMeta.errorMessage = meta.error.message;
        meta?.error.errors.map((err: Error, i: number) => {
          errorMeta[`error${i}`] = {
            message: err.message,
            stack: err.stack,
          };
        });
      } else if (meta?.error instanceof Error) {
        errorMeta.errorString = meta.error.toString();
        errorMeta.errorMessage = meta.error.message;
      }
      logger.error(message, {
        ...meta,
        ...errorMeta,
        timestamp: Date.now(),
        errorTrace: (meta?.error as Error)?.stack,
      });
    },
    info(message: string, meta?: { [key: string]: any } | undefined) {
      logger.info(message, {
        ...meta,
        timestamp: Date.now(),
      });
    },

    log(level: string, message: string, meta?: { [key: string]: any } | undefined) {
      logger.info(message, {
        ...meta,
        timestamp: Date.now(),
      });
    },
    debug(message: string, meta?: { [key: string]: any } | undefined) {
      logger.debug(message, {
        ...meta,
        timestamp: Date.now(),
      });
    },
    warn(message: string, meta?: { [key: string]: any } | undefined) {
      logger.warn(message, {
        ...meta,
        timestamp: Date.now(),
      });
    },
  };
};
export default createServiceLogger(AppConfig.NODE_ENV);
