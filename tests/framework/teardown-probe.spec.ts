import { expect, test } from '@fixtures/index';

// eslint-disable-next-line playwright/no-skipped-test -- Probe spec runs only when PW_PROBE=1 is set by parent teardown test
test.skip(!process.env.PW_PROBE, 'Runs only as child teardown probe');

test('intentional mid-test failure to verify cascade teardown', async ({ testBooking }) => {
  console.log(
    'PROBE_IDS:' +
      JSON.stringify({
        roomId: testBooking.room.roomid,
        bookingId: testBooking.booking.bookingid,
      }),
  );
  expect(1).toBe(2);
});
