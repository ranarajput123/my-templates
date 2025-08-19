import { DataSource } from 'typeorm';
import databaseConfig from './config';
import logger from '../common/utilities/logger';

const dataSource: DataSource = new DataSource(databaseConfig);
const initializeDatabase = async () => {
  await dataSource.initialize();
  logger.info('Database connected successfully at!');
  return dataSource;
};

export { initializeDatabase, dataSource };
