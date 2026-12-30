import { AuthClient, BaseApiClient } from '@api/clients';
import { expect, test } from '@fixtures/api-context.fixture';
import { env } from '@utils/env';

test.describe('BaseApiClient and AuthClient', () => {
  test('logs in with valid credentials and returns session token', async ({ anonymousRequest }) => {
    const authClient = new AuthClient(anonymousRequest);
    const { response, token } = await authClient.login({
      username: env.adminUsername,
      password: env.adminPassword,
    });

    expect(response.status()).toBe(200);
    expect(token).toBeTruthy();
    expect(typeof token).toBe('string');
  });

  test('returns 403 on invalid password without throwing exception', async ({
    anonymousRequest,
  }) => {
    const authClient = new AuthClient(anonymousRequest);
    const { response, token } = await authClient.login({
      username: env.adminUsername,
      password: 'wrong-password-12345',
    });

    expect(response.status()).toBe(403);
    expect(token).toBeNull();
  });

  test('validates active session token and invalidates after logout', async ({
    anonymousRequest,
  }) => {
    const authClient = new AuthClient(anonymousRequest);
    const { response: loginResponse, token } = await authClient.login({
      username: env.adminUsername,
      password: env.adminPassword,
    });

    expect(loginResponse.status()).toBe(200);
    expect(token).toBeTruthy();
    const sessionToken = String(token);

    const validateBeforeLogout = await authClient.validate(sessionToken);
    expect(validateBeforeLogout.status()).toBe(200);

    const logoutResponse = await authClient.logout(sessionToken);
    expect(logoutResponse.status()).toBe(200);

    const validateAfterLogout = await authClient.validate(sessionToken);
    expect(validateAfterLogout.status()).toBe(403);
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
