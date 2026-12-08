// HW-Б1: расчёт мест одного сеанса.
// Экспортируйте countTakenSeats(bookings, slot) и getFreeSeats(bookings, slot).
// Модуль используют сервер (проверка POST) и браузер (показ остатка).
// Здесь не должно быть DOM, HTTP и изменения переданного массива.
import type { Booking, BookingSlot } from './booking.ts';
import { SLOT_CAPACITY } from './slots.ts';

export function countTakenSeats(
  bookings: Booking[],
  slot: BookingSlot
): number {
  return bookings
    .filter(booking => booking.slot === slot && booking.status !== 'cancelled')
    .reduce((total, booking) => total + booking.seats, 0);
}

export function getFreeSeats(
  bookings: Booking[],
  slot: BookingSlot
): number {
  return SLOT_CAPACITY[slot] - countTakenSeats(bookings, slot);
}