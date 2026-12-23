import type { Locator, Page } from '@playwright/test';
import { config } from '../config';
import type { Guest, NewRoom, Stay } from '../data/testData';

export class HotelHomePage {
  readonly heading: Locator;
  readonly rooms: Locator;
  readonly checkAvailability: Locator;
  readonly submitMessage: Locator;
  readonly contactErrors: Locator;
  private readonly dates: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.rooms = page.locator('.room-card');
    this.checkAvailability = page.getByRole('button', { name: 'Check Availability' });
    this.submitMessage = page.getByRole('button', { name: 'Submit' });
    this.contactErrors = page.locator('#contact .alert-danger');
    this.dates = page.locator('#booking input');
  }

  async open() {
    await this.page.goto(config.hotel.url);
    // Rooms load after the page is ready for clicks.
    await this.rooms.first().waitFor();
  }

  /** The page shows dates as dd/mm/yyyy. */
  async searchDates({ checkin, checkout }: Stay) {
    const format = (iso: string) => iso.split('-').reverse().join('/');
    await this.dates.nth(0).fill(format(checkin));
    await this.dates.nth(1).fill(format(checkout));
    await this.page.keyboard.press('Escape');
    await this.checkAvailability.click();
  }

  /** Links of the rooms listed for a stay. The page lists only some rooms, so do not expect a new room here. */
  availableRooms({ checkin, checkout }: Stay) {
    return this.page.locator(`.room-card a[href*="checkin=${checkin}&checkout=${checkout}"]`);
  }

  async firstAvailableRoomId(stay: Stay) {
    const href = await this.availableRooms(stay).first().getAttribute('href');
    const id = href?.match(/reservation\/(\d+)/)?.[1];
    if (!id) throw new Error(`No room ID in link: ${href}`);
    return Number(id);
  }

  roomLink(roomId: number, stay: Stay) {
    return this.availableRooms(stay).and(this.page.locator(`[href*="reservation/${roomId}?"]`));
  }

  async sendMessage(message: { name: string; email: string; phone: string; subject: string; description: string }) {
    await this.page.getByTestId('ContactName').fill(message.name);
    await this.page.getByTestId('ContactEmail').fill(message.email);
    await this.page.getByTestId('ContactPhone').fill(message.phone);
    await this.page.getByTestId('ContactSubject').fill(message.subject);
    await this.page.getByTestId('ContactDescription').fill(message.description);
    await this.submitMessage.click();
  }

  messageSent(name: string) {
    return this.page.getByRole('heading', { name: `Thanks for getting in touch ${name}!` });
  }
}

export class ReservationPage {
  readonly heading: Locator;
  readonly openForm: Locator;
  readonly reserveNow: Locator;
  readonly cancel: Locator;
  readonly firstname: Locator;
  readonly errors: Locator;
  readonly confirmed: Locator;
  readonly crashed: Locator;
  readonly body: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.openForm = page.locator('#doReservation');
    this.reserveNow = page.getByRole('button', { name: 'Reserve Now' });
    this.cancel = page.getByRole('button', { name: 'Cancel' });
    this.firstname = page.getByPlaceholder('Firstname');
    this.errors = page.locator('.alert-danger');
    this.confirmed = page.getByRole('heading', { name: 'Booking Confirmed' });
    this.crashed = page.getByRole('heading', { name: /page couldn.t load/i });
    this.body = page.locator('body');
  }

  open(roomId: number, { checkin, checkout }: Stay) {
    return this.page.goto(`${config.hotel.url}/reservation/${roomId}?checkin=${checkin}&checkout=${checkout}`);
  }

  async reserve(guest: Guest) {
    await this.openForm.click();
    await this.firstname.fill(guest.firstname);
    await this.page.getByPlaceholder('Lastname').fill(guest.lastname);
    await this.page.getByPlaceholder('Email').fill(guest.email);
    await this.page.getByPlaceholder('Phone').fill(guest.phone);
    await this.reserveNow.click();
  }
}

export class AdminPage {
  readonly username: Locator;
  readonly password: Locator;
  readonly loginButton: Locator;
  readonly logout: Locator;
  readonly errors: Locator;
  readonly createButton: Locator;

  constructor(private readonly page: Page) {
    this.username = page.locator('#username');
    this.password = page.locator('#password');
    this.loginButton = page.locator('#doLogin');
    this.logout = page.getByRole('button', { name: 'Logout' });
    this.errors = page.locator('.alert-danger');
    this.createButton = page.locator('#createRoom');
  }

  open() {
    return this.page.goto(`${config.hotel.url}/admin`);
  }

  async login(username: string, password: string) {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.loginButton.click();
  }

  async createRoom(room: NewRoom) {
    await this.page.locator('#roomName').fill(room.roomName);
    await this.page.locator('#type').selectOption(room.type);
    await this.page.locator('#accessible').selectOption(String(room.accessible));
    await this.page.locator('#roomPrice').fill(String(room.roomPrice));
    for (const feature of room.features) await this.page.getByLabel(feature, { exact: true }).check();
    await this.createButton.click();
  }

  roomRow(roomName: string) {
    return this.page.getByTestId('roomlisting').filter({ hasText: roomName });
  }

  deleteButtonFor(roomName: string) {
    return this.roomRow(roomName).locator('.roomDelete');
  }
}
