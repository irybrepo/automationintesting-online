import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  buildBookingPayload,
  buildMessagePayload,
  buildRoomPayload,
  expect,
  test,
} from '@fixtures/index';

const require = createRequire(import.meta.url);
const playwrightCliPath = require.resolve('@playwright/test/cli');

function runTeardownProbe(probeSpecPath: string): string {
  const probeOutputDir = mkdtempSync(join(tmpdir(), 'pw-probe-output-'));

  try {
    execFileSync(
      process.execPath,
      [
        playwrightCliPath,
        'test',
        probeSpecPath,
        '--reporter=line',
        '--workers=1',
        '--retries=0',
        `--output=${probeOutputDir}`,
      ],
      {
        encoding: 'utf8',
        stdio: 'pipe',
        env: { ...process.env, PW_PROBE: '1' },
      },
    );
    return '';
  } catch (error) {
    const execError = error as NodeJS.ErrnoException & { stdout?: string; stderr?: string };
    if (execError.code) {
      throw error;
    }
    return `${execError.stdout ?? ''}\n${execError.stderr ?? ''}`;
  } finally {
    rmSync(probeOutputDir, { recursive: true, force: true });
  }
}

test.describe('Faker data factories and isolated API fixtures', () => {
  test('builds valid typed payloads and allows negative overrides from Faker factories', () => {
    const room = buildRoomPayload({
      workerIndex: 2,
      overrides: { roomPrice: 250, type: 'Suite' },
    });
    expect(room.roomName.startsWith('3')).toBe(true);
    expect(room.roomPrice).toBe(250);
    expect(room.type).toBe('Suite');

    const booking = buildBookingPayload({
      roomId: 42,
      overrides: { firstname: 'Alice' },
    });
    expect(booking.roomid).toBe(42);
    expect(booking.firstname).toBe('Alice');
    expect(booking.bookingdates.checkout > booking.bookingdates.checkin).toBe(true);

    const negativeBooking = buildBookingPayload({
      roomId: 42,
      overrides: { firstname: 'Al' },
    });
    expect(negativeBooking.firstname).toBe('Al');

    const message = buildMessagePayload({ subject: 'Custom subject' });
    expect(message.subject).toBe('Custom subject');
    expect(message.phone).toHaveLength(11);
  });

  test('provisions isolated room via testRoom fixture and removes it after test', async ({
    testRoom,
    roomClient,
  }) => {
    const fetched = await roomClient.getRoomById(testRoom.roomid);
    expect(fetched.response.status()).toBe(200);
    expect(fetched.data?.roomName).toBe(testRoom.roomName);
  });

  test('provisions isolated room and booking via testBooking fixture across parallel workers', async ({
    testBooking,
    bookingClient,
    roomClient,
  }) => {
    const fetchedBooking = await bookingClient.getBookingById(testBooking.booking.bookingid);
    expect(fetchedBooking.response.status()).toBe(200);
    expect(fetchedBooking.data?.roomid).toBe(testBooking.room.roomid);

    const fetchedRoom = await roomClient.getRoomById(testBooking.room.roomid);
    expect(fetchedRoom.response.status()).toBe(200);
  });

  test('handles already-deleted room gracefully during teardown without failing', async ({
    testRoom,
    roomClient,
  }) => {
    const manualDelete = await roomClient.deleteRoom(testRoom.roomid);
    expect(manualDelete.status()).toBe(202);
  });

  test('cleans up both booking and parent room when test fails mid-execution', async ({
    bookingClient,
    roomClient,
  }) => {
    const combinedOutput = runTeardownProbe('tests/framework/teardown-probe.spec.ts');

    const match = combinedOutput.match(/PROBE_IDS:(\{"roomId":\d+,"bookingId":\d+\})/);
    expect(match).not.toBeNull();
    const ids = JSON.parse(String(match?.[1])) as { roomId: number; bookingId: number };

    const bookingAfterFailure = await bookingClient.getBookingById(ids.bookingId);
    expect(bookingAfterFailure.response.status()).toBe(404);

    const roomsAfterFailure = await roomClient.getRooms();
    expect(roomsAfterFailure.response.status()).toBe(200);
    expect(roomsAfterFailure.data?.rooms.some((room) => room.roomid === ids.roomId)).toBe(false);
  });
});
