import type { Locator, Page } from '@playwright/test';
import { config } from '../config';
import type { FlightSearch, testCard } from '../data/testData';

export class FlightLoginPage {
  readonly username: Locator;
  readonly password: Locator;
  readonly signIn: Locator;
  readonly signOff: Locator;
  readonly body: Locator;

  constructor(private readonly page: Page) {
    this.username = page.locator('#username');
    this.password = page.locator('#password');
    this.signIn = page.getByRole('button', { name: 'Sign in' });
    this.signOff = page.getByRole('link', { name: /sign off/i });
    this.body = page.locator('body');
  }

  open() {
    return this.page.goto(`${config.flight.url}/login`);
  }

  async login(username: string, password: string) {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.signIn.click();
  }
}

export class FlightSearchPage {
  readonly heading: Locator;
  readonly returnDates: Locator;
  readonly continueButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Select Flight' });
    this.returnDates = page.locator('#returnTrip');
    this.continueButton = page.getByRole('button', { name: 'Continue' });
  }

  open() {
    return this.page.goto(`${config.flight.url}/flights/start`);
  }

  async chooseTripType(type: FlightSearch['tripType']) {
    await this.page.locator(`input[name="tripType"][value="${type}"]`).check();
  }

  async search(flight: FlightSearch) {
    await this.chooseTripType(flight.tripType);
    await this.page.locator('select[name="fromPort"]').selectOption(flight.from);
    await this.page.locator('select[name="toPort"]').selectOption(flight.to);
    await this.page.locator('#departDay').selectOption(flight.departDay);
    await this.page.locator('#departMonth').selectOption(flight.departMonth);
    if (flight.tripType === 'return' && flight.returnDay && flight.returnMonth) {
      await this.page.locator('#returnDay').selectOption(flight.returnDay);
      await this.page.locator('#returnMonth').selectOption(flight.returnMonth);
    }
    await this.continueButton.click();
  }
}

export class PassengerPage {
  readonly heading: Locator;
  readonly body: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly next: Locator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', { name: 'Passenger Details' });
    this.body = page.locator('body');
    this.firstName = page.locator('input[name="passengerFirstName"]');
    this.lastName = page.locator('input[name="passengerLastName"]');
    this.next = page.getByRole('button', { name: 'Next' });
  }

  async submit(firstName: string, lastName: string) {
    await this.firstName.fill(firstName);
    await this.lastName.fill(lastName);
    await this.next.click();
  }
}

export class FlightPaymentPage {
  readonly heading: Locator;
  readonly body: Locator;
  readonly holderName: Locator;
  readonly payNow: Locator;
  readonly confirmation: Locator;
  readonly bookingNumber: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Pay by Credit Card' });
    this.body = page.locator('body');
    this.holderName = page.locator('input[name="holder_name"]');
    this.payNow = page.getByRole('button', { name: 'Pay now' });
    this.confirmation = page.locator('#confirmation');
    this.bookingNumber = page.locator('#booking_number');
  }

  async pay(card: typeof testCard) {
    await this.page.locator(`input[name="card_type"][value="${card.type}"]`).check();
    await this.page.locator('input[name="card_number"]').fill(card.number);
    await this.page.locator('select[name="expiry_month"]').selectOption(card.month);
    await this.page.locator('select[name="expiry_year"]').selectOption(card.year);
    await this.payNow.click();
  }
}
