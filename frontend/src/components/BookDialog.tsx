import { FormEvent, useState } from 'react';
import { TicketEvent } from '../api/types';
import { formatPrice } from '../lib/events';
import { Modal } from './Modal';

interface BookDialogProps {
  event: TicketEvent;
  onClose: () => void;
  /** Should reject with an Error whose message is safe to show the user. */
  onConfirm: (tickets: number) => Promise<void>;
}

export function BookDialog({ event, onClose, onConfirm }: BookDialogProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const clamp = (value: number) => Math.min(Math.max(value || 1, 1), event.seatsAvailable);

  async function handleSubmit(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await onConfirm(tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed. Try again.');
      setSubmitting(false);
    }
  }

  return (
    <Modal title={event.name} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <p className="text-slate">{event.venue}</p>

        <div>
          <label htmlFor="ticket-count" className="mb-2 block font-semibold">
            Number of tickets
          </label>
          <div className="flex items-center gap-3">
            <StepButton label="Fewer tickets" symbol="-" disabled={tickets <= 1} onClick={() => setTickets(clamp(tickets - 1))} />
            <input
              id="ticket-count"
              type="number"
              min={1}
              max={event.seatsAvailable}
              value={tickets}
              onChange={(e) => setTickets(clamp(Number(e.target.value)))}
              className="w-20 rounded-lg border border-ink/20 py-2 text-center text-lg font-semibold"
            />
            <StepButton label="More tickets" symbol="+" disabled={tickets >= event.seatsAvailable} onClick={() => setTickets(clamp(tickets + 1))} />
          </div>
          <p className="mt-2 text-sm text-slate">{event.seatsAvailable} left</p>
        </div>

        <div className="flex items-baseline justify-between border-t-2 border-dashed border-ink/15 pt-4">
          <span className="text-slate">Total</span>
          <span className="font-display text-3xl font-extrabold">{formatPrice(event.price * tickets)}</span>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-signal/10 px-3 py-2 text-sm font-medium text-signal-dark">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-ink/20 px-4 py-2.5 font-semibold hover:bg-paper">
            Not now
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-[2] rounded-lg bg-signal px-4 py-2.5 font-semibold text-white hover:bg-signal-dark disabled:opacity-60"
          >
            {submitting ? 'Booking...' : `Book ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function StepButton(props: { label: string; symbol: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={props.disabled}
      onClick={props.onClick}
      className="grid size-11 place-items-center rounded-full border border-ink/20 text-xl font-bold hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-inherit"
    >
      <span aria-hidden>{props.symbol}</span>
      <span className="sr-only">{props.label}</span>
    </button>
  );
}
