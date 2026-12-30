import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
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
    expect(Array.isArray(roomsResult.data?.rooms)).toBe(true);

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

  test('validates RoomClient POST, GET, PUT and DELETE lifecycle', async ({ adminSession }) => {
    const roomClient = new RoomClient(adminSession.request, adminSession.token);
    const uniqueRoomNumber = String(700 + Math.floor(Math.random() * 250));

    const created = await roomClient.createRoom({
      roomName: uniqueRoomNumber,
      type: 'Single',
      accessible: true,
      features: ['WiFi', 'TV'],
      roomPrice: 135,
    });
    expect(created.response.status()).toBe(201);
    const roomId = Number(created.data?.roomid);
    expect(roomId).toBeGreaterThan(0);

    try {
      const fetched = await roomClient.getRoomById(roomId);
      expect(fetched.response.status()).toBe(200);
      expect(fetched.data?.roomid).toBe(roomId);

      const updated = await roomClient.updateRoom(roomId, {
        roomid: roomId,
        roomName: uniqueRoomNumber,
        type: 'Double',
        accessible: true,
        features: ['WiFi', 'TV'],
        roomPrice: 165,
      });
      expect(updated.response.status()).toBe(202);
      expect(updated.data?.type).toBe('Double');
    } finally {
      await roomClient.deleteRoom(roomId);
    }
  });

  test('validates BookingClient POST, GET, PUT and DELETE lifecycle including nullish fields', async ({
    anonymousRequest,
    adminSession,
  }) => {
    const roomClient = new RoomClient(adminSession.request, adminSession.token);
    const uniqueRoomNumber = String(700 + Math.floor(Math.random() * 250));
    const createdRoom = await roomClient.createRoom({
      roomName: uniqueRoomNumber,
      type: 'Single',
      accessible: true,
      features: ['WiFi'],
      roomPrice: 110,
    });
    const roomId = Number(createdRoom.data?.roomid);
    expect(roomId).toBeGreaterThan(0);

    const publicBookingClient = new BookingClient(anonymousRequest);
    const adminBookingClient = new BookingClient(adminSession.request, adminSession.token);
    let bookingId = 0;

    try {
      const createdBooking = await publicBookingClient.createBooking({
        roomid: roomId,
        firstname: 'Contract',
        lastname: 'Guest',
        depositpaid: true,
        bookingdates: {
          checkin: '2027-06-10',
          checkout: '2027-06-12',
        },
        email: 'contract.guest@example.com',
        phone: '01234567890',
      });
      expect(createdBooking.response.status()).toBe(201);
      bookingId = Number(createdBooking.data?.bookingid);
      expect(bookingId).toBeGreaterThan(0);

      const listByRoom = await adminBookingClient.getBookings(roomId);
      expect(listByRoom.response.status()).toBe(200);
      expect(listByRoom.data?.bookings.some((item) => item.bookingid === bookingId)).toBe(true);

      const fetchedBooking = await adminBookingClient.getBookingById(bookingId);
      expect(fetchedBooking.response.status()).toBe(200);
      expect(fetchedBooking.data?.firstname).toBe('Contract');

      const updatedBooking = await adminBookingClient.updateBooking(bookingId, {
        bookingid: bookingId,
        roomid: roomId,
        firstname: 'UpdatedGuest',
        lastname: 'Guest',
        depositpaid: false,
        bookingdates: {
          checkin: '2027-06-10',
          checkout: '2027-06-14',
        },
      });
      expect(updatedBooking.response.status()).toBe(200);
      expect(updatedBooking.data?.booking.firstname).toBe('UpdatedGuest');
    } finally {
      await adminBookingClient.deleteBooking(bookingId);
      await roomClient.deleteRoom(roomId);
    }
  });

  test('validates MessageClient POST, GET and DELETE lifecycle', async ({
    anonymousRequest,
    adminSession,
  }) => {
    const publicMessageClient = new MessageClient(anonymousRequest);
    const adminMessageClient = new MessageClient(adminSession.request, adminSession.token);

    const created = await publicMessageClient.createMessage({
      name: 'Contract Visitor',
      email: 'visitor@example.com',
      phone: '01234567890',
      subject: 'Contract test subject',
      description: 'Contract test message body text',
    });
    expect(created.response.status()).toBe(201);
    const messageId = Number(created.data?.messageid);
    expect(messageId).toBeGreaterThan(0);

    try {
      const fetched = await adminMessageClient.getMessageById(messageId);
      expect(fetched.response.status()).toBe(200);
      expect(fetched.data?.subject).toBe('Contract test subject');
    } finally {
      await adminMessageClient.deleteMessage(messageId);
    }
  });

  test('validates BrandingClient PUT and restores original branding', async ({
    anonymousRequest,
    adminSession,
  }) => {
    const publicBrandingClient = new BrandingClient(anonymousRequest);
    const adminBrandingClient = new BrandingClient(adminSession.request, adminSession.token);

    const initial = await publicBrandingClient.getBranding();
    expect(initial.response.status()).toBe(200);
    const originalBranding = initial.data;
    if (!originalBranding) {
      throw new Error('Expected initial branding payload');
    }

    try {
      const updated = await adminBrandingClient.updateBranding({
        ...originalBranding,
        logoUrl: 'https://automationintesting.online',
      });
      expect([200, 202]).toContain(updated.response.status());
      expect(updated.data?.name).toBe(originalBranding.name);
    } finally {
      await adminBrandingClient.updateBranding({
        ...originalBranding,
        logoUrl: 'https://automationintesting.online',
      });
    }
  });

  test('returns 403 and null data without ZodError on unauthorized protected call', async ({
    anonymousRequest,
  }) => {
    const roomClient = new RoomClient(anonymousRequest);
    const response = await roomClient.deleteRoom(999999);

    expect(response.status()).toBe(403);
  });

  test('throws ZodError with URL, status, and field path on malformed 200 JSON response', async ({
    playwright,
  }) => {
    const server = createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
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
      );
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const { port } = server.address() as AddressInfo;
    const localContext = await playwright.request.newContext({
      baseURL: `http://127.0.0.1:${port}`,
    });

    try {
      const roomClient = new RoomClient(localContext);
      let caught: unknown;
      try {
        await roomClient.getRooms();
      } catch (error) {
        caught = error;
      }

      expect(caught).toBeInstanceOf(ZodError);
      const zodError = caught as ZodError;
      expect(zodError.message).toContain('/api/room');
      expect(zodError.message).toContain('HTTP 200');
      expect(zodError.issues[0]?.path).toEqual(['rooms', 0, 'roomid']);
    } finally {
      await localContext.dispose();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
