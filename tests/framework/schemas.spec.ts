import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { ZodError, type ZodType } from 'zod';
import {
  bookingsListSchema,
  brandingSchema,
  loginRequestSchema,
  messageDetailSchema,
  messagesListSchema,
  reportListSchema,
  roomsListSchema,
  tokenPayloadSchema,
} from '@schemas/index';

const currentDir = dirname(fileURLToPath(import.meta.url));

function loadSample(fileName: string): unknown {
  const filePath = join(currentDir, 'samples', fileName);
  return JSON.parse(readFileSync(filePath, 'utf-8')) as unknown;
}

function captureZodError(schema: ZodType, payload: unknown): ZodError {
  try {
    schema.parse(payload);
  } catch (error) {
    expect(error).toBeInstanceOf(ZodError);
    return error as ZodError;
  }
  throw new Error('Expected schema validation to throw ZodError');
}

test.describe('API Zod schemas - valid captured payloads', () => {
  test('parses auth module payloads', () => {
    const authSample = loadSample('auth.sample.json') as {
      loginRequest: unknown;
      tokenPayload: unknown;
    };
    expect(loginRequestSchema.parse(authSample.loginRequest)).toEqual(authSample.loginRequest);
    expect(tokenPayloadSchema.parse(authSample.tokenPayload)).toEqual(authSample.tokenPayload);
  });

  test('parses room list payload', () => {
    const roomSample = loadSample('room.sample.json');
    expect(roomsListSchema.parse(roomSample)).toEqual(roomSample);
  });

  test('parses booking list payload', () => {
    const bookingSample = loadSample('booking.sample.json');
    expect(bookingsListSchema.parse(bookingSample)).toEqual(bookingSample);
  });

  test('parses message list and detail payloads', () => {
    const messageSample = loadSample('message.sample.json') as {
      messagesList: unknown;
      messageDetail: unknown;
    };
    expect(messagesListSchema.parse(messageSample.messagesList)).toEqual(
      messageSample.messagesList,
    );
    expect(messageDetailSchema.parse(messageSample.messageDetail)).toEqual(
      messageSample.messageDetail,
    );
  });

  test('parses report list payload', () => {
    const reportSample = loadSample('report.sample.json');
    expect(reportListSchema.parse(reportSample)).toEqual(reportSample);
  });

  test('parses branding configuration payload', () => {
    const brandingSample = loadSample('branding.sample.json');
    expect(brandingSchema.parse(brandingSample)).toEqual(brandingSample);
  });
});

test.describe('API Zod schemas - malformed payloads', () => {
  test('throws ZodError with field path on wrong field type', () => {
    const error = captureZodError(roomsListSchema, {
      rooms: [
        {
          roomid: 'not-a-number',
          roomName: '101',
          type: 'Single',
          accessible: true,
          features: ['WiFi'],
          roomPrice: 100,
        },
      ],
    });
    expect(error.issues[0]?.path).toEqual(['rooms', 0, 'roomid']);
  });

  test('throws ZodError with field path on missing required field', () => {
    const error = captureZodError(messageDetailSchema, {
      messageid: 1,
      name: 'Guest User',
      email: 'guest@example.com',
      phone: '01234567890',
      subject: 'Question',
    });
    expect(error.issues[0]?.path).toEqual(['description']);
  });

  test('throws ZodError with field path on impossible calendar date', () => {
    const error = captureZodError(bookingsListSchema, {
      bookings: [
        {
          bookingid: 1,
          roomid: 1,
          firstname: 'Guest',
          lastname: 'User',
          depositpaid: true,
          bookingdates: {
            checkin: '2026-99-99',
            checkout: '2026-02-05',
          },
        },
      ],
    });
    expect(error.issues[0]?.path).toEqual(['bookings', 0, 'bookingdates', 'checkin']);
  });
});
