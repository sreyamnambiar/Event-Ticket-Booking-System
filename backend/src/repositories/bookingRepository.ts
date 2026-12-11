import Database from 'better-sqlite3';
import { Booking, BookingStatus } from '../domain/booking';
import { fromCents } from '../domain/money';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price_cents: number;
  booked_at: string;
  status: BookingStatus;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_date_time: string;
}

export interface NewBooking {
  userId: number;
  eventId: number;
  tickets: number;
  totalPriceCents: number;
  bookedAt: string;
}

const SELECT_WITH_EVENT = `
  SELECT b.*, e.code AS event_code, e.name AS event_name, e.venue AS event_venue, e.date_time AS event_date_time
  FROM bookings b
  JOIN events e ON e.id = b.event_id
`;

export class BookingRepository {
  constructor(private readonly db: Database.Database) {}

  create(booking: NewBooking): Booking {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price_cents, booked_at, status)
         VALUES (?, ?, ?, ?, ?, 'confirmed')`,
      )
      .run(booking.userId, booking.eventId, booking.tickets, booking.totalPriceCents, booking.bookedAt);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): Booking | undefined {
    const row = this.db.prepare(`${SELECT_WITH_EVENT} WHERE b.id = ?`).get(id) as BookingRow | undefined;
    return row && toBooking(row);
  }

  findByUser(userId: number): Booking[] {
    const rows = this.db
      .prepare(`${SELECT_WITH_EVENT} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`)
      .all(userId) as BookingRow[];
    return rows.map(toBooking);
  }

  markCancelled(id: number): void {
    this.db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(id);
  }

  /** Removes every booking of an event (used when the event itself is deleted). */
  deleteForEvent(eventId: number): void {
    this.db.prepare('DELETE FROM bookings WHERE event_id = ?').run(eventId);
  }

  countConfirmedForEvent(eventId: number): number {
    const row = this.db
      .prepare("SELECT COUNT(*) AS total FROM bookings WHERE event_id = ? AND status = 'confirmed'")
      .get(eventId) as { total: number };
    return row.total;
  }
}

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: fromCents(row.total_price_cents),
    bookedAt: row.booked_at,
    status: row.status,
    event: {
      id: row.event_id,
      code: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      dateTime: row.event_date_time,
    },
  };
}
