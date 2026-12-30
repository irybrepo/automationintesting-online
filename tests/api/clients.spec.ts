import type { APIResponse } from '@playwright/test';
import { ZodError } from 'zod';
import {
  BookingClient,
  BrandingClient,
  MessageClient,
  ReportClient,
  RoomClient,
} from '@api/clients';
import { expect, test } from '@fixtures/api-context.fixture';

test.describe('Service API clients with Zod validation', () => {
  test('validates live GET responses across all five service clients', async ({
    anonymousRequest,
    adminSession,
  }) => {
    const roomClient = new RoomClient(anonymousRequest);
    const roomsResult = await roomClient.getRooms();
    expect(roomsResult.response.status()).toBe(200);
    expect(roomsResult.data?.rooms.length).toBeGreaterThan(0);

    const brandingClient = new BrandingClient(anonymousRequest);
    const brandingResult = await brandingClient.getBranding();
    expect(brandingResult.response.status()).toBe(200);
    expect(brandingResult.data?.name).toBeTruthy();

    const messageClient = new MessageClient(anonymousRequest);
    const messagesResult = await messageClient.getMessages();
    expect(messagesResult.response.status()).toBe(200);
    expect(Array.isArray(messagesResult.data?.messages)).toBe(true);

    const bookingClient = new BookingClient(adminSession.request, adminSession.token);
    const bookingsResult = await bookingClient.getBookings();
    expect(bookingsResult.response.status()).toBe(200);
    expect(Array.isArray(bookingsResult.data?.bookings)).toBe(true);

    const reportClient = new ReportClient(adminSession.request, adminSession.token);
    const reportResult = await reportClient.getReport();
    expect(reportResult.response.status()).toBe(200);
    expect(Array.isArray(reportResult.data?.report)).toBe(true);
  });

  test('validates POST, GET, PUT and cleans up created room via DELETE', async ({
    adminSession,
  }) => {
    const roomClient = new RoomClient(adminSession.request, adminSession.token);
    const uniqueRoomNumber = String(700 + Math.floor(Math.random() * 250));
    let createdRoomId: number | undefined;

    try {
      const created = await roomClient.createRoom({
        roomName: uniqueRoomNumber,
        type: 'Single',
        accessible: true,
        features: ['WiFi', 'TV'],
        roomPrice: 135,
      });

      expect(created.response.status()).toBe(201);
      expect(created.data?.roomName).toBe(uniqueRoomNumber);
      createdRoomId = created.data?.roomid;
      expect(createdRoomId).toBeDefined();

      if (createdRoomId === undefined) {
        throw new Error('Expected created roomid to be defined');
      }

      const fetched = await roomClient.getRoomById(createdRoomId);
      expect(fetched.response.status()).toBe(200);
      expect(fetched.data?.roomid).toBe(createdRoomId);

      const updated = await roomClient.updateRoom(createdRoomId, {
        roomid: createdRoomId,
        roomName: uniqueRoomNumber,
        type: 'Double',
        accessible: true,
        features: ['WiFi', 'TV'],
        roomPrice: 165,
      });
      expect(updated.response.status()).toBe(202);
      expect(updated.data?.type).toBe('Double');
      expect(updated.data?.roomPrice).toBe(165);
    } finally {
      if (createdRoomId !== undefined) {
        const deleted = await roomClient.deleteRoom(createdRoomId);
        expect([200, 202]).toContain(deleted.status());
      }
    }
  });

  test('returns 403 and null data without ZodError when creating room without token', async ({
    anonymousRequest,
  }) => {
    const roomClient = new RoomClient(anonymousRequest);
    const result = await roomClient.createRoom({
      roomName: '998',
      type: 'Single',
      accessible: true,
      features: ['WiFi'],
      roomPrice: 100,
    });

    expect(result.response.status()).toBe(403);
    expect(result.data).toBeNull();
  });

  test('throws ZodError with field path when 200 response violates schema', async ({
    anonymousRequest,
  }) => {
    const roomClient = new RoomClient(anonymousRequest);
    const malformedResponse = {
      status: () => 200,
      text: () =>
        Promise.resolve(
          JSON.stringify({
            rooms: [
              {
                roomid: 'invalid-id',
                roomName: '101',
                type: 'Single',
                accessible: true,
                features: ['WiFi'],
                roomPrice: 100,
              },
            ],
          }),
        ),
    } as unknown as APIResponse;

    const originalGet = anonymousRequest.get.bind(anonymousRequest);
    anonymousRequest.get = () => Promise.resolve(malformedResponse);

    try {
      let caught: unknown;
      try {
        await roomClient.getRooms();
      } catch (error) {
        caught = error;
      }

      expect(caught).toBeInstanceOf(ZodError);
      const zodError = caught as ZodError;
      expect(zodError.issues[0]?.path).toEqual(['rooms', 0, 'roomid']);
    } finally {
      anonymousRequest.get = originalGet;
    }
  });
});
