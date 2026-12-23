import type { Locator } from '@playwright/test';
import { config } from '../../src/config';
import { passenger, returnFlight, testCard } from '../../src/data/testData';
import { test, expect, knownBug } from '../../src/fixtures/test';

/** Gives the site time to show something it should not, before checking that it did not. */
const settle = (locator: Locator) => locator.waitFor({ timeout: 10_000 }).catch(() => {});

test.describe('Flight login', () => {
  test('FLL-01 logs in and signs off @smoke', async ({ flightLogin }) => {
    await flightLogin.open();
    await flightLogin.login(config.flight.username, config.flight.password);
    await expect(flightLogin.body).toContainText('Signed in!');
    await flightLogin.signOff.click();
    await expect(flightLogin.body).toContainText('Signed out!');
  });

  test('FLL-02 rejects a wrong password', async ({ flightLogin }) => {
    await flightLogin.open();
    await flightLogin.login(config.flight.username, 'wrong-password');
    await expect(flightLogin.body).toContainText('Invalid email or password');
    await expect(flightLogin.signOff).toBeHidden();
  });
});

test.describe('Flight booking', () => {
  test('FLB-01 books a return flight from search to confirmation @smoke', async ({ flightSearch, passengerPage, flightPayment }) => {
    await flightSearch.search(returnFlight);
    await expect(passengerPage.heading).toBeVisible();
    await expect(passengerPage.body).toContainText('New York to Sydney');
    await expect(passengerPage.body).toContainText('Sydney to New York');
    await passengerPage.submit(passenger.firstName, passenger.lastName);

    await expect(flightPayment.heading).toBeVisible();
    await expect(flightPayment.holderName).toHaveValue(`${passenger.firstName} ${passenger.lastName}`);
    await expect(flightPayment.body).toContainText(/return New York to Sydney\): \$[\d,]+\.\d{2}/);
    await flightPayment.pay(testCard);

    await expect(flightPayment.confirmation).toBeVisible();
    await expect(flightPayment.bookingNumber).toHaveText(/^\d+-\d+$/);
    await expect(flightPayment.confirmation).toContainText(`${passenger.firstName} ${passenger.lastName}`);
    await expect(flightPayment.confirmation).toContainText(/New York\s+to\s+Sydney/);
  });

  test('FLB-02 books a one-way flight', async ({ flightSearch, passengerPage, flightPayment }) => {
    await flightSearch.search({ ...returnFlight, tripType: 'oneway' });
    await expect(passengerPage.body).toContainText('New York to Sydney');
    await expect(passengerPage.body).not.toContainText('Sydney to New York');
    await passengerPage.submit(passenger.firstName, passenger.lastName);
    await flightPayment.pay(testCard);
    await expect(flightPayment.bookingNumber).toHaveText(/^\d+-\d+$/);
  });

  test('FLS-01 hides the return date for a one-way trip', async ({ flightSearch }) => {
    await expect(flightSearch.returnDates).toBeVisible();
    await flightSearch.chooseTripType('oneway');
    await expect(flightSearch.returnDates).toBeHidden();
  });

  test('FLP-01 requires the passenger last name', async ({ flightSearch, passengerPage, flightPayment }) => {
    await flightSearch.search(returnFlight);
    await passengerPage.submit(passenger.firstName, '');
    await expect(passengerPage.body).toContainText('Must provide last name');
    await expect(flightPayment.heading).toBeHidden();
  });

  test('FLS-02 requires an origin and a destination', async ({ flightSearch, passengerPage }) => {
    await flightSearch.continueButton.click();
    await settle(passengerPage.heading);
    knownBug('BUG-02: the search continues without an origin or a destination');
    await expect(passengerPage.heading).toBeHidden({ timeout: 1_000 });
  });

  test('FLS-03 rejects the same origin and destination', async ({ flightSearch, passengerPage }) => {
    await flightSearch.search({ ...returnFlight, to: 'New York' });
    await settle(passengerPage.heading);
    knownBug('BUG-03: a flight from New York to New York is accepted');
    await expect(passengerPage.heading).toBeHidden({ timeout: 1_000 });
  });

  test('FLS-04 rejects a return date before the departure date', async ({ flightSearch, passengerPage }) => {
    await flightSearch.search({ ...returnFlight, departDay: '12', returnDay: '05' });
    await settle(passengerPage.heading);
    knownBug('BUG-04: a return date before the departure date is accepted');
    await expect(passengerPage.heading).toBeHidden({ timeout: 1_000 });
  });

  test('FLB-03 requires card details', async ({ flightSearch, passengerPage, flightPayment }) => {
    await flightSearch.search(returnFlight);
    await passengerPage.submit(passenger.firstName, passenger.lastName);
    await flightPayment.payNow.click();
    await settle(flightPayment.bookingNumber);
    knownBug('BUG-01: a booking is confirmed without a card type or card number');
    await expect(flightPayment.bookingNumber).toBeHidden({ timeout: 1_000 });
  });
});
