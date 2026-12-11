export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/** An event as exposed by the API. */
export interface TicketEvent {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** ISO-8601 UTC timestamp */
  dateTime: string;
  /** Price per ticket in normal currency units, e.g. 19.99 */
  price: number;
  seatsAvailable: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

export function hasStarted(event: Pick<TicketEvent, 'dateTime'>, now: Date): boolean {
  return new Date(event.dateTime).getTime() <= now.getTime();
}
