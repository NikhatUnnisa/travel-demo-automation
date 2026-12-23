import type { Page } from '@playwright/test';
import { config } from '../../src/config';
import { test, expect } from '../../src/fixtures/test';

const { url, username, password } = config.hotel;
const roomsUrl = `${url}/admin/rooms`;

async function expectLoginRejected(page: Page) {
  await expect(page.locator('.alert-danger')).toHaveText('Invalid credentials');
  await expect(page).toHaveURL(`${url}/admin`);
  expect((await page.context().cookies()).map((cookie) => cookie.name)).not.toContain('token');
}

test.describe('Hotel login', () => {
  test.beforeEach(async ({ adminPage }) => {
    await adminPage.open();
  });

  test('LOG-01 logs in with valid details @smoke', async ({ adminPage, page }) => {
    await adminPage.login(username, password);
    await expect(page).toHaveURL(roomsUrl);
    await expect(adminPage.createButton).toBeVisible();
  });

  test('LOG-02 logs in with the Enter key', async ({ adminPage, page }) => {
    await adminPage.username.fill(username);
    await adminPage.password.fill(password);
    await adminPage.password.press('Enter');
    await expect(page).toHaveURL(roomsUrl);
  });

  test('LOG-03 stays logged in after a page refresh', async ({ adminPage, page }) => {
    await adminPage.login(username, password);
    await expect(page).toHaveURL(roomsUrl);
    await page.reload();
    await expect(adminPage.createButton).toBeVisible();
    await expect(page).toHaveURL(roomsUrl);
  });

  test('LOG-04 logs out and blocks the admin page @smoke', async ({ adminPage, page }) => {
    await adminPage.login(username, password);
    await expect(page).toHaveURL(roomsUrl);
    await adminPage.logout.click();
    await expect(page).toHaveURL(`${url}/`);
    await page.goto(roomsUrl);
    await expect(adminPage.loginButton).toBeVisible();
    await expect(page).toHaveURL(`${url}/admin`);
  });

  test('LOG-05 hides the password while typing', async ({ adminPage }) => {
    await expect(adminPage.password).toHaveAttribute('type', 'password');
  });

  const rejected = [
    { id: 'LOG-06', title: 'a wrong password', user: username, pass: 'wrong-password' },
    { id: 'LOG-07', title: 'a wrong username', user: 'nobody', pass: password },
    { id: 'LOG-08', title: 'a blank username and password', user: '', pass: '' },
    { id: 'LOG-09', title: 'a blank username', user: '', pass: password },
    { id: 'LOG-10', title: 'a blank password', user: username, pass: '' },
    { id: 'LOG-11', title: 'a password in the wrong case', user: username, pass: password.toUpperCase() },
    { id: 'LOG-12', title: 'SQL text as login details', user: "' OR '1'='1", pass: "' OR '1'='1" },
  ];
  for (const { id, title, user, pass } of rejected) {
    test(`${id} rejects ${title}`, async ({ adminPage, page }) => {
      await adminPage.login(user, pass);
      await expectLoginRejected(page);
    });
  }

  test('LOG-13 sends a visitor who is not logged in to the login page', async ({ adminPage, page }) => {
    await page.goto(roomsUrl);
    await expect(adminPage.loginButton).toBeVisible();
    await expect(page).toHaveURL(`${url}/admin`);
  });
});
