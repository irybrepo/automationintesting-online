import type { APIRequestContext, APIResponse } from '@playwright/test';
import {
  type Booking,
  type BookingPayload,
  type BookingsList,
  type CreateBookingResponse,
  bookingSchema,
  bookingsListSchema,
  createBookingResponseSchema,
} from '@schemas/index';
import { type ApiCallResult, BaseApiClient } from './base.client';

export class BookingClient extends BaseApiClient {
  constructor(request: APIRequestContext, token?: string) {
    super(request, token);
  }

  async getBookings(roomId?: number): Promise<ApiCallResult<BookingsList>> {
    const response = await this.get('/api/booking', {
      params: roomId !== undefined ? { roomid: roomId } : undefined,
    });
    const data = await this.parseJson(response, bookingsListSchema);
    return { response, data };
  }

  async getBookingById(bookingId: number): Promise<ApiCallResult<Booking>> {
    const response = await this.get(`/api/booking/${bookingId}`);
    const data = await this.parseJson(response, bookingSchema);
    return { response, data };
  }

  async createBooking(payload: BookingPayload): Promise<ApiCallResult<CreateBookingResponse>> {
    const response = await this.post('/api/booking', { data: payload });
    const data = await this.parseJson(response, createBookingResponseSchema);
    return { response, data };
  }

  async updateBooking(
    bookingId: number,
    payload: BookingPayload | Booking,
  ): Promise<ApiCallResult<CreateBookingResponse>> {
    const response = await this.put(`/api/booking/${bookingId}`, { data: payload });
    const data = await this.parseJson(response, createBookingResponseSchema);
    return { response, data };
  }

  async deleteBooking(bookingId: number): Promise<APIResponse> {
    return this.delete(`/api/booking/${bookingId}`);
  }
}
