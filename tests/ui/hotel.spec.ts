import { randomUUID } from 'node:crypto';
import { buildGuest, guest, randomStay, stay } from '../../src/data/testData';
import { test, expect, knownBug } from '../../src/fixtures/test';

test.describe('Hotel booking', () => {
  test('HTL-01 books a room from search to confirmation @smoke', async ({ hotelHome, reservationPage, adminApi }) => {
    const dates = randomStay();
    const newGuest = buildGuest();
    await hotelHome.open();
    await hotelHome.searchDates(dates);
    const roomId = await hotelHome.firstAvailableRoomId(dates);
    try {
      await hotelHome.roomLink(roomId, dates).click();
      await expect(reservationPage.openForm).toBeVisible();
      await reservationPage.reserve(newGuest);
      await expect(reservationPage.confirmed).toBeVisible();
      await expect(reservationPage.body).toContainText(dates.checkin);
      await expect(reservationPage.body).toContainText(dates.checkout);

      const { bookings } = await (await adminApi.getBookings(roomId)).json();
      expect(bookings).toContainEqual(expect.objectContaining({ lastname: newGuest.lastname, bookingdates: dates }));
    } finally {
      await adminApi.deleteBookingsOf(roomId, newGuest.lastname);
    }
  });

  test('HTL-02 calculates the total price', async ({ reservationPage, room }) => {
    await reservationPage.open(room.roomid, stay);
    const nights = 2;
    const fees = 25 + 15; // cleaning and service
    await expect(reservationPage.body).toContainText(`£${room.roomPrice} x ${nights} nights`);
    await expect(reservationPage.body).toContainText(new RegExp(`Total\\s*£${room.roomPrice * nights + fees}`));
  });

  test('HTL-03 hides a booked room for the same dates', async ({ hotelHome, guestApi, adminApi }) => {
    const dates = randomStay();
    const newGuest = buildGuest();
    await hotelHome.open();
    await hotelHome.searchDates(dates);
    const roomId = await hotelHome.firstAvailableRoomId(dates);
    try {
      expect((await guestApi.createBooking(roomId, newGuest, dates)).status()).toBe(201);
      await hotelHome.open();
      await hotelHome.searchDates(dates);
      await expect(hotelHome.availableRooms(dates)).not.toHaveCount(0);
      await expect(hotelHome.roomLink(roomId, dates)).toHaveCount(0);
    } finally {
      await adminApi.deleteBookingsOf(roomId, newGuest.lastname);
    }
  });

  test('HTL-04 shows errors when guest details are blank', async ({ reservationPage, room }) => {
    await reservationPage.open(room.roomid, stay);
    await reservationPage.reserve({ firstname: '', lastname: '', email: '', phone: '' });
    await expect(reservationPage.errors).toContainText('Firstname should not be blank');
    await expect(reservationPage.errors).toContainText('Lastname should not be blank');
    await expect(reservationPage.confirmed).toBeHidden();
  });

  test('HTL-05 rejects a phone number that is too short', async ({ reservationPage, room }) => {
    await reservationPage.open(room.roomid, stay);
    await reservationPage.reserve({ ...guest, phone: '123' });
    await expect(reservationPage.errors).toContainText('size must be between 11 and 21');
    await expect(reservationPage.confirmed).toBeHidden();
  });

  test('HTL-06 cancel closes the guest form', async ({ reservationPage, room }) => {
    await reservationPage.open(room.roomid, stay);
    await reservationPage.openForm.click();
    await expect(reservationPage.firstname).toBeVisible();
    await reservationPage.cancel.click();
    await expect(reservationPage.firstname).toBeHidden();
  });

  test('HTL-07 explains that a room is already booked', async ({ reservationPage, room, guestApi }) => {
    expect((await guestApi.createBooking(room.roomid, guest, stay)).status()).toBe(201);
    await reservationPage.open(room.roomid, stay);
    await reservationPage.reserve(guest);
    await expect(reservationPage.crashed.or(reservationPage.errors)).toBeVisible();
    knownBug('BUG-05: booking a taken room crashes the page instead of showing a message');
    await expect(reservationPage.errors).toBeVisible({ timeout: 1_000 });
  });
});

test.describe('Hotel contact form', () => {
  test('HTL-08 sends a message', async ({ hotelHome, adminApi }) => {
    const subject = `Automated test ${randomUUID()}`;
    await hotelHome.open();
    await hotelHome.sendMessage({
      name: 'Test Guest',
      email: guest.email,
      phone: guest.phone,
      subject,
      description: 'Sent by an automated test. Please ignore.',
    });
    await expect(hotelHome.messageSent('Test Guest')).toBeVisible();
    await adminApi.deleteMessagesWithSubject(subject);
  });

  test('HTL-09 shows errors when the form is blank', async ({ hotelHome }) => {
    await hotelHome.open();
    await hotelHome.submitMessage.click();
    for (const field of ['Name', 'Email', 'Phone', 'Subject', 'Message']) {
      await expect(hotelHome.contactErrors).toContainText(`${field} may not be blank`);
    }
  });
});
