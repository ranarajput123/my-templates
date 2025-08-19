import testApp from '../resources-setup/test-app';

module.exports = async () => {
  if (testApp.tearDown) await testApp.tearDown();
};
