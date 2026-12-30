import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  buildBookingPayload,
  buildMessagePayload,
  buildRoomPayload,
  expect,
  test,
} from '@fixtures/index';

test.describe('Faker data factories and isolated API fixtures', () => {
  test('builds valid typed payloads with overrides from Faker factories', () => {
    const room = buildRoomPayload({
      workerIndex: 2,
      overrides: { roomPrice: 250, type: 'Suite' },
    });
    expect(room.roomName.startsWith('3')).toBe(true);
    expect(room.roomPrice).toBe(250);
    expect(room.type).toBe('Suite');

    const booking = buildBookingPayload({
      roomId: 42,
      workerIndex: 1,
      overrides: { firstname: 'Alice' },
    });
    expect(booking.roomid).toBe(42);
    expect(booking.firstname).toBe('Alice');
    expect(booking.bookingdates.checkout > booking.bookingdates.checkin).toBe(true);

    const message = buildMessagePayload({ subject: 'Custom subject' });
    expect(message.subject).toBe('Custom subject');
    expect(message.phone.length).toBe(11);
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

  test('executes child booking teardown before parent room teardown when test fails mid-execution', async ({
    bookingClient,
    roomClient,
  }) => {
    const tempDir = mkdtempSync(join(tmpdir(), 'pw-teardown-probe-'));
    const probeSpecPath = join(tempDir, 'failing-booking.spec.ts');
    const fixturesImportPath = join(process.cwd(), 'fixtures', 'index.ts');

    const probeSource = `
      import { expect, test } from '${fixturesImportPath.replace(/\\/g, '/')}';

      test('intentional mid-test failure to verify teardown', async ({ testBooking }) => {
        console.log('PROBE_IDS:' + JSON.stringify({
          roomId: testBooking.room.roomid,
          bookingId: testBooking.booking.bookingid,
        }));
        expect(1).toBe(2);
      });
    `;

    writeFileSync(probeSpecPath, probeSource, 'utf8');

    let combinedOutput = '';
    try {
      execFileSync('npx', ['playwright', 'test', probeSpecPath, '--reporter=line', '--workers=1'], {
        encoding: 'utf8',
        stdio: 'pipe',
      });
    } catch (error) {
      const execError = error as { stdout?: string; stderr?: string };
      combinedOutput = `${execError.stdout ?? ''}\n${execError.stderr ?? ''}`;
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }

    const match = combinedOutput.match(/PROBE_IDS:(\{"roomId":\d+,"bookingId":\d+\})/);
    expect(match).not.toBeNull();
    const ids = JSON.parse(String(match?.[1])) as { roomId: number; bookingId: number };

    const bookingAfterFailure = await bookingClient.getBookingById(ids.bookingId);
    expect(bookingAfterFailure.response.status()).toBe(404);

    const roomAfterFailure = await roomClient.getRoomById(ids.roomId);
    expect(roomAfterFailure.response.status()).toBe(404);
  });
});
