import nock from 'nock';
// Example nock
export const setupKeyCloakNocks = () => {
  nock('https://keycloak')
    .persist() // persist for all tests
    .post('/protocol/openid-connect/token', () => true) // match any body
    .reply(200, {
      access_token: 'string',
      refresh_token: 'string',
      expires_in: 'number',
    });
};

export const teardownKeycloakNocks = () => {
  nock.cleanAll();
};
