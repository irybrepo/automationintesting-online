import { AuthClient } from '@api/clients';
import { expect, test } from '@fixtures/api.fixture';
import { tokenPayloadSchema } from '@schemas/index';
import { env } from '@utils/env';

test.describe('Authentication API lifecycle and security', () => {
  test('issues valid token on admin login and validates active session', async ({
    anonymousRequest,
  }) => {
    const authClient = new AuthClient(anonymousRequest);
    const { response, token } = await authClient.login({
      username: env.adminUsername,
      password: env.adminPassword,
    });

    expect(response.status()).toBe(200);
    const parsed = tokenPayloadSchema.parse({ token });

    const validateResponse = await authClient.validate(parsed.token);
    expect(validateResponse.status()).toBe(200);
  });

  test('revokes active token after logout', async ({ anonymousRequest }) => {
    const authClient = new AuthClient(anonymousRequest);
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
    expect(postLogoutCheck.status()).toBe(403);
  });

  test('returns 404 when logging out with forged or already revoked token', async ({
    anonymousRequest,
  }) => {
    const authClient = new AuthClient(anonymousRequest);

    const forgedLogout = await authClient.logout('forged-nonexistent-token-123');
    expect(forgedLogout.status()).toBe(404);

    const { token } = await authClient.login({
      username: env.adminUsername,
      password: env.adminPassword,
    });
    const parsed = tokenPayloadSchema.parse({ token });

    expect((await authClient.logout(parsed.token)).status()).toBe(200);
    expect((await authClient.logout(parsed.token)).status()).toBe(404);
  });

  test('rejects login with invalid password', async ({ anonymousRequest }) => {
    const authClient = new AuthClient(anonymousRequest);
    const { response, token } = await authClient.login({
      username: env.adminUsername,
      password: 'invalid-password-check',
    });

    expect(response.status()).toBe(403);
    expect(token).toBeNull();
  });

  test('rejects login with unknown username', async ({ anonymousRequest }) => {
    const authClient = new AuthClient(anonymousRequest);
    const { response, token } = await authClient.login({
      username: 'nonexistent_admin_user',
      password: env.adminPassword,
    });

    expect(response.status()).toBe(403);
    expect(token).toBeNull();
  });

  test('rejects malformed and empty tokens on validation', async ({ anonymousRequest }) => {
    const authClient = new AuthClient(anonymousRequest);

    const malformedResponse = await authClient.validate('forged-invalid-token-123');
    expect(malformedResponse.status()).toBe(403);

    const emptyResponse = await authClient.validate('');
    expect(emptyResponse.status()).toBe(403);
  });

  test('logout of one session keeps another active', async ({ anonymousRequest, adminSession }) => {
    const authClient = new AuthClient(anonymousRequest);
    const { token } = await authClient.login({
      username: env.adminUsername,
      password: env.adminPassword,
    });
    const { token: second } = tokenPayloadSchema.parse({ token });

    expect(second).not.toBe(adminSession.token);
    expect((await authClient.logout(second)).status()).toBe(200);
    expect((await authClient.validate(second)).status()).toBe(403);
    expect((await authClient.validate(adminSession.token)).status()).toBe(200);
  });
});
