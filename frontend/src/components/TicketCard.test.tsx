import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TicketEvent } from '../api/types';
import { TicketCard } from './TicketCard';

const event: TicketEvent = {
  id: 7, code: 'ROCK-1', name: 'Rock Night', venue: 'City Arena', category: 'concert',
  dateTime: '2026-03-01T18:00:00.000Z', price: 50, seatsAvailable: 12,
};
const earlier = new Date('2026-01-01T00:00:00Z');

describe('TicketCard', () => {
  it('shows the event details', () => {
    render(<TicketCard event={event} now={earlier} onBook={() => {}} />);

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('City Arena')).toBeInTheDocument();
    expect(screen.getByText(/12 seats left/i)).toBeInTheDocument();
  });

  it('lets the user book an open event', async () => {
    const onBook = vi.fn();
    render(<TicketCard event={event} now={earlier} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /book/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables the button when the event is sold out', () => {
    render(<TicketCard event={{ ...event, seatsAvailable: 0 }} now={earlier} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables the button when the event has already started', () => {
    render(<TicketCard event={event} now={new Date('2026-03-01T18:00:00Z')} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });

  it('only shows admin controls when admin actions are passed in', () => {
    const { rerender } = render(<TicketCard event={event} now={earlier} onBook={() => {}} />);
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();

    rerender(
      <TicketCard
        event={event}
        now={earlier}
        onBook={() => {}}
        admin={{ onEdit: () => {}, onDelete: () => {}, onAddSeats: () => {} }}
      />,
    );
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
  });
});
