import { Pool } from 'pg';
import { createTestDatabase } from '../helpers/testContext';
import { EventRepository } from '../../src/repositories/eventRepository';

describe('EventRepository.takeSeats', () => {
  let db: Pool;
  afterEach(async () => db.end());

  const setup = async () => {
    db = await createTestDatabase();
    const repo = new EventRepository(db);
    const event = await repo.create({
      code: 'X1', name: 'Show', venue: 'Hall', category: 'theatre',
      dateTime: '2030-01-01T00:00:00.000Z', price: 10, seatsAvailable: 5,
    });
    return { repo, event };
  };

  it('takes the seats when enough are left', async () => {
    const { repo, event } = await setup();
    expect(await repo.takeSeats(event.id, 5)).toBe(true);
    expect((await repo.findById(event.id))?.seatsAvailable).toBe(0);
  });

  it('refuses, and changes nothing, when not enough are left', async () => {
    const { repo, event } = await setup();
    expect(await repo.takeSeats(event.id, 6)).toBe(false);
    expect((await repo.findById(event.id))?.seatsAvailable).toBe(5);
  });
});
