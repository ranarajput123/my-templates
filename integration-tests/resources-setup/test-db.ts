import 'dotenv/config';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { AppConfig } from '../../src/core';

export const initializeTestDatabase = async () => {
  const dataSource: DataSource = new DataSource({
    type: 'spanner',
    projectId: AppConfig.DB_PROJECT_ID,
    instanceId: AppConfig.DB_INSTANCE_ID,
    databaseId: AppConfig.DB_ID,
    migrationsTransactionMode: 'none',
    entities: [join(__dirname, '**', '*.entity{.ts,.js}')], // where our entities and reporting views reside
    migrations: [join(__dirname, '../../src/**', 'migrations/*{.ts,.js}')], // where our migrations reside
    logging: ['error', 'info', 'log', 'migration', 'schema', 'warn', 'query'],
    synchronize: false, // Not to be set to true for deployed versions (otherwise you'll lose all data)
    migrationsRun: false,
  });
  await dataSource.initialize();
  return dataSource;
};
