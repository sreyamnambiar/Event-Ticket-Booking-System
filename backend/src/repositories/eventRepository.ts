import { Pool } from 'pg';
import { QueryExecutor } from '../db/transaction';
import { EventCategory, EventSearchFilters, TicketEvent } from '../domain/event';
import { fromCents, toCents } from '../domain/money';

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  date_time: Date | string;
  price_cents: number;
  seats_available: number;
}

export interface NewEvent {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

export type EventChanges = Partial<Omit<NewEvent, 'seatsAvailable'>>;

function containsPattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
}

export class EventRepository {
  constructor(private readonly db: Pool) {}

  async create(event: NewEvent, executor: QueryExecutor = this.db): Promise<TicketEvent> {
    const result = await executor.query<{ id: number }>(
      `INSERT INTO events (code, name, venue, category, date_time, price_cents, seats_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [
        event.code,
        event.name,
        event.venue,
        event.category,
        event.dateTime,
        toCents(event.price),
        event.seatsAvailable,
      ],
    );
    const created = await this.findById(result.rows[0].id, executor);
    if (!created) throw new Error('Created event could not be read back');
    return created;
  }

  async findById(id: number, executor: QueryExecutor = this.db): Promise<TicketEvent | undefined> {
    const result = await executor.query<EventRow>('SELECT * FROM events WHERE id = $1', [id]);
    const row = result.rows[0];
    return row && toEvent(row);
  }

  async findByCode(code: string, executor: QueryExecutor = this.db): Promise<TicketEvent | undefined> {
    const result = await executor.query<EventRow>('SELECT * FROM events WHERE LOWER(code) = LOWER($1)', [code]);
    const row = result.rows[0];
    return row && toEvent(row);
  }

  /** Events that have not started yet, soonest first, optionally narrowed by filters. */
  async findUpcoming(now: Date, filters: EventSearchFilters = {}): Promise<TicketEvent[]> {
    const params: (string | number)[] = [now.toISOString()];
    const conditions = ['date_time > $1'];
    const addParam = (value: string | number): string => {
      params.push(value);
      return `$${params.length}`;
    };

    if (filters.name) conditions.push(`name ILIKE ${addParam(containsPattern(filters.name))}`);
    if (filters.venue) conditions.push(`venue ILIKE ${addParam(containsPattern(filters.venue))}`);
    if (filters.category) conditions.push(`category = ${addParam(filters.category)}`);
    if (filters.from) conditions.push(`date_time >= ${addParam(filters.from)}`);
    if (filters.to) conditions.push(`date_time <= ${addParam(filters.to)}`);
    if (filters.minPrice !== undefined) conditions.push(`price_cents >= ${addParam(toCents(filters.minPrice))}`);
    if (filters.maxPrice !== undefined) conditions.push(`price_cents <= ${addParam(toCents(filters.maxPrice))}`);

    const result = await this.db.query<EventRow>(
      `SELECT * FROM events WHERE ${conditions.join(' AND ')} ORDER BY date_time ASC, id ASC`,
      params,
    );
    return result.rows.map(toEvent);
  }

  async update(id: number, changes: EventChanges): Promise<TicketEvent | undefined> {
    const columns: Record<keyof EventChanges, string> = {
      code: 'code',
      name: 'name',
      venue: 'venue',
      category: 'category',
      dateTime: 'date_time',
      price: 'price_cents',
    };
    const params: (string | number)[] = [];
    const assignments: string[] = [];

    for (const key of Object.keys(changes) as (keyof EventChanges)[]) {
      const value = changes[key];
      if (value === undefined) continue;
      params.push(key === 'price' ? toCents(value as number) : (value as string));
      assignments.push(`${columns[key]} = $${params.length}`);
    }

    if (assignments.length > 0) {
      params.push(id);
      await this.db.query(`UPDATE events SET ${assignments.join(', ')} WHERE id = $${params.length}`, params);
    }
    return this.findById(id);
  }

  async delete(id: number, executor: QueryExecutor = this.db): Promise<void> {
    await executor.query('DELETE FROM events WHERE id = $1', [id]);
  }

  /** Takes seats only if enough are left, so concurrent bookings cannot oversell. */
  async takeSeats(id: number, seats: number, executor: QueryExecutor = this.db): Promise<boolean> {
    const result = await executor.query(
      'UPDATE events SET seats_available = seats_available - $1::integer WHERE id = $2 AND seats_available >= $3::integer',
      [seats, id, seats],
    );
    return result.rowCount === 1;
  }

  async addSeats(id: number, seats: number, executor: QueryExecutor = this.db): Promise<void> {
    await executor.query('UPDATE events SET seats_available = seats_available + $1::integer WHERE id = $2', [
      seats,
      id,
    ]);
  }
}

function toEvent(row: EventRow): TicketEvent {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time instanceof Date ? row.date_time.toISOString() : new Date(row.date_time).toISOString(),
    price: fromCents(row.price_cents),
    seatsAvailable: row.seats_available,
  };
}
