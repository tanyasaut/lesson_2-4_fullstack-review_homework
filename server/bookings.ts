import { randomUUID } from 'node:crypto';
import type { Booking, BookingSlot } from '../shared/booking.ts';
import { MAX_SEATS_PER_BOOKING } from '../shared/slots.ts';
import { getFreeSeats } from '../shared/availability.ts';
import { store } from './store.ts';
import { HttpError } from './http.ts';

// Чтение уже работает. Параметр url понадобится только для бонуса Д1.
export async function listBookings(_url: URL): Promise<Booking[]> {
  return store.list();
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
export async function cancelBooking(_id: string, _body: unknown): Promise<Booking> {
  throw new HttpError(501, 'NOT_IMPLEMENTED', 'Отмена заявки пока не реализована.');
}
