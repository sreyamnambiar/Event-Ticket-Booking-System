import Database from 'better-sqlite3';
import { EventCategory, EventSearchFilters, TicketEvent } from '../domain/event';
import { fromCents, toCents } from '../domain/money';

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  date_time: string;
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

/** Escapes LIKE wildcards so a search for "100%" matches the literal text. */
function containsPattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

export class EventRepository {
  constructor(private readonly db: Database.Database) {}

  create(event: NewEvent): TicketEvent {
    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, date_time, price_cents, seats_available)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(event.code, event.name, event.venue, event.category, event.dateTime, toCents(event.price), event.seatsAvailable);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): TicketEvent | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    return row && toEvent(row);
  }

  findByCode(code: string): TicketEvent | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as EventRow | undefined;
    return row && toEvent(row);
  }

  /** Events that have not started yet, soonest first, optionally narrowed by filters. */
  findUpcoming(now: Date, filters: EventSearchFilters = {}): TicketEvent[] {
    const conditions = ['date_time > @now'];
    const params: Record<string, string | number> = { now: now.toISOString() };

    if (filters.name) {
      conditions.push("name LIKE @name ESCAPE '\\'");
      params.name = containsPattern(filters.name);
    }
    if (filters.venue) {
      conditions.push("venue LIKE @venue ESCAPE '\\'");
      params.venue = containsPattern(filters.venue);
    }
    if (filters.category) {
      conditions.push('category = @category');
      params.category = filters.category;
    }
    if (filters.from) {
      conditions.push('date_time >= @from');
      params.from = filters.from;
    }
    if (filters.to) {
      conditions.push('date_time <= @to');
      params.to = filters.to;
    }
    if (filters.minPrice !== undefined) {
      conditions.push('price_cents >= @minPrice');
      params.minPrice = toCents(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('price_cents <= @maxPrice');
      params.maxPrice = toCents(filters.maxPrice);
    }

    const rows = this.db
      .prepare(`SELECT * FROM events WHERE ${conditions.join(' AND ')} ORDER BY date_time ASC, id ASC`)
      .all(params) as EventRow[];
    return rows.map(toEvent);
  }

  update(id: number, changes: EventChanges): TicketEvent | undefined {
    const columns: Record<keyof EventChanges, string> = {
      code: 'code',
      name: 'name',
      venue: 'venue',
      category: 'category',
      dateTime: 'date_time',
      price: 'price_cents',
    };
    const assignments: string[] = [];
    const params: Record<string, string | number> = { id };

    for (const key of Object.keys(changes) as (keyof EventChanges)[]) {
      const value = changes[key];
      if (value === undefined) continue;
      assignments.push(`${columns[key]} = @${key}`);
      params[key] = key === 'price' ? toCents(value as number) : (value as string);
    }
    if (assignments.length > 0) {
      this.db.prepare(`UPDATE events SET ${assignments.join(', ')} WHERE id = @id`).run(params);
    }
    return this.findById(id);
  }

  delete(id: number): void {
    this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
  }

  /**
   * Takes seats only if enough are left. Returns false (and changes nothing)
   * when the event does not have that many, so overselling is impossible
   * even if the caller's earlier check was stale.
   */
  takeSeats(id: number, seats: number): boolean {
    const result = this.db
      .prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?')
      .run(seats, id, seats);
    return result.changes === 1;
  }

  addSeats(id: number, seats: number): void {
    this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(seats, id);
  }
}

function toEvent(row: EventRow): TicketEvent {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    price: fromCents(row.price_cents),
    seatsAvailable: row.seats_available,
  };
}
