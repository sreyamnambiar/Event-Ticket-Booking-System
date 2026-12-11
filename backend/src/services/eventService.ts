import { Clock } from '../clock';
import { Transactor } from '../db/transaction';
import { isUniqueViolation } from '../db/sqliteErrors';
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

  create(input: NewEvent): TicketEvent {
    this.assertInFuture(input.dateTime);
    this.assertCodeFree(input.code);
    try {
      return this.events.create(input);
    } catch (error) {
      // Two admins creating the same code at the same moment: the DB constraint wins.
      if (isUniqueViolation(error)) throw codeTaken(input.code);
      throw error;
    }
  }

  listUpcoming(): TicketEvent[] {
    return this.events.findUpcoming(this.clock.now());
  }

  search(filters: EventSearchFilters): TicketEvent[] {
    return this.events.findUpcoming(this.clock.now(), filters);
  }

  update(id: number, changes: EventChanges): TicketEvent {
    this.getOrThrow(id);
    if (changes.dateTime) this.assertInFuture(changes.dateTime);
    if (changes.code) this.assertCodeFree(changes.code, id);
    try {
      return this.events.update(id, changes)!;
    } catch (error) {
      if (isUniqueViolation(error) && changes.code) throw codeTaken(changes.code);
      throw error;
    }
  }

  delete(id: number): void {
    this.transactor.run(() => {
      this.getOrThrow(id);
      if (this.bookings.countConfirmedForEvent(id) > 0) {
        throw new ConflictError(
          'EVENT_HAS_BOOKINGS',
          'This event still has confirmed bookings. Cancel them before deleting the event.',
        );
      }
      // Only cancelled bookings are left; they cannot outlive the event they point at.
      this.bookings.deleteForEvent(id);
      this.events.delete(id);
    });
  }

  addSeats(id: number, seats: number): TicketEvent {
    this.getOrThrow(id);
    this.events.addSeats(id, seats);
    return this.getOrThrow(id);
  }

  private getOrThrow(id: number): TicketEvent {
    const event = this.events.findById(id);
    if (!event) throw new NotFoundError(`Event ${id} not found`, 'EVENT_NOT_FOUND');
    return event;
  }

  private assertCodeFree(code: string, ignoreEventId?: number): void {
    const existing = this.events.findByCode(code);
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
