import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { ZodError } from 'zod';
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

test.describe('API Zod schemas', () => {
  test('parses valid captured payloads across all six modules', () => {
    const authSample = loadSample('auth.sample.json') as {
      loginRequest: unknown;
      tokenPayload: unknown;
    };
    expect(loginRequestSchema.parse(authSample.loginRequest)).toEqual(authSample.loginRequest);
    expect(tokenPayloadSchema.parse(authSample.tokenPayload)).toEqual(authSample.tokenPayload);

    const roomSample = loadSample('room.sample.json');
    expect(roomsListSchema.parse(roomSample)).toEqual(roomSample);

    const bookingSample = loadSample('booking.sample.json');
    expect(bookingsListSchema.parse(bookingSample)).toEqual(bookingSample);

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

    const reportSample = loadSample('report.sample.json');
    expect(reportListSchema.parse(reportSample)).toEqual(reportSample);

    const brandingSample = loadSample('branding.sample.json');
    expect(brandingSchema.parse(brandingSample)).toEqual(brandingSample);
  });

  test('throws ZodError with exact field path on malformed payloads', () => {
    let caughtError: unknown;
    try {
      roomsListSchema.parse({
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
    } catch (error) {
      caughtError = error;
    }

    expect(caughtError).toBeInstanceOf(ZodError);
    const zodError = caughtError as ZodError;
    expect(zodError.issues[0]?.path).toEqual(['rooms', 0, 'roomid']);
  });
});
