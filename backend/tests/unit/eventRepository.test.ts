import { openDatabase } from '../../src/db/database';
import { EventRepository } from '../../src/repositories/eventRepository';

describe('EventRepository.takeSeats', () => {
  const setup = () => {
    const repo = new EventRepository(openDatabase(':memory:'));
    const event = repo.create({
      code: 'X1', name: 'Show', venue: 'Hall', category: 'theatre',
      dateTime: '2030-01-01T00:00:00.000Z', price: 10, seatsAvailable: 5,
    });
    return { repo, event };
  };

  it('takes the seats when enough are left', () => {
    const { repo, event } = setup();
    expect(repo.takeSeats(event.id, 5)).toBe(true);
    expect(repo.findById(event.id)?.seatsAvailable).toBe(0);
  });

  it('refuses, and changes nothing, when not enough are left', () => {
    const { repo, event } = setup();
    expect(repo.takeSeats(event.id, 6)).toBe(false);
    expect(repo.findById(event.id)?.seatsAvailable).toBe(5);
  });
});
