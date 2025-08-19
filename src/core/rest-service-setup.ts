import { Express } from 'express';
import { createServer, Server } from 'http';
import logger from '../common/utilities/logger';

export async function createRestService(
  expressApp: Express,
  port: string
): Promise<{ restService: Server; stopRestService: () => Promise<void> }> {
  return new Promise((resolve, reject) => {
    try {
      // Create the HTTP server
      const restService = createServer(expressApp);

      // Start listening on the specified port
      restService.listen(port, () => {
        logger.info(`Rest service running on port ${port}`);
        // Resolve the promise only after the server is listening
        resolve({
          restService,
          stopRestService: async () => {
            return new Promise<void>((resolveClose, rejectClose) => {
              restService.close((err) => {
                if (err) {
                  logger.error(`Failed to stop rest service on port ${port}`, err);
                  return rejectClose(err);
                }
                logger.info(`Rest service on port ${port} stopped`);
                resolveClose();
              });
            });
          },
        });
      });

      // Handle server errors
      restService.on('error', (err) => {
        logger.error(`Failed to start rest service on port ${port}`, err);
        reject(err);
      });
    } catch (err) {
      reject(err);
    }
  });
}
