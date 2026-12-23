# Travel demo automation

[![Automated tests](https://github.com/NikhatUnnisa/travel-demo-automation/actions/workflows/tests.yml/badge.svg)](https://github.com/NikhatUnnisa/travel-demo-automation/actions/workflows/tests.yml)

End-to-end and API tests for two public practice sites, written with Playwright and TypeScript.

- **Hotel site** (automationintesting.online): login, booking, contact form, admin, and the booking API.
- **Flight site** (travel.agileway.net): login, search, passenger details, and payment.

Test scenarios are kept in Excel workbooks, one sheet per module:
- `docs/hotel_login/Hotel_Login_Scenarios.xlsx`
- `docs/flight_booking/Flight_Booking_Scenarios.xlsx`

## Setup

```
npm ci
npx playwright install chromium
```

The sites' public demo logins are built in, so no `.env` file is needed. To override the URLs or logins, copy `.env.example` to `.env`.

## Running the tests

```
npm run test:api              # hotel API tests
npx playwright test --project=chromium   # all browser tests
npm run test:headed           # browser tests in a visible window
npm run report                # Playwright HTML report
npm test && npm run report:allure   # Allure report
```

Known site bugs are recorded in the tests. Each one fails until the bug is fixed:
- BUG-01: a flight booking is confirmed without card details
- BUG-02: a flight search continues without an origin or destination
- BUG-03: a flight from New York to New York is accepted
- BUG-04: a flight return date before the departure date is accepted
- BUG-05: booking a taken room crashes the hotel page
- BUG-06: a hotel booking for a room that does not exist is accepted

The tests create and delete their own rooms and bookings on the demo sites. Flight booking tests do create bookings that are not deleted.

## CI

GitHub Actions runs the API and browser tests on every push and pull request. See `.github/workflows/tests.yml`. The Playwright and Allure reports are uploaded as build artifacts.
