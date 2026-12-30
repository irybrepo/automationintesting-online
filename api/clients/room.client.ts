import type { APIRequestContext, APIResponse } from '@playwright/test';
import {
  type Room,
  type RoomPayload,
  type RoomsList,
  roomSchema,
  roomsListSchema,
} from '@schemas/index';
import { type ApiCallResult, BaseApiClient } from './base.client';

export class RoomClient extends BaseApiClient {
  constructor(request: APIRequestContext, token?: string) {
    super(request, token);
  }

  async getRooms(): Promise<ApiCallResult<RoomsList>> {
    const response = await this.get('/api/room');
    const data = await this.parseJson(response, roomsListSchema);
    return { response, data };
  }

  async getRoomById(roomId: number): Promise<ApiCallResult<Room>> {
    const response = await this.get(`/api/room/${roomId}`);
    const data = await this.parseJson(response, roomSchema);
    return { response, data };
  }

  async createRoom(payload: RoomPayload): Promise<ApiCallResult<Room>> {
    const response = await this.post('/api/room', { data: payload });
    const data = await this.parseJson(response, roomSchema);
    return { response, data };
  }

  async updateRoom(roomId: number, payload: RoomPayload | Room): Promise<ApiCallResult<Room>> {
    const response = await this.put(`/api/room/${roomId}`, { data: payload });
    const data = await this.parseJson(response, roomSchema);
    return { response, data };
  }

  async deleteRoom(roomId: number): Promise<APIResponse> {
    return this.delete(`/api/room/${roomId}`);
  }
}
