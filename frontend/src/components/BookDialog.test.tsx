import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TicketEvent } from '../api/types';
import { BookDialog } from './BookDialog';

const event: TicketEvent = {
  id: 7, code: 'ROCK-1', name: 'Rock Night', venue: 'City Arena', category: 'concert',
  dateTime: '2026-03-01T18:00:00.000Z', price: 50, seatsAvailable: 3,
};

describe('BookDialog', () => {
  it('starts at one ticket and shows the total', () => {
    render(<BookDialog event={event} onClose={() => {}} onConfirm={async () => {}} />);
    expect(screen.getByLabelText(/tickets/i)).toHaveValue(1);
    expect(screen.getByText(/total/i).parentElement).toHaveTextContent('50');
  });

  it('updates the total as tickets change', async () => {
    render(<BookDialog event={event} onClose={() => {}} onConfirm={async () => {}} />);
    await userEvent.click(screen.getByRole('button', { name: /more tickets/i }));
    expect(screen.getByLabelText(/tickets/i)).toHaveValue(2);
    expect(screen.getByText(/total/i).parentElement).toHaveTextContent('100');
  });

  it('cannot go below one or above the seats left', async () => {
    render(<BookDialog event={event} onClose={() => {}} onConfirm={async () => {}} />);
    expect(screen.getByRole('button', { name: /fewer tickets/i })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: /more tickets/i }));
    await userEvent.click(screen.getByRole('button', { name: /more tickets/i }));
    expect(screen.getByLabelText(/tickets/i)).toHaveValue(3);
    expect(screen.getByRole('button', { name: /more tickets/i })).toBeDisabled();
  });

  it('confirms with the chosen number of tickets', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<BookDialog event={event} onClose={() => {}} onConfirm={onConfirm} />);
    await userEvent.click(screen.getByRole('button', { name: /more tickets/i }));
    await userEvent.click(screen.getByRole('button', { name: /book 2 tickets/i }));
    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('shows the server error and stays open when booking fails', async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error('Only 1 seat(s) left, you asked for 2'));
    const onClose = vi.fn();
    render(<BookDialog event={event} onClose={onClose} onConfirm={onConfirm} />);
    await userEvent.click(screen.getByRole('button', { name: /book 1 ticket/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat(s) left');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes with the cancel button', async () => {
    const onClose = vi.fn();
    render(<BookDialog event={event} onClose={onClose} onConfirm={async () => {}} />);
    await userEvent.click(screen.getByRole('button', { name: /not now/i }));
    expect(onClose).toHaveBeenCalled();
  });
});
