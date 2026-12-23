export interface Guest {
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
}

export interface Stay {
  checkin: string;
  checkout: string;
}

export interface NewRoom {
  roomName: string;
  type: 'Single' | 'Twin' | 'Double' | 'Family' | 'Suite';
  accessible: boolean;
  description: string;
  image: string;
  roomPrice: number;
  features: string[];
}

export interface FlightSearch {
  tripType: 'return' | 'oneway';
  from: string;
  to: string;
  departDay: string;
  departMonth: string;
  returnDay?: string;
  returnMonth?: string;
}

const nextYear = new Date().getFullYear() + 1;

const randomDigits = (length: number) =>
  Array.from({ length }, () => Math.floor(Math.random() * 10)).join('');

/** 07700 900xxx is the UK phone range reserved for fiction. */
export const guest: Guest = {
  firstname: 'Test',
  lastname: 'Guest',
  email: 'test.guest@example.com',
  phone: '07700900123',
};

/** Two nights, always in the future. */
export const stay: Stay = { checkin: `${nextYear}-06-10`, checkout: `${nextYear}-06-12` };

/** For the site's own rooms, which other people also book: a random date one to four years ahead. */
export function randomStay(): Stay {
  const day = 24 * 60 * 60 * 1000;
  const start = Date.now() + (365 + Math.floor(Math.random() * 1000)) * day;
  const format = (time: number) => new Date(time).toISOString().slice(0, 10);
  return { checkin: format(start), checkout: format(start + 2 * day) };
}

/** A unique surname, so a test can find and delete only its own booking. */
export const buildGuest = (): Guest => ({ ...guest, lastname: `Guest${randomDigits(8)}` });

export function buildRoom(overrides: Partial<NewRoom> = {}): NewRoom {
  return {
    roomName: `T${randomDigits(8)}`,
    type: 'Double',
    accessible: true,
    description: 'Created by an automated test and deleted afterwards.',
    image: '/images/room2.jpg',
    roomPrice: 120,
    features: ['WiFi', 'TV'],
    ...overrides,
  };
}

/** The site's month values look like 052027 for May 2027. */
export const returnFlight: FlightSearch = {
  tripType: 'return',
  from: 'New York',
  to: 'Sydney',
  departDay: '05',
  departMonth: `05${nextYear}`,
  returnDay: '12',
  returnMonth: `05${nextYear}`,
};

export const passenger = { firstName: 'Test', lastName: 'Passenger' };

/** A well-known fake card number. The practice site does not process payments. */
export const testCard = { type: 'visa', number: '4111111111111111', month: '12', year: String(nextYear) } as const;
