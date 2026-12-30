import { faker } from '@faker-js/faker';
import { type BookingPayload, bookingPayloadSchema } from '@schemas/index';

export interface BookingFactoryOptions {
  roomId: number;
  workerIndex?: number;
  overrides?: Partial<BookingPayload>;
}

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
  const workerOffset = (options.workerIndex ?? 0) * 60;
  const randomOffset = faker.number.int({ min: 1, max: 45 });
  const nights = faker.number.int({ min: 1, max: 5 });

  const checkinDate = new Date(Date.UTC(2028, 0, 1 + workerOffset + randomOffset));
  const checkoutDate = new Date(checkinDate.getTime() + nights * 24 * 60 * 60 * 1000);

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
