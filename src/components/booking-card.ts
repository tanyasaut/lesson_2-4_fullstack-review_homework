import type { Booking } from '../../shared/booking.ts';
import { SLOT_LABELS } from '../../shared/slots.ts';

export class BookingCard extends HTMLElement {
  private heading = document.createElement('h2');
  private detail = document.createElement('p');
  private button = document.createElement('button');
  private bookingId = '';

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display:block; padding:20px; background:white; border:1px solid #cad4db; border-radius:8px; }
      h2 { margin:0 0 10px; font: bold 22px Arial, sans-serif; }
      p { margin:0 0 14px; }
      button { font:inherit; border:1px solid #185b76; color:#185b76; background:white; border-radius:6px; padding:8px 12px; cursor:pointer; margin-right:8px; }
      button:focus-visible { outline:3px solid #d39220; outline-offset:3px; }
      button:disabled { opacity:.5; cursor:default; }
    `;
    this.button.type = 'button';
    this.button.textContent = 'Отменить заявку';
    root.append(style, this.heading, this.detail, this.button);
  }

  // HW-Б1: покажите сеанс заявки.
  set booking(value: Booking) {
    this.bookingId = value.id;
    this.heading.textContent = value.name;
        this.detail.textContent = `${value.seats} участн. Сеанс: ${SLOT_LABELS[value.slot]}. Статус: ${value.status}`;
        this.button.disabled = value.status === 'cancelled';
  }

  private handleCancel = () => {
  this.dispatchEvent(new CustomEvent('booking-cancel', {
    detail: { id: this.bookingId },
    bubbles: true,
  }));
};

  // HW-Б4: кнопка «Отменить» и событие booking-cancel с id заявки.
  connectedCallback() {
    this.button.addEventListener('click', this.handleCancel);  }

  disconnectedCallback() {
    this.button.removeEventListener('click', this.handleCancel);
  }
}

customElements.define('booking-card', BookingCard);
