import 'dotenv/config';
import { dataSource, initializeDatabase } from './database';
import { createRestService } from './core/rest-service-setup';
import { createExpressApplication } from './core/express-setup';
import { AppConfig } from './core';
import { ensureTypeormMigrationsInfra, logger } from './common/utilities';

/**
 * Entry point
 */
export async function startServices() {
  logger.debug(`Starting resources with NODE_ENV: ${process.env.NODE_ENV}`);

  await ensureTypeormMigrationsInfra({
    projectId: AppConfig.DB_PROJECT_ID,
    instanceId: AppConfig.DB_INSTANCE_ID,
    databaseId: AppConfig.DB_ID,
  });

  await initializeDatabase();

  const port = AppConfig.PORT;
  const { restService, stopRestService } = await createRestService(
    createExpressApplication(),
    port
  );

  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down...`);
    try {
      await stopRestService();
      if (dataSource.isInitialized) await dataSource.destroy();
    } catch (e) {
      logger.error('Error during shutdown', { e });
    } finally {
      process.exit(0);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return { restService, stopRestService };
}

startServices().catch((e) => {
  logger.error('Fatal boot error', { e });
  process.exit(1);
});
