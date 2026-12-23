import { config } from '../../src/config';
import { buildRoom } from '../../src/data/testData';
import type { Room } from '../../src/api/HotelApi';
import { test, expect } from '../../src/fixtures/test';

test.describe('Hotel admin', () => {
  test('ADM-03 creates a room', async ({ adminPage, adminApi, page }) => {
    const room = buildRoom({ type: 'Suite', roomPrice: 275 });
    try {
      await adminPage.open();
      await adminPage.login(config.hotel.username, config.hotel.password);
      await expect(page).toHaveURL(/\/admin\/rooms$/);
      await adminPage.createRoom(room);
      const row = adminPage.roomRow(room.roomName);
      await expect(row).toContainText('Suite');
      await expect(row).toContainText('275');
    } finally {
      const { rooms } = (await (await adminApi.getRooms()).json()) as { rooms: Room[] };
      for (const r of rooms.filter((x) => x.roomName === room.roomName)) await adminApi.deleteRoom(r.roomid);
    }
  });

  test('ADM-05 deletes a room from the admin page', async ({ adminPage, adminApi, page }) => {
    const room = buildRoom({ type: 'Suite', roomPrice: 275 });
    const { roomid } = (await (await adminApi.createRoom(room)).json()) as Room;
    try {
      await adminPage.open();
      await adminPage.login(config.hotel.username, config.hotel.password);
      await expect(page).toHaveURL(/\/admin\/rooms$/);
      await expect(adminPage.roomRow(room.roomName)).toBeVisible();
      await adminPage.deleteButtonFor(room.roomName).click();
      await expect(adminPage.roomRow(room.roomName)).toHaveCount(0);
    } finally {
      await adminApi.deleteRoomAndBookings(roomid).catch(() => {});
    }
  });

  test('ADM-04 does not create a room without details', async ({ adminPage, page }) => {
    await adminPage.open();
    await adminPage.login(config.hotel.username, config.hotel.password);
    await expect(page).toHaveURL(/\/admin\/rooms$/);
    await adminPage.createButton.click();
    await expect(adminPage.errors).toContainText('Failed to create room');
  });
});
