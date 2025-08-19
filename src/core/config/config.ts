/**
 * Service config from process.env and optionally constants as well.
 * This makes config typed for easier use
 */
export interface AppConfigType {
  // Service
  NODE_ENV?: string;
  PORT: string;
  OPERATING_TIMEZONE: string;
  // GCP
  GCP_PROJECT: string;
  // Database
  DB_PROJECT_ID: string;
  DB_INSTANCE_ID: string;
  DB_ID: string;
}
/**
 * For default env
 */
export const DefaultConfig: AppConfigType = {
  // Add defaults
  PORT: 3000,
  ...process.env, // To override default env when present
} as unknown as AppConfigType;

/**
 * For integration tests
 */
export const TestConfig: AppConfigType = {
  // Application and connections
  PORT: '3001',
  OPERATING_TIMEZONE: 'Europe/London',
  GCP_PROJECT: 'test-project',
  DB_PROJECT_ID: 'test-db-project',
  DB_INSTANCE_ID: 'string',
  DB_ID: 'test-db-instance',
  SPANNER_EMULATOR_HOST: 'localhost:9010',
  ...process.env, // To override default env when present
} as unknown as AppConfigType;

export const AppConfig = process.env.NODE_ENV === 'test' ? TestConfig : DefaultConfig;
