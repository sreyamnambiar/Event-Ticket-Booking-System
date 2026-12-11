import { TicketEvent } from '../api/types';

export type EventState = 'open' | 'sold-out' | 'started';

/** Why (or whether) an event can be booked right now. Drives the Book button. */
export function eventState(event: Pick<TicketEvent, 'dateTime' | 'seatsAvailable'>, now: Date): EventState {
  if (new Date(event.dateTime).getTime() <= now.getTime()) return 'started';
  if (event.seatsAvailable <= 0) return 'sold-out';
  return 'open';
}

const CURRENCY = import.meta.env?.VITE_CURRENCY ?? 'INR';

export function formatPrice(amount: number): string {
  if (amount === 0) return 'Free';
  const hasCents = !Number.isInteger(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: CURRENCY,
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Pieces of a date for the ticket stub, in the viewer's time zone unless one is given. */
export function splitDateTime(iso: string, timeZone?: string) {
  const date = new Date(iso);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-US', { timeZone, ...options }).format(date);
  return {
    day: part({ day: 'numeric' }),
    month: part({ month: 'short' }),
    weekday: part({ weekday: 'short' }),
    time: part({ hour: 'numeric', minute: '2-digit' }),
  };
}

export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(iso));
}

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO string -> value for <input type="datetime-local"> (viewer's local time). */
export function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> value -> ISO string for the API. */
export function fromDateTimeLocal(local: string): string {
  return new Date(local).toISOString();
}
