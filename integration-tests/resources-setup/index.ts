import { Setup } from './test-app';

const testApp = (global as any).__TEST_APP__ as Setup;

export const getTestDatasource = () => testApp.dataSource;
export const getTestRestServer = () => testApp.restService;
