import { expect, test } from '@playwright/test';
import { AuthClient, BaseApiClient } from '@api/clients';
import { env } from '@utils/env';

test.describe('BaseApiClient and AuthClient', () => {
  test('logs in with valid credentials and returns session token', async ({ playwright }) => {
    const context = await playwright.request.newContext();
    try {
      const authClient = new AuthClient(context);
      const { response, token } = await authClient.login({
        username: env.adminUsername,
        password: env.adminPassword,
      });

      expect(response.status()).toBe(200);
      expect(token).toBeTruthy();
      expect(typeof token).toBe('string');
    } finally {
      await context.dispose();
    }
  });

  test('returns 403 on invalid password without throwing exception', async ({ playwright }) => {
    const context = await playwright.request.newContext();
    try {
      const authClient = new AuthClient(context);
      const { response, token } = await authClient.login({
        username: env.adminUsername,
        password: 'wrong-password-12345',
      });

      expect(response.status()).toBe(403);
      expect(token).toBeNull();
    } finally {
      await context.dispose();
    }
  });

  test('validates active session token and invalidates after logout', async ({ playwright }) => {
    const context = await playwright.request.newContext();
    try {
      const authClient = new AuthClient(context);
      const { response: loginResponse, token } = await authClient.login({
        username: env.adminUsername,
        password: env.adminPassword,
      });

      expect(loginResponse.status()).toBe(200);
      expect(token).not.toBeNull();
      const sessionToken = token as string;

      const validateBeforeLogout = await authClient.validate(sessionToken);
      expect(validateBeforeLogout.status()).toBe(200);

      const logoutResponse = await authClient.logout(sessionToken);
      expect(logoutResponse.status()).toBe(200);

      const validateAfterLogout = await authClient.validate(sessionToken);
      expect(validateAfterLogout.status()).toBe(403);
    } finally {
      await context.dispose();
    }
  });

  test('keeps unauthenticated client isolated after another client logs in', async ({
    playwright,
  }) => {
    const loginContext = await playwright.request.newContext();
    const anonymousContext = await playwright.request.newContext();
    try {
      const authClient = new AuthClient(loginContext);
      const { response: loginResponse, token } = await authClient.login({
        username: env.adminUsername,
        password: env.adminPassword,
      });

      expect(loginResponse.status()).toBe(200);
      expect(token).toBeTruthy();

      const anonymousClient = new BaseApiClient(anonymousContext);
      const protectedResponse = await anonymousClient.post('/api/room', {
        data: {
          roomName: '999',
          type: 'Single',
          accessible: true,
          features: [],
          roomPrice: 100,
        },
      });
      expect(protectedResponse.status()).toBe(403);
    } finally {
      await loginContext.dispose();
      await anonymousContext.dispose();
    }
  });
});
