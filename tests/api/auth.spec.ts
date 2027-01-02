import { AuthClient } from '@api/clients';
import { expect, test } from '@fixtures/api.fixture';
import { tokenPayloadSchema } from '@schemas/index';
import { env } from '@utils/env';

test.describe('Authentication API lifecycle and security', () => {
  test('issues valid token on admin login and validates active session', async ({ playwright }) => {
    const context = await playwright.request.newContext();
    try {
      const authClient = new AuthClient(context);
      const { response, token } = await authClient.login({
        username: env.adminUsername,
        password: env.adminPassword,
      });

      expect(response.status()).toBe(200);
      const parsed = tokenPayloadSchema.parse({ token });

      const validateResponse = await authClient.validate(parsed.token);
      expect(validateResponse.status()).toBe(200);
    } finally {
      await context.dispose();
    }
  });

  test('revokes active token after logout', async ({ playwright }) => {
    const context = await playwright.request.newContext();
    try {
      const authClient = new AuthClient(context);
      const { response, token } = await authClient.login({
        username: env.adminUsername,
        password: env.adminPassword,
      });

      expect(response.status()).toBe(200);
      const parsed = tokenPayloadSchema.parse({ token });

      const activeCheck = await authClient.validate(parsed.token);
      expect(activeCheck.status()).toBe(200);

      const logoutResponse = await authClient.logout(parsed.token);
      expect(logoutResponse.status()).toBe(200);

      const postLogoutCheck = await authClient.validate(parsed.token);
      expect([401, 403]).toContain(postLogoutCheck.status());
    } finally {
      await context.dispose();
    }
  });

  test('rejects login with invalid password', async ({ anonymousRequest }) => {
    const authClient = new AuthClient(anonymousRequest);
    const { response, token } = await authClient.login({
      username: env.adminUsername,
      password: 'invalid-password-check',
    });

    expect([401, 403]).toContain(response.status());
    expect(token).toBeNull();
  });

  test('rejects login with unknown username', async ({ anonymousRequest }) => {
    const authClient = new AuthClient(anonymousRequest);
    const { response, token } = await authClient.login({
      username: 'nonexistent_admin_user',
      password: env.adminPassword,
    });

    expect([401, 403]).toContain(response.status());
    expect(token).toBeNull();
  });

  test('rejects malformed and empty tokens on validation', async ({ anonymousRequest }) => {
    const authClient = new AuthClient(anonymousRequest);

    const malformedResponse = await authClient.validate('forged-invalid-token-123');
    expect([401, 403]).toContain(malformedResponse.status());

    const emptyResponse = await authClient.validate('');
    expect([401, 403]).toContain(emptyResponse.status());
  });

  test('keeps shared adminSession active across isolated auth checks', async ({
    anonymousRequest,
    adminSession,
  }) => {
    const authClient = new AuthClient(anonymousRequest);
    const validateResponse = await authClient.validate(adminSession.token);

    expect(validateResponse.status()).toBe(200);
  });
});
