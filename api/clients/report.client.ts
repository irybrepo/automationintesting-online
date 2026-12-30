import type { APIRequestContext } from '@playwright/test';
import { type ReportList, reportListSchema } from '@schemas/index';
import { type ApiCallResult, BaseApiClient } from './base.client';

export class ReportClient extends BaseApiClient {
  constructor(request: APIRequestContext, token?: string) {
    super(request, token);
  }

  async getReport(): Promise<ApiCallResult<ReportList>> {
    const response = await this.get('/api/report');
    const data = await this.parseJson(response, reportListSchema);
    return { response, data };
  }
}
