import type { APIRequestContext, APIResponse } from '@playwright/test';
import {
  type MessageDetail,
  type MessagePayload,
  type MessagesList,
  messageDetailSchema,
  messagesListSchema,
} from '@schemas/index';
import { type ApiCallResult, BaseApiClient } from './base.client';

export class MessageClient extends BaseApiClient {
  constructor(request: APIRequestContext, token?: string) {
    super(request, token);
  }

  async getMessages(): Promise<ApiCallResult<MessagesList>> {
    const response = await this.get('/api/message');
    const data = await this.parseJson(response, messagesListSchema);
    return { response, data };
  }

  async getMessageById(messageId: number): Promise<ApiCallResult<MessageDetail>> {
    const response = await this.get(`/api/message/${messageId}`);
    const data = await this.parseJson(response, messageDetailSchema);
    return { response, data };
  }

  async createMessage(payload: MessagePayload): Promise<ApiCallResult<MessageDetail>> {
    const response = await this.post('/api/message', { data: payload });
    const data = await this.parseJson(response, messageDetailSchema);
    return { response, data };
  }

  async deleteMessage(messageId: number): Promise<APIResponse> {
    return this.delete(`/api/message/${messageId}`);
  }
}
