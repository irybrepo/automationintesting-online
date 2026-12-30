import type { APIRequestContext } from '@playwright/test';
import { type Branding, brandingSchema } from '@schemas/index';
import { type ApiCallResult, BaseApiClient } from './base.client';

export class BrandingClient extends BaseApiClient {
  constructor(request: APIRequestContext, token?: string) {
    super(request, token);
  }

  async getBranding(): Promise<ApiCallResult<Branding>> {
    const response = await this.get('/api/branding');
    const data = await this.parseJson(response, brandingSchema);
    return { response, data };
  }

  async updateBranding(payload: Branding): Promise<ApiCallResult<Branding>> {
    const response = await this.put('/api/branding', { data: payload });
    const data = await this.parseJson(response, brandingSchema);
    return { response, data };
  }
}
