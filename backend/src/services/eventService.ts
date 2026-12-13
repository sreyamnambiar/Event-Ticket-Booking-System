import { Clock } from '../clock';
import { QueryExecutor, Transactor } from '../db/transaction';
import { isUniqueViolation } from '../db/postgresErrors';
import { EventSearchFilters, TicketEvent } from '../domain/event';
import { ConflictError, NotFoundError, ValidationError } from '../errors';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventChanges, EventRepository, NewEvent } from '../repositories/eventRepository';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly transactor: Transactor,
    private readonly clock: Clock,
  ) {}

  async create(input: NewEvent): Promise<TicketEvent> {
    this.assertInFuture(input.dateTime);
    await this.assertCodeFree(input.code);
    try {
      return await this.events.create(input);
    } catch (error) {
      // Two admins creating the same code at the same moment: the DB constraint wins.
      if (isUniqueViolation(error)) throw codeTaken(input.code);
      throw error;
    }
  }

  listUpcoming(): Promise<TicketEvent[]> {
    return this.events.findUpcoming(this.clock.now());
  }

  search(filters: EventSearchFilters): Promise<TicketEvent[]> {
    return this.events.findUpcoming(this.clock.now(), filters);
  }

  async update(id: number, changes: EventChanges): Promise<TicketEvent> {
    await this.getOrThrow(id);
    if (changes.dateTime) this.assertInFuture(changes.dateTime);
    if (changes.code) await this.assertCodeFree(changes.code, id);
    try {
      const updated = await this.events.update(id, changes);
      if (!updated) throw new NotFoundError(`Event ${id} not found`, 'EVENT_NOT_FOUND');
      return updated;
    } catch (error) {
      if (isUniqueViolation(error) && changes.code) throw codeTaken(changes.code);
      throw error;
    }
  }

  delete(id: number): Promise<void> {
    return this.transactor.run(async (client) => {
      await this.getOrThrow(id, client);
      if ((await this.bookings.countConfirmedForEvent(id, client)) > 0) {
        throw new ConflictError(
          'EVENT_HAS_BOOKINGS',
          'This event still has confirmed bookings. Cancel them before deleting the event.',
        );
      }
      // Only cancelled bookings are left; they cannot outlive the event they point at.
      await this.bookings.deleteForEvent(id, client);
      await this.events.delete(id, client);
    });
  }

  async addSeats(id: number, seats: number): Promise<TicketEvent> {
    await this.getOrThrow(id);
    await this.events.addSeats(id, seats);
    return this.getOrThrow(id);
  }

  private async getOrThrow(id: number, executor?: QueryExecutor): Promise<TicketEvent> {
    const event = await this.events.findById(id, executor);
    if (!event) throw new NotFoundError(`Event ${id} not found`, 'EVENT_NOT_FOUND');
    return event;
  }

  private async assertCodeFree(code: string, ignoreEventId?: number): Promise<void> {
    const existing = await this.events.findByCode(code);
    if (existing && existing.id !== ignoreEventId) throw codeTaken(code);
  }

  private assertInFuture(dateTime: string): void {
    if (new Date(dateTime).getTime() <= this.clock.now().getTime()) {
      throw new ValidationError('dateTime: an event must be scheduled in the future');
    }
  }
}

function codeTaken(code: string): ConflictError {
  return new ConflictError('EVENT_CODE_TAKEN', `An event with code "${code}" already exists`);
}
