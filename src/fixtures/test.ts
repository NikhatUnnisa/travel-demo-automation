import { test as base, expect } from '@playwright/test';
import { HotelApi, type Room } from '../api/HotelApi';
import { config } from '../config';
import { buildRoom } from '../data/testData';
import { FlightLoginPage, FlightPaymentPage, FlightSearchPage, PassengerPage } from '../pages/FlightPages';
import { AdminPage, HotelHomePage, ReservationPage } from '../pages/HotelPages';

interface Fixtures {
  /** Hotel API without a login. */
  guestApi: HotelApi;
  /** Hotel API logged in as admin. */
  adminApi: HotelApi;
  /** A new hotel room for this test only. The room and its bookings are deleted afterwards. */
  room: Room;
  flightLogin: FlightLoginPage;
  /** The flight search page, already logged in. */
  flightSearch: FlightSearchPage;
  passengerPage: PassengerPage;
  flightPayment: FlightPaymentPage;
  hotelHome: HotelHomePage;
  reservationPage: ReservationPage;
  adminPage: AdminPage;
}

export const test = base.extend<Fixtures>({
  guestApi: async ({ request }, use) => use(new HotelApi(request, config.hotel.url)),
  adminApi: async ({ playwright }, use) => {
    const context = await playwright.request.newContext();
    const api = new HotelApi(context, config.hotel.url);
    const login = await api.login(config.hotel.username, config.hotel.password);
    expect(login.status(), 'admin login works').toBe(200);
    await use(api);
    await context.dispose();
  },
  room: async ({ adminApi }, use) => {
    const response = await adminApi.createRoom(buildRoom());
    expect(response.status(), 'test room is created').toBe(201);
    const room = (await response.json()) as Room;
    await use(room);
    await adminApi.deleteRoomAndBookings(room.roomid);
  },
  flightLogin: async ({ page }, use) => use(new FlightLoginPage(page)),
  flightSearch: async ({ page, flightLogin }, use) => {
    await flightLogin.open();
    await flightLogin.login(config.flight.username, config.flight.password);
    await expect(flightLogin.signOff).toBeVisible();
    await use(new FlightSearchPage(page));
  },
  passengerPage: async ({ page }, use) => use(new PassengerPage(page)),
  flightPayment: async ({ page }, use) => use(new FlightPaymentPage(page)),
  hotelHome: async ({ page }, use) => use(new HotelHomePage(page)),
  reservationPage: async ({ page }, use) => use(new ReservationPage(page)),
  adminPage: async ({ page }, use) => use(new AdminPage(page)),
});

/**
 * Records a known site bug on the test report. The test is not marked as expected to fail:
 * while the bug is present, the assertion after this call fails and the test is reported as failed.
 */
export function knownBug(description: string) {
  test.info().annotations.push({ type: 'known bug', description });
}

export { expect };
