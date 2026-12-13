import { Pool } from 'pg';
import { QueryExecutor } from '../db/transaction';
import { Booking, BookingStatus } from '../domain/booking';
import { fromCents } from '../domain/money';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price_cents: number;
  booked_at: Date | string;
  status: BookingStatus;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_date_time: Date | string;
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
  constructor(private readonly db: Pool) {}

  async create(booking: NewBooking, executor: QueryExecutor = this.db): Promise<Booking> {
    const result = await executor.query<{ id: number }>(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price_cents, booked_at, status)
       VALUES ($1, $2, $3, $4, $5, 'confirmed') RETURNING id`,
      [booking.userId, booking.eventId, booking.tickets, booking.totalPriceCents, booking.bookedAt],
    );
    const created = await this.findById(result.rows[0].id, executor);
    if (!created) throw new Error('Created booking could not be read back');
    return created;
  }

  async findById(id: number, executor: QueryExecutor = this.db): Promise<Booking | undefined> {
    const result = await executor.query<BookingRow>(`${SELECT_WITH_EVENT} WHERE b.id = $1`, [id]);
    const row = result.rows[0];
    return row && toBooking(row);
  }

  async findByUser(userId: number): Promise<Booking[]> {
    const result = await this.db.query<BookingRow>(
      `${SELECT_WITH_EVENT} WHERE b.user_id = $1 ORDER BY b.booked_at DESC, b.id DESC`,
      [userId],
    );
    return result.rows.map(toBooking);
  }

  async markCancelled(id: number, executor: QueryExecutor = this.db): Promise<boolean> {
    const result = await executor.query(
      "UPDATE bookings SET status = 'cancelled' WHERE id = $1 AND status = 'confirmed'",
      [id],
    );
    return result.rowCount === 1;
  }

  /** Removes every booking of an event (used when the event itself is deleted). */
  async deleteForEvent(eventId: number, executor: QueryExecutor = this.db): Promise<void> {
    await executor.query('DELETE FROM bookings WHERE event_id = $1', [eventId]);
  }

  async countConfirmedForEvent(eventId: number, executor: QueryExecutor = this.db): Promise<number> {
    const result = await executor.query<{ total: string }>(
      "SELECT COUNT(*) AS total FROM bookings WHERE event_id = $1 AND status = 'confirmed'",
      [eventId],
    );
    return Number(result.rows[0].total);
  }
}

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: fromCents(row.total_price_cents),
    bookedAt: row.booked_at instanceof Date ? row.booked_at.toISOString() : new Date(row.booked_at).toISOString(),
    status: row.status,
    event: {
      id: row.event_id,
      code: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      dateTime:
        row.event_date_time instanceof Date
          ? row.event_date_time.toISOString()
          : new Date(row.event_date_time).toISOString(),
    },
  };
}
