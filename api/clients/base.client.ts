import type { APIRequestContext, APIResponse } from '@playwright/test';
import { ZodError, type ZodType } from 'zod';

export interface RequestOptions {
  params?: Record<string, string | number | boolean>;
  headers?: Record<string, string>;
  data?: unknown;
}

export interface ApiCallResult<T> {
  response: APIResponse;
  data: T | null;
}

const SUCCESS_JSON_STATUSES = new Set([200, 201, 202]);

/**
 * Shared HTTP wrapper over Playwright APIRequestContext.
 *
 * Isolation rule: use one APIRequestContext per identity because Playwright persists
 * Set-Cookie headers inside the context cookie jar. When token is provided to the
 * constructor, it overrides any Cookie header passed in RequestOptions.headers.
 */
export class BaseApiClient {
  protected readonly request: APIRequestContext;
  protected readonly token?: string;

  constructor(request: APIRequestContext, token?: string) {
    this.request = request;
    this.token = token;
  }

  private mergeHeaders(
    defaults: Record<string, string>,
    customHeaders?: Record<string, string>,
  ): Record<string, string> {
    const merged = new Map<string, { key: string; value: string }>();

    for (const [key, value] of Object.entries(defaults)) {
      merged.set(key.toLowerCase(), { key, value });
    }

    if (customHeaders) {
      for (const [key, value] of Object.entries(customHeaders)) {
        merged.set(key.toLowerCase(), { key, value });
      }
    }

    if (this.token) {
      merged.set('cookie', { key: 'Cookie', value: `token=${this.token}` });
    } else if (!merged.has('cookie')) {
      merged.set('cookie', { key: 'Cookie', value: '' });
    }

    const result: Record<string, string> = {};
    for (const { key, value } of merged.values()) {
      result[key] = value;
    }
    return result;
  }

  protected async parseJson<T>(response: APIResponse, schema: ZodType<T>): Promise<T | null> {
    const status = response.status();
    if (!SUCCESS_JSON_STATUSES.has(status)) {
      return null;
    }

    const url = response.url();
    const rawText = await response.text();
    if (!rawText.trim()) {
      throw new Error(`Expected JSON body from ${url} (HTTP ${status}), received empty response`);
    }

    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(rawText);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to parse JSON body from ${url} (HTTP ${status}): ${reason}`, {
        cause: error,
      });
    }

    try {
      return schema.parse(parsedBody);
    } catch (error) {
      if (error instanceof ZodError) {
        error.message = `Schema validation failed for ${url} (HTTP ${status}): ${error.message}`;
      }
      throw error;
    }
  }

  async get(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.get(path, {
      params: options?.params,
      headers: this.mergeHeaders({ Accept: 'application/json' }, options?.headers),
    });
  }

  async post(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.post(path, {
      params: options?.params,
      headers: this.mergeHeaders(
        { Accept: 'application/json', 'Content-Type': 'application/json' },
        options?.headers,
      ),
      data: options?.data,
    });
  }

  async put(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.put(path, {
      params: options?.params,
      headers: this.mergeHeaders(
        { Accept: 'application/json', 'Content-Type': 'application/json' },
        options?.headers,
      ),
      data: options?.data,
    });
  }

  async delete(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.delete(path, {
      params: options?.params,
      headers: this.mergeHeaders({ Accept: 'application/json' }, options?.headers),
      data: options?.data,
    });
  }
}
