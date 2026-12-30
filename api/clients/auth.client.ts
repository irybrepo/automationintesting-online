import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { LoginRequest } from '@schemas/index';
import { BaseApiClient } from './base.client';

export interface LoginResult {
  response: APIResponse;
  token: string | null;
}

export class AuthClient extends BaseApiClient {
  constructor(request: APIRequestContext, token?: string) {
    super(request, token);
  }

  async login(credentials: LoginRequest): Promise<LoginResult> {
    const response = await this.post('/api/auth/login', { data: credentials });
    const token = this.extractTokenFromHeaders(response);
    return { response, token };
  }

  async validate(token: string): Promise<APIResponse> {
    return this.post('/api/auth/validate', { data: { token } });
  }

  async logout(token: string): Promise<APIResponse> {
    return this.post('/api/auth/logout', { data: { token } });
  }

  private extractTokenFromHeaders(response: APIResponse): string | null {
    const setCookieHeaders = response
      .headersArray()
      .filter((header) => header.name.toLowerCase() === 'set-cookie');

    for (const header of setCookieHeaders) {
      const match = /(?:^|;\s*)token=([^;]+)/.exec(header.value);
      if (match?.[1]) {
        return match[1];
      }
    }

    return null;
  }
}
