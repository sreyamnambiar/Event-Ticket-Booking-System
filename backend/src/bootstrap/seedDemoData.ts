import { Pool } from 'pg';
import { EventRepository } from '../repositories/eventRepository';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Adds a handful of upcoming events so a fresh install has something to show. Run with `npm run seed:demo`. */
export async function seedDemoEvents(db: Pool, now = new Date()): Promise<number> {
  const events = new EventRepository(db);
  const at = (days: number, hour: number) => {
    const d = new Date(now.getTime() + days * DAY_MS);
    d.setUTCHours(hour, 0, 0, 0);
    return d.toISOString();
  };

  const demo = [
    { code: 'MUS-101', name: 'Midnight Echoes Live', venue: 'Riverside Arena', category: 'concert', dateTime: at(6, 14), price: 1500, seatsAvailable: 120 },
    { code: 'TEC-202', name: 'DevSummit 2027', venue: 'Expo Convention Hall', category: 'conference', dateTime: at(14, 4), price: 4999, seatsAvailable: 300 },
    { code: 'SPT-303', name: 'City Derby: Rovers vs United', venue: 'National Stadium', category: 'sports', dateTime: at(9, 13), price: 899.5, seatsAvailable: 4 },
    { code: 'THR-404', name: 'The Glass Menagerie', venue: 'Old Town Theatre', category: 'theatre', dateTime: at(3, 13), price: 650, seatsAvailable: 60 },
    { code: 'MUS-102', name: 'Acoustic Sundowners', venue: 'Lakeview Lawn', category: 'concert', dateTime: at(20, 12), price: 400, seatsAvailable: 0 },
  ] as const;

  let created = 0;
  for (const event of demo) {
    if (!(await events.findByCode(event.code))) {
      await events.create(event);
      created += 1;
    }
  }
  return created;
}
