import { describe, expect, it } from 'vitest';
import { TicketEvent } from '../api/types';
import { eventState, formatPrice, splitDateTime, toDateTimeLocal, fromDateTimeLocal } from './events';

const base: TicketEvent = {
  id: 1, code: 'A', name: 'Show', venue: 'Hall', category: 'concert',
  dateTime: '2026-03-01T18:00:00.000Z', price: 50, seatsAvailable: 10,
};
const before = new Date('2026-01-01T00:00:00Z');

describe('eventState', () => {
  it('is open when seats are left and the event is in the future', () => {
    expect(eventState(base, before)).toBe('open');
  });
  it('is sold-out when no seats are left', () => {
    expect(eventState({ ...base, seatsAvailable: 0 }, before)).toBe('sold-out');
  });
  it('is started once the start time is reached', () => {
    expect(eventState(base, new Date('2026-03-01T18:00:00Z'))).toBe('started');
  });
  it('prefers started over sold-out so the label matches the real reason', () => {
    expect(eventState({ ...base, seatsAvailable: 0 }, new Date('2026-04-01T00:00:00Z'))).toBe('started');
  });
});

describe('formatPrice', () => {
  it('shows whole amounts without decimals and keeps cents otherwise', () => {
    expect(formatPrice(50)).toMatch(/50$/);
    expect(formatPrice(19.99)).toMatch(/19\.99$/);
  });
  it('shows free events as Free', () => {
    expect(formatPrice(0)).toBe('Free');
  });
});

describe('splitDateTime', () => {
  it('returns day, month, weekday and time pieces for the ticket stub', () => {
    const parts = splitDateTime('2026-03-01T18:00:00.000Z', 'UTC');
    expect(parts).toMatchObject({ day: '1', month: 'Mar', weekday: 'Sun' });
    expect(parts.time).toMatch(/6:00\s?PM/i);
  });
});

describe('datetime-local helpers', () => {
  it('round-trips an ISO string through the form format', () => {
    const iso = '2026-03-01T18:30:00.000Z';
    expect(fromDateTimeLocal(toDateTimeLocal(iso))).toBe(iso);
  });
});
