import './style.css';
import logoUrl from './workshop.svg';
import type { Booking, BookingInput } from '../shared/booking.ts';
import { SLOT_CAPACITY } from '../shared/slots.ts';
import { getFreeSeats } from '../shared/availability.ts';
import { ApiError, getBookings, createBooking, cancelBooking } from './api.ts';
import { BookingCard } from './components/booking-card.ts';

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Проверьте index.html: не найден ${selector}`);
  return element;
}

const logo = find<HTMLImageElement>('#logo');
const form = find<HTMLFormElement>('#form');
const submit = find<HTMLButtonElement>('#submit');
const refresh = find<HTMLButtonElement>('#refresh');
const message = find<HTMLParagraphElement>('#message');
const list = find<HTMLDivElement>('#list');
const freeMorning = find<HTMLSpanElement>('#free-morning');
const freeEvening = find<HTMLSpanElement>('#free-evening');
logo.src = logoUrl;
find<HTMLSpanElement>('#capacity-morning').textContent = String(SLOT_CAPACITY.morning);
find<HTMLSpanElement>('#capacity-evening').textContent = String(SLOT_CAPACITY.evening);

// Последние полученные данные сервера. При отказе они остаются на странице.
let bookings: Booking[] = [];
let busy = false;

function reason(error: unknown): string {
  return error instanceof Error ? error.message : 'Неизвестная ошибка.';
}

function show(text: string, isError = false): void {
  message.textContent = text;
  message.classList.toggle('error', isError);
}

function render(): void {
  list.replaceChildren();
  for (const booking of bookings) {
    const card = new BookingCard();
    card.booking = booking;
    list.append(card);
  }
  // HW-Б1: покажите свободные места обоих сеансов через shared/availability.ts.
  freeMorning.textContent = String(getFreeSeats(bookings, 'morning'));
  freeEvening.textContent = String(getFreeSeats(bookings, 'evening'));
}

function setBusy(value: boolean): void {
  busy = value;
  refresh.disabled = value;
  submit.disabled = value;
}

async function loadBookings(): Promise<void> {
  if (busy) return;
  setBusy(true);
  show('Загружаем заявки…');
  try {
    bookings = await getBookings();
    render();
    show(`Заявок: ${bookings.length}.`);
  } catch (error) {
    show(`Не удалось обновить список. ${reason(error)} Показаны последние полученные данные.`, true);
  } finally {
    setBusy(false);
  }
}

// HW-Б4: прочитать форму, отправить POST, обновить список и форму.
async function submitBooking(): Promise<void> {
  if (busy) return;

  const data = new FormData(form);
  const name = data.get('name');
  const seats = data.get('seats');
  const slot = data.get('slot');

  if (
    typeof name !== 'string' ||
    typeof seats !== 'string' ||
    (slot !== 'morning' && slot !== 'evening')
  ) {
    show('Проверьте заполнение формы.', true);
    return;
  }

  const input: BookingInput = {
    name: name.trim(),
    seats: Number(seats),
    slot,
  };

  if (
    !input.name ||
    !Number.isInteger(input.seats) ||
    input.seats < 1 ||
    input.seats > 4
  ) {
    show('Укажите имя и количество участников от 1 до 4.', true);
    return;
  }

  const freeSeats = getFreeSeats(bookings, input.slot);

  if (input.seats > freeSeats) {
    show(`Недостаточно свободных мест. Доступно: ${freeSeats}.`, true);
    return;
  } 

  setBusy(true);
  show('Создаём заявку…');

  try {
    const booking = await createBooking(input);
    bookings = [...bookings, booking];
    render();
    form.reset();
    show('Заявка успешно создана.');
  } catch (error) {
    show(`Не удалось создать заявку. ${reason(error)}`, true);

    if (error instanceof ApiError && error.status === 409) {
      try {
        bookings = await getBookings();
        render();
      } catch {
      }
    }
  } finally {
    setBusy(false);
  }
}

async function cancel(id: string): Promise<void> {
  if (busy) return;

  setBusy(true);
  show('Отменяем заявку…');

  try {
    const updatedBooking = await cancelBooking(id);
    bookings = bookings.map((booking) =>
      booking.id === id ? updatedBooking : booking
    );
    render();
    show('Заявка отменена.');
  } catch (error) {
    show(`Не удалось отменить заявку. ${reason(error)}`, true);
  } finally {
    setBusy(false);
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!busy) void submitBooking();
});
list.addEventListener('booking-refresh', () => { void loadBookings(); });

list.addEventListener('booking-cancel', (event) => {
  if (!(event instanceof CustomEvent)) return;

  const detail: unknown = event.detail;
  if (
    typeof detail !== 'object' ||
    detail === null ||
    !('id' in detail) ||
    typeof detail.id !== 'string'
  ) return;

  if (!busy) void cancel(detail.id);
});

refresh.addEventListener('click', () => { void loadBookings(); });
void loadBookings();
