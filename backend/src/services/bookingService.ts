import { Clock } from '../clock';
import { Transactor } from '../db/transaction';
import { Booking, BookingView } from '../domain/booking';
import { hasStarted } from '../domain/event';
import { fromCents, toCents } from '../domain/money';
import { ConflictError, ForbiddenError, NotFoundError } from '../errors';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly transactor: Transactor,
    private readonly clock: Clock,
  ) {}

  book(userId: number, eventId: number, tickets: number): BookingView {
    const booking = this.transactor.run(() => {
      const event = this.events.findById(eventId);
      if (!event) throw new NotFoundError(`Event ${eventId} not found`, 'EVENT_NOT_FOUND');
      if (hasStarted(event, this.clock.now())) throw eventStarted('booked');

      if (!this.events.takeSeats(eventId, tickets)) {
        throw new ConflictError(
          'NOT_ENOUGH_SEATS',
          event.seatsAvailable === 0
            ? 'This event is sold out'
            : `Only ${event.seatsAvailable} seat(s) left, you asked for ${tickets}`,
        );
      }

      return this.bookings.create({
        userId,
        eventId,
        tickets,
        totalPriceCents: toCents(event.price) * tickets,
        bookedAt: this.clock.now().toISOString(),
      });
    });
    return this.toView(booking);
  }

  listForUser(userId: number): BookingView[] {
    return this.bookings.findByUser(userId).map((booking) => this.toView(booking));
  }

  cancel(userId: number, bookingId: number): BookingView {
    const cancelled = this.transactor.run(() => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw new NotFoundError(`Booking ${bookingId} not found`, 'BOOKING_NOT_FOUND');
      if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
      if (booking.status === 'cancelled') {
        throw new ConflictError('ALREADY_CANCELLED', 'This booking has already been cancelled');
      }
      if (hasStarted(booking.event, this.clock.now())) throw eventStarted('cancelled');

      this.bookings.markCancelled(bookingId);
      this.events.addSeats(booking.eventId, booking.tickets);
      return this.bookings.findById(bookingId)!;
    });
    return this.toView(cancelled);
  }

  private toView(booking: Booking): BookingView {
    const cancellable = booking.status === 'confirmed' && !hasStarted(booking.event, this.clock.now());
    return { ...booking, totalPrice: fromCents(toCents(booking.totalPrice)), cancellable };
  }
}

function eventStarted(action: 'booked' | 'cancelled'): ConflictError {
  return new ConflictError('EVENT_ALREADY_STARTED', `This event has already started and cannot be ${action}`);
}
