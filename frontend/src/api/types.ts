export type Role = 'user' | 'admin';
export type Category = 'concert' | 'conference' | 'sports' | 'theatre';
export const CATEGORIES: Category[] = ['concert', 'conference', 'sports', 'theatre'];

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface TicketEvent {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'confirmed' | 'cancelled';
  cancellable: boolean;
  event: Pick<TicketEvent, 'id' | 'code' | 'name' | 'venue' | 'dateTime'>;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: Category | '';
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  price: number;
  seatsAvailable?: number;
}
