export type BookingStatus = 'confirmed' | 'cancelled';

/** The few event fields a booking list needs to show. */
export interface BookedEventSummary {
  id: number;
  code: string;
  name: string;
  venue: string;
  dateTime: string;
}

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  /** Ticket price at the time of booking x number of tickets */
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  event: BookedEventSummary;
}

/** What the API returns: a booking plus whether the user may still cancel it. */
export interface BookingView extends Booking {
  cancellable: boolean;
}
