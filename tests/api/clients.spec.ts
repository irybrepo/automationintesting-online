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

  test('validates RoomClient POST, GET, PUT and DELETE lifecycle', async ({
    adminSession,
  }, testInfo) => {
    const roomClient = new RoomClient(adminSession.request, adminSession.token);
    const uniqueRoomNumber = String(
      700 + testInfo.parallelIndex * 100 + Math.floor(Math.random() * 90),
    );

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
      const deleted = await roomClient.deleteRoom(roomId);
      expect(deleted.status()).toBe(202);
    }
  });

  test('validates BookingClient POST, GET, PUT and DELETE lifecycle without side-effect messages', async ({
    anonymousRequest,
    adminSession,
  }, testInfo) => {
    const roomClient = new RoomClient(adminSession.request, adminSession.token);
    const uniqueRoomNumber = String(
      700 + testInfo.parallelIndex * 100 + Math.floor(Math.random() * 90),
    );
    const createdRoom = await roomClient.createRoom({
      roomName: uniqueRoomNumber,
      type: 'Single',
      accessible: true,
      features: ['WiFi'],
      roomPrice: 110,
    });
    const roomId = Number(createdRoom.data?.roomid);
    expect(roomId).toBeGreaterThan(0);

    try {
      const publicBookingClient = new BookingClient(anonymousRequest);
      const adminBookingClient = new BookingClient(adminSession.request, adminSession.token);

      const createdBooking = await publicBookingClient.createBooking({
        roomid: roomId,
        firstname: 'Contract',
        lastname: 'Guest',
        depositpaid: true,
        bookingdates: {
          checkin: '2027-06-10',
          checkout: '2027-06-12',
        },
      });
      expect(createdBooking.response.status()).toBe(201);
      const bookingId = Number(createdBooking.data?.bookingid);
      expect(bookingId).toBeGreaterThan(0);

      try {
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
        const deletedBooking = await adminBookingClient.deleteBooking(bookingId);
        expect(deletedBooking.status()).toBe(202);
      }
    } finally {
      const deletedRoom = await roomClient.deleteRoom(roomId);
      expect(deletedRoom.status()).toBe(202);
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
      const deleted = await adminMessageClient.deleteMessage(messageId);
      expect(deleted.status()).toBe(202);
    }
  });

  test('validates BrandingClient updateBranding against isolated local server', async ({
    playwright,
  }) => {
    const sampleBranding = {
      name: 'Shady Meadows B&B',
      map: { latitude: 52.6351204, longitude: 1.2733774 },
      logoUrl: 'https://automationintesting.online',
      description: 'Welcome to Shady Meadows, a delightful Bed & Breakfast.',
      directions: 'Follow the signs to Newingtonfordburyshire.',
      contact: {
        name: 'Shady Meadows B&B',
        phone: '012345678901',
        email: 'fake@fakeemail.com',
      },
      address: {
        line1: 'The Old Farmhouse',
        line2: 'Shady Street',
        postTown: 'Newfordburyshire',
        county: 'Dilbery',
        postCode: 'NE1 410S',
      },
    };

    const server = createServer((_req, res) => {
      res.writeHead(202, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(sampleBranding));
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const { port } = server.address() as AddressInfo;
    const localContext = await playwright.request.newContext({
      baseURL: `http://127.0.0.1:${port}`,
    });

    try {
      const brandingClient = new BrandingClient(localContext, 'local-test-token');
      const updated = await brandingClient.updateBranding(sampleBranding);
      expect(updated.response.status()).toBe(202);
      expect(updated.data).toEqual(sampleBranding);
    } finally {
      await localContext.dispose();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  test('returns 403 without ZodError on unauthorized protected call', async ({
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
