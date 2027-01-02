import { AuthClient, BaseApiClient } from '@api/clients';
import { expect, test } from '@fixtures/api-context.fixture';
import { env } from '@utils/env';

test.describe('BaseApiClient and AuthClient', () => {
  test('extracts token from Set-Cookie header on login and returns null when absent', async ({
    anonymousRequest,
  }) => {
    const authClient = new AuthClient(anonymousRequest);
    const { token: validToken } = await authClient.login({
      username: env.adminUsername,
      password: env.adminPassword,
    });

    expect(validToken).toBeTruthy();
    expect(typeof validToken).toBe('string');

    const { token: missingToken } = await authClient.login({
      username: env.adminUsername,
      password: 'wrong-password-12345',
    });

    expect(missingToken).toBeNull();
  });

  test('injects constructor token as Cookie header on a fresh unauthenticated context', async ({
    adminSession,
  }) => {
    const authenticatedClient = new BaseApiClient(adminSession.request, adminSession.token);
    const response = await authenticatedClient.delete('/api/room/999999');

    expect(response.status()).not.toBe(403);
    expect([202, 404]).toContain(response.status());
  });

  test('prevents cookie jar leakage when unauthenticated client shares context after login', async ({
    anonymousRequest,
  }) => {
    const authClient = new AuthClient(anonymousRequest);
    const { response: loginResponse, token } = await authClient.login({
      username: env.adminUsername,
      password: env.adminPassword,
    });

    expect(loginResponse.status()).toBe(200);
    expect(token).toBeTruthy();

    const unauthenticatedClient = new BaseApiClient(anonymousRequest);
    const protectedResponse = await unauthenticatedClient.delete('/api/room/999999');
    expect(protectedResponse.status()).toBe(403);
  });
});
