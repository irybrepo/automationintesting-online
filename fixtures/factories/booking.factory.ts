import { faker } from '@faker-js/faker';
import { type BookingPayload, bookingPayloadSchema } from '@schemas/index';

export interface BookingFactoryOptions {
  roomId: number;
  overrides?: Partial<BookingPayload>;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function generateValidName(minLength: number, maxLength: number): string {
  const raw = faker.person.firstName().replace(/[^a-zA-Z]/g, '');
  if (raw.length >= minLength && raw.length <= maxLength) {
    return raw;
  }
  return faker.string.alpha({ length: { min: minLength, max: Math.min(maxLength, 10) } });
}

export function buildBookingPayload(options: BookingFactoryOptions): BookingPayload {
  const daysAhead = faker.number.int({ min: 7, max: 180 });
  const nights = faker.number.int({ min: 1, max: 5 });

  const now = new Date();
  const todayUtcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const checkinDate = new Date(todayUtcMs + daysAhead * MS_PER_DAY);
  const checkoutDate = new Date(checkinDate.getTime() + nights * MS_PER_DAY);

  const payload: BookingPayload = {
    roomid: options.roomId,
    firstname: generateValidName(3, 18),
    lastname: generateValidName(3, 30),
    depositpaid: faker.datatype.boolean(),
    bookingdates: {
      checkin: formatIsoDate(checkinDate),
      checkout: formatIsoDate(checkoutDate),
    },
    ...options.overrides,
  };

  return bookingPayloadSchema.parse(payload);
}
