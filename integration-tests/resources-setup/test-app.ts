import { Server } from 'http';
import { DataSource } from 'typeorm';
import { TestServerPort } from '../helpers/constants';
import { initializeDatabase } from '../../src/database';
import { createExpressApplication } from '../../src/core/express-setup';
import { createRestService } from '../../src/core/rest-service-setup';
import { setupKeyCloakNocks, teardownKeycloakNocks } from '../helpers/nocks';
import { ensureTypeormMigrationsInfra, logger } from '../../src/common/utilities';
import { AppConfig } from '../../src/core';
export type TestAppSetup = {
  restService: Server;
};

export class Setup {
  tearDown: () => Promise<void>;
  dataSource: DataSource;
  restService: Server;
  async startService() {
    logger.debug(`Starting resources with NODE_ENV: ${process.env.NODE_ENV}`);

    await ensureTypeormMigrationsInfra({
      projectId: AppConfig.DB_PROJECT_ID,
      instanceId: AppConfig.DB_INSTANCE_ID,
      databaseId: AppConfig.DB_ID,
    });

    const dataSource = await initializeDatabase();
    this.dataSource = dataSource;

    const { restService, stopRestService } = await createRestService(
      createExpressApplication(),
      TestServerPort || '3001'
    );
    this.restService = restService;

    // Nocks
    setupKeyCloakNocks();

    this.tearDown = async () => {
      await stopRestService();

      await dataSource.destroy();
      teardownKeycloakNocks();
    };

    return {
      restService,
    };
  }
}
export default new Setup();
