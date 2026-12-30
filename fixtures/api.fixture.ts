import {
  BookingClient,
  BrandingClient,
  MessageClient,
  ReportClient,
  RoomClient,
} from '@api/clients';
import { expect, test as base } from '@fixtures/api-context.fixture';
import { buildBookingPayload, buildRoomPayload } from '@fixtures/factories';
import { type Booking, type Room, createBookingResponseSchema, roomSchema } from '@schemas/index';

export interface ProvisionedBooking {
  room: Room;
  booking: Booking;
}

export interface ApiServiceFixtures {
  roomClient: RoomClient;
  publicRoomClient: RoomClient;
  bookingClient: BookingClient;
  publicBookingClient: BookingClient;
  messageClient: MessageClient;
  publicMessageClient: MessageClient;
  reportClient: ReportClient;
  brandingClient: BrandingClient;
  publicBrandingClient: BrandingClient;
  testRoom: Room;
  testBooking: ProvisionedBooking;
}

function extractNumericField(rawBody: unknown, key: string): number | undefined {
  if (typeof rawBody === 'object' && rawBody !== null && key in rawBody) {
    const value = (rawBody as Record<string, unknown>)[key];
    return typeof value === 'number' ? value : undefined;
  }
  return undefined;
}

export const test = base.extend<ApiServiceFixtures>({
  roomClient: async ({ adminSession }, use) => {
    await use(new RoomClient(adminSession.request, adminSession.token));
  },

  publicRoomClient: async ({ anonymousRequest }, use) => {
    await use(new RoomClient(anonymousRequest));
  },

  bookingClient: async ({ adminSession }, use) => {
    await use(new BookingClient(adminSession.request, adminSession.token));
  },

  publicBookingClient: async ({ anonymousRequest }, use) => {
    await use(new BookingClient(anonymousRequest));
  },

  messageClient: async ({ adminSession }, use) => {
    await use(new MessageClient(adminSession.request, adminSession.token));
  },

  publicMessageClient: async ({ anonymousRequest }, use) => {
    await use(new MessageClient(anonymousRequest));
  },

  reportClient: async ({ adminSession }, use) => {
    await use(new ReportClient(adminSession.request, adminSession.token));
  },

  brandingClient: async ({ adminSession }, use) => {
    await use(new BrandingClient(adminSession.request, adminSession.token));
  },

  publicBrandingClient: async ({ anonymousRequest }, use) => {
    await use(new BrandingClient(anonymousRequest));
  },

  testRoom: async ({ roomClient }, use, testInfo) => {
    const payload = buildRoomPayload({ workerIndex: testInfo.parallelIndex });
    const response = await roomClient.post('/api/room', { data: payload });

    let rawBody: unknown = null;
    try {
      rawBody = await response.json();
    } catch {
      rawBody = null;
    }
    const rawRoomId = extractNumericField(rawBody, 'roomid');

    try {
      expect(response.status()).toBe(201);
      const createdRoom = roomSchema.parse(rawBody);
      await use(createdRoom);
    } finally {
      if (rawRoomId !== undefined) {
        const deleteResponse = await roomClient.deleteRoom(rawRoomId);
        expect([200, 202, 404]).toContain(deleteResponse.status());
      }
    }
  },

  testBooking: async ({ testRoom, publicBookingClient, bookingClient }, use) => {
    const payload = buildBookingPayload({ roomId: testRoom.roomid });
    const response = await publicBookingClient.post('/api/booking', { data: payload });

    let rawBody: unknown = null;
    try {
      rawBody = await response.json();
    } catch {
      rawBody = null;
    }
    const rawBookingId = extractNumericField(rawBody, 'bookingid');

    try {
      expect(response.status()).toBe(201);
      const parsed = createBookingResponseSchema.parse(rawBody);
      await use({ room: testRoom, booking: parsed.booking });
    } finally {
      if (rawBookingId !== undefined) {
        const deleteResponse = await bookingClient.deleteBooking(rawBookingId);
        expect([200, 202, 404]).toContain(deleteResponse.status());
      }
    }
  },
});

export { expect };
