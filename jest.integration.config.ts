import BaseJestConfig from './jest.unit.config';
import type { Config } from 'jest';

const config: Config = {
  ...BaseJestConfig,
  globalSetup: './integration-tests/global/setup.ts',
  globalTeardown: './integration-tests/global/teardown.ts',
};

export default config;
