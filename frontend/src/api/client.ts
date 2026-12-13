import { Booking, EventFilters, EventInput, TicketEvent, User } from './types';

const SESSION_KEY = 'doorlist.session';

export interface Session {
  token: string;
  user: User;
}

export class ApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly code: string) {
    super(message);
  }
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session | null): void {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage can be blocked (private mode); the session then lasts until reload.
  }
}

let onUnauthorized: () => void = () => {};
/** The auth context registers a callback here so an expired token logs the user out. */
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

function apiUrl(path: string): string {
  const origin = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') ?? '';
  return `${origin}/api${path}`;
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const session = loadSession();
  const response = await fetch(apiUrl(path), {
    method: options.method ?? 'GET',
    headers: {
      ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
      ...(session && { Authorization: `Bearer ${session.token}` }),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = data?.error ?? {};
    if (response.status === 401 && error.code === 'INVALID_TOKEN') onUnauthorized();
    throw new ApiError(error.message ?? 'Something went wrong. Try again.', response.status, error.code ?? 'UNKNOWN');
  }
  return data as T;
}

/** Turns the filter form into the query string the search endpoint expects. */
export function buildSearchQuery(filters: EventFilters): string {
  const params = new URLSearchParams();
  if (filters.name?.trim()) params.set('name', filters.name.trim());
  if (filters.venue?.trim()) params.set('venue', filters.venue.trim());
  if (filters.category) params.set('category', filters.category);
  // Date inputs give plain days; cover the whole of both days in the viewer's time zone.
  if (filters.from) params.set('from', new Date(`${filters.from}T00:00:00`).toISOString());
  if (filters.to) params.set('to', new Date(`${filters.to}T23:59:59.999`).toISOString());
  if (filters.minPrice) params.set('minPrice', filters.minPrice);
  if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
  return params.toString();
}

export const api = {
  register: (input: { name: string; email: string; password: string }) =>
    request<{ user: User }>('/auth/register', { method: 'POST', body: input }),
  login: (input: { email: string; password: string }) =>
    request<Session>('/auth/login', { method: 'POST', body: input }),

  searchEvents: (filters: EventFilters) => request<TicketEvent[]>(`/events/search?${buildSearchQuery(filters)}`),
  createEvent: (input: EventInput) => request<TicketEvent>('/events', { method: 'POST', body: input }),
  updateEvent: (id: number, input: Partial<EventInput>) =>
    request<TicketEvent>(`/events/${id}`, { method: 'PUT', body: input }),
  deleteEvent: (id: number) => request<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) =>
    request<TicketEvent>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),

  book: (eventId: number, tickets: number) =>
    request<Booking>(`/events/${eventId}/book`, { method: 'POST', body: { tickets } }),
  myBookings: () => request<Booking[]>('/bookings/me'),
  cancelBooking: (id: number) => request<Booking>(`/bookings/${id}/cancel`, { method: 'POST' }),
};
