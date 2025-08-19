import testApp from '../resources-setup/test-app';

module.exports = async () => {
  await testApp.startService();
  (global as any).__TEST_APP__ = testApp;
};
