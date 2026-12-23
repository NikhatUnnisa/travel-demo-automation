import { buildRoom, guest, stay } from '../../src/data/testData';
import { test, expect, knownBug } from '../../src/fixtures/test';

test.describe('Hotel API booking rules', () => {
  test('API-10 rejects a room with a price of 0', async ({ adminApi }) => {
    const response = await adminApi.createRoom(buildRoom({ roomPrice: 0 }));
    expect(response.status()).toBe(400);
  });

  test('API-11 rejects a room with a blank name', async ({ adminApi }) => {
    const response = await adminApi.createRoom(buildRoom({ roomName: '' }));
    expect(response.status()).toBe(400);
  });

  test('API-12 rejects a booking for a room that does not exist', async ({ guestApi, adminApi }) => {
    const response = await guestApi.createBooking(999999999, guest, stay);
    let bookingId: number | undefined;
    try {
      const status = response.status();
      if (status === 201) bookingId = (await response.json()).booking?.bookingid;
      knownBug('BUG-06: a booking for a room that does not exist is accepted (201)');
      expect([400, 404]).toContain(status);
    } finally {
      if (bookingId !== undefined) await adminApi.deleteBooking(bookingId);
    }
  });

  test('API-13 does not let a guest delete a booking', async ({ guestApi, adminApi, room }) => {
    const created = await guestApi.createBooking(room.roomid, guest, stay);
    const { bookingid } = await created.json();
    try {
      const response = await guestApi.deleteBooking(bookingid);
      expect(response.status()).toBe(403);
    } finally {
      await adminApi.deleteBooking(bookingid).catch(() => {});
    }
  });
});
