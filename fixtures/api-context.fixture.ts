import { type APIRequestContext, test as base } from '@playwright/test';
import { AuthClient } from '@api/clients';
import { env } from '@utils/env';

export interface ApiContextFixtures {
  anonymousRequest: APIRequestContext;
  adminSession: {
    request: APIRequestContext;
    token: string;
  };
}

export const test = base.extend<ApiContextFixtures>({
  anonymousRequest: async ({ playwright }, use) => {
    const context = await playwright.request.newContext();
    try {
      await use(context);
    } finally {
      await context.dispose();
    }
  },

  adminSession: async ({ playwright }, use) => {
    const loginContext = await playwright.request.newContext();
    const adminContext = await playwright.request.newContext();
    try {
      const authClient = new AuthClient(loginContext);
      const { response, token } = await authClient.login({
        username: env.adminUsername,
        password: env.adminPassword,
      });

      if (response.status() !== 200 || !token) {
        throw new Error(`Admin login failed with status ${response.status()}`);
      }

      await use({ request: adminContext, token });
    } finally {
      await loginContext.dispose();
      await adminContext.dispose();
    }
  },
});

export { expect } from '@playwright/test';
