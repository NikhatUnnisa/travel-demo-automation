import { config } from '../../src/config';
import { buildRoom, guest, stay } from '../../src/data/testData';
import type { Room } from '../../src/api/HotelApi';
import { test, expect } from '../../src/fixtures/test';

test.describe('Hotel API', () => {
  test('API-01 lists rooms, including a new one @smoke', async ({ guestApi, room }) => {
    const response = await guestApi.getRooms();
    expect(response.status()).toBe(200);
    const { rooms } = (await response.json()) as { rooms: Room[] };
    expect(rooms).toContainEqual(expect.objectContaining({ roomid: room.roomid, roomName: room.roomName, roomPrice: 120 }));
  });

  test('API-02 rejects a login with a wrong password', async ({ guestApi }) => {
    expect((await guestApi.login(config.hotel.username, 'wrong-password')).status()).toBe(403);
  });

  test('API-03 creates a booking @smoke', async ({ guestApi, room }) => {
    const response = await guestApi.createBooking(room.roomid, guest, stay);
    expect(response.status()).toBe(201);
    expect((await response.json()).booking).toMatchObject({ roomid: room.roomid, firstname: guest.firstname, bookingdates: stay });
  });

  test('API-04 rejects a booking for dates that are taken', async ({ guestApi, room }) => {
    expect((await guestApi.createBooking(room.roomid, guest, stay)).status()).toBe(201);
    expect((await guestApi.createBooking(room.roomid, guest, stay)).status()).toBe(409);
  });

  test('API-05 rejects a check-out before the check-in', async ({ guestApi, room }) => {
    const reversed = { checkin: stay.checkout, checkout: stay.checkin };
    expect((await guestApi.createBooking(room.roomid, guest, reversed)).status()).toBe(409);
  });

  test('API-06 rejects a booking with invalid guest details', async ({ guestApi, room }) => {
    const invalid = { firstname: '', lastname: 'Guest', email: 'not-an-email', phone: '1' };
    expect((await guestApi.createBooking(room.roomid, invalid, stay)).status()).toBe(400);
  });

  test('API-07 does not let a guest create a room or read bookings', async ({ guestApi, room }) => {
    expect((await guestApi.createRoom(buildRoom())).status()).toBe(403);
    expect((await guestApi.getBookings(room.roomid)).status()).toBe(403);
  });

  test('API-08 deletes a booking', async ({ guestApi, adminApi, room }) => {
    const { bookingid } = await (await guestApi.createBooking(room.roomid, guest, stay)).json();
    expect((await adminApi.deleteBooking(bookingid)).status()).toBe(202);
    expect(await (await adminApi.getBookings(room.roomid)).json()).toEqual({ bookings: [] });
  });

  test('API-09 rejects a blank contact message', async ({ guestApi }) => {
    const blank = { name: '', email: '', phone: '', subject: '', description: '' };
    expect((await guestApi.sendMessage(blank)).status()).toBe(400);
  });
});
