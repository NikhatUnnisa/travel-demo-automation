import type { APIRequestContext } from '@playwright/test';
import type { Guest, NewRoom, Stay } from '../data/testData';

export interface Room extends NewRoom {
  roomid: number;
}

export interface Booking {
  bookingid: number;
  roomid: number;
  firstname: string;
  lastname: string;
  bookingdates: Stay;
}

/** Methods return the raw response, so tests can check the status code themselves. */
export class HotelApi {
  constructor(private readonly request: APIRequestContext, private readonly baseUrl: string) {}

  /** A successful login sets a cookie that this request context keeps. */
  login(username: string, password: string) {
    return this.request.post(`${this.baseUrl}/api/auth/login`, { data: { username, password } });
  }

  getRooms() {
    return this.request.get(`${this.baseUrl}/api/room`);
  }

  createRoom(room: NewRoom) {
    return this.request.post(`${this.baseUrl}/api/room`, { data: room });
  }

  deleteRoom(roomId: number) {
    return this.request.delete(`${this.baseUrl}/api/room/${roomId}`);
  }

  getBookings(roomId: number) {
    return this.request.get(`${this.baseUrl}/api/booking?roomid=${roomId}`);
  }

  createBooking(roomId: number, guest: Guest, bookingdates: Stay) {
    return this.request.post(`${this.baseUrl}/api/booking`, {
      data: { roomid: roomId, depositpaid: false, ...guest, bookingdates },
    });
  }

  deleteBooking(bookingId: number) {
    return this.request.delete(`${this.baseUrl}/api/booking/${bookingId}`);
  }

  sendMessage(message: { name: string; email: string; phone: string; subject: string; description: string }) {
    return this.request.post(`${this.baseUrl}/api/message`, { data: message });
  }

  /** Deletes only the bookings made under this surname. */
  async deleteBookingsOf(roomId: number, lastname: string) {
    const { bookings } = (await (await this.getBookings(roomId)).json()) as { bookings: Booking[] };
    for (const booking of bookings.filter((b) => b.lastname === lastname)) await this.deleteBooking(booking.bookingid);
  }

  async deleteRoomAndBookings(roomId: number) {
    const { bookings } = (await (await this.getBookings(roomId)).json()) as { bookings: Booking[] };
    for (const booking of bookings) await this.deleteBooking(booking.bookingid);
    await this.deleteRoom(roomId);
  }

  async deleteMessagesWithSubject(subject: string) {
    const response = await this.request.get(`${this.baseUrl}/api/message`);
    const { messages } = (await response.json()) as { messages: { id: number; subject: string }[] };
    for (const message of messages.filter((m) => m.subject === subject)) {
      await this.request.delete(`${this.baseUrl}/api/message/${message.id}`);
    }
  }
}
