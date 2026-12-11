import { FormEvent, useState } from 'react';
import { api } from '../api/client';
import { TicketEvent } from '../api/types';
import { Field } from './EventFilters';
import { Modal } from './Modal';

export function AddSeatsDialog(props: { event: TicketEvent; onClose: () => void; onSaved: (event: TicketEvent) => void }) {
  const [seats, setSeats] = useState('10');
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      props.onSaved(await api.addSeats(props.event.id, Number(seats)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add seats.');
    }
  }

  return (
    <Modal title={`Add seats to ${props.event.name}`} onClose={props.onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-slate">{props.event.seatsAvailable} seats available right now.</p>
        <Field label="Seats to add">
          <input required type="number" min={1} step={1} value={seats} onChange={(e) => setSeats(e.target.value)} className="w-full rounded-lg border border-ink/20 px-3 py-2" />
        </Field>
        {error && <p role="alert" className="rounded-lg bg-signal/10 px-3 py-2 text-sm font-medium text-signal-dark">{error}</p>}
        <div className="flex gap-3">
          <button type="button" onClick={props.onClose} className="flex-1 rounded-lg border border-ink/20 px-4 py-2.5 font-semibold hover:bg-paper">Cancel</button>
          <button type="submit" className="flex-[2] rounded-lg bg-ink px-4 py-2.5 font-semibold text-white hover:bg-signal">Add seats</button>
        </div>
      </form>
    </Modal>
  );
}

export function DeleteEventDialog(props: { event: TicketEvent; onClose: () => void; onDeleted: () => void }) {
  const [error, setError] = useState('');

  async function handleDelete() {
    try {
      await api.deleteEvent(props.event.id);
      props.onDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the event.');
    }
  }

  return (
    <Modal title="Delete this event?" onClose={props.onClose}>
      <p className="mb-4 text-slate">
        {props.event.name} ({props.event.code}) will be removed for everyone. This cannot be undone.
      </p>
      {error && <p role="alert" className="mb-4 rounded-lg bg-signal/10 px-3 py-2 text-sm font-medium text-signal-dark">{error}</p>}
      <div className="flex gap-3">
        <button type="button" onClick={props.onClose} className="flex-1 rounded-lg border border-ink/20 px-4 py-2.5 font-semibold hover:bg-paper">Keep event</button>
        <button type="button" onClick={handleDelete} className="flex-1 rounded-lg bg-signal-dark px-4 py-2.5 font-semibold text-white hover:bg-signal">Delete event</button>
      </div>
    </Modal>
  );
}
