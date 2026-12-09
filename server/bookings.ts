import { randomUUID } from 'node:crypto';
import type { Booking, BookingSlot } from '../shared/booking.ts';
import { MAX_SEATS_PER_BOOKING } from '../shared/slots.ts';
import { getFreeSeats } from '../shared/availability.ts';
import { store } from './store.ts';
import { HttpError } from './http.ts';

export async function listBookings(url: URL): Promise<Booking[]> {
  const slots = url.searchParams.getAll('slot');

  if (slots.length === 0) {
    return store.list();
  }

  if (
    slots.length !== 1 ||
    (slots[0] !== 'morning' && slots[0] !== 'evening')
  ) {
    throw new HttpError(400, 'INVALID_FILTER', 'Некорректный фильтр сеанса.');
  }

  const bookings = await store.list();
  return bookings.filter((booking) => booking.slot === slots[0]);
}

// HW-Б2: создание заявки. Тело запроса — недоверенный unknown.
// Проверьте поля и свободные места сеанса; запись выполняет store.edit.
export async function createBooking(body: unknown): Promise<Booking> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'INVALID_INPUT', 'Некорректные данные заявки.');
  }

  const input = body as Record<string, unknown>;

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const seats = input.seats;
  const slot = input.slot;

  if (
    name.length === 0
    || typeof seats !== 'number'
    || !Number.isInteger(seats)
    || seats < 1
    || seats > MAX_SEATS_PER_BOOKING
    || (slot !== 'morning' && slot !== 'evening')
  ) {
    throw new HttpError(400, 'INVALID_INPUT', 'Некорректные данные заявки.');
  }

  return store.edit((draft) => {
    const freeSeats = getFreeSeats(draft, slot as BookingSlot);

    if (seats > freeSeats) {
      throw new HttpError(409, 'NOT_ENOUGH_SEATS', 'Недостаточно свободных мест.');
    }

    const booking: Booking = {
      id: randomUUID(),
      name,
      seats,
      slot: slot as BookingSlot,
      status: 'new',
      source: 'web',
    };

    draft.push(booking);
    return booking;
  });
}

// HW-Б3: отмена заявки и повтор отмены.
// HW-Б3: отмена заявки и повтор отмены.
export async function cancelBooking(id: string, body: unknown): Promise<Booking> {
  if (
    typeof body !== 'object'
    || body === null
    || Array.isArray(body)
    || (body as Record<string, unknown>).status !== 'cancelled'
  ) {
    throw new HttpError(400, 'INVALID_CANCEL', 'Некорректное тело отмены.');
  }

  return store.edit((draft) => {
    const booking = draft.find((item) => item.id === id);

    if (!booking) {
      throw new HttpError(404, 'NOT_FOUND', 'Заявка не найдена.');
    }

    if (booking.status !== 'cancelled') {
      booking.status = 'cancelled';
    }

    return booking;
  });
}
