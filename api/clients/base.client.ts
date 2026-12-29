import type { APIRequestContext, APIResponse } from '@playwright/test';

export interface RequestOptions {
  params?: Record<string, string | number | boolean>;
  headers?: Record<string, string>;
  data?: unknown;
}

export class BaseApiClient {
  protected readonly request: APIRequestContext;
  protected readonly token?: string;

  constructor(request: APIRequestContext, token?: string) {
    this.request = request;
    this.token = token;
  }

  private buildHeaders(customHeaders?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...customHeaders,
    };

    if (this.token) {
      headers.Cookie = `token=${this.token}`;
    }

    return headers;
  }

  async get(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.get(path, {
      params: options?.params,
      headers: this.buildHeaders(options?.headers),
    });
  }

  async post(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.post(path, {
      params: options?.params,
      headers: this.buildHeaders({
        'Content-Type': 'application/json',
        ...options?.headers,
      }),
      data: options?.data,
    });
  }

  async put(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.put(path, {
      params: options?.params,
      headers: this.buildHeaders({
        'Content-Type': 'application/json',
        ...options?.headers,
      }),
      data: options?.data,
    });
  }

  async delete(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.delete(path, {
      params: options?.params,
      headers: this.buildHeaders(options?.headers),
      data: options?.data,
    });
  }
}
