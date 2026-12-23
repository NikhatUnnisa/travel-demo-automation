import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const env = process.env;

/** The logins are the public demo accounts that each practice site publishes. */
export const config = {
  hotel: {
    url: env.HOTEL_URL || 'https://automationintesting.online',
    username: env.HOTEL_ADMIN_USERNAME || 'admin',
    password: env.HOTEL_ADMIN_PASSWORD || 'password',
  },
  flight: {
    url: env.FLIGHT_URL || 'https://travel.agileway.net',
    username: env.FLIGHT_USERNAME || 'agileway',
    password: env.FLIGHT_PASSWORD || 'test$W1se',
  },
  workers: Number(env.WORKERS) || (env.CI ? 2 : 3),
};
