import 'dotenv/config';
import { DataSourceOptions } from 'typeorm/data-source/DataSourceOptions';
import { join } from 'path';
import { AppConfig } from '../core';

const databaseConfig: DataSourceOptions = {
  type: 'spanner',
  projectId: AppConfig.DB_PROJECT_ID,
  instanceId: AppConfig.DB_INSTANCE_ID,
  databaseId: AppConfig.DB_ID,
  entities: [join(__dirname, '**', '*.entity{.ts,.js}')], // where our entities and reporting views reside
  migrations: [join(__dirname, '**', 'migrations/*{.ts,.js}')], // where our migrations reside
  logging: ['error', 'info', 'log', 'migration', 'schema', 'warn', 'query'],
  migrationsRun: true,
  migrationsTransactionMode: 'none',
  synchronize: false, // Not to be set to true for deployed versions (otherwise you'll lose all data)
};
export default databaseConfig;
