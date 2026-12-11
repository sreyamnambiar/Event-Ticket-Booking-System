import { FormEvent, useState } from 'react';
import { api } from '../api/client';
import { CATEGORIES, Category, TicketEvent } from '../api/types';
import { fromDateTimeLocal, toDateTimeLocal } from '../lib/events';
import { Field } from './EventFilters';
import { Modal } from './Modal';

interface Props {
  /** Pass an event to edit it; leave out to create a new one. */
  event?: TicketEvent;
  onClose: () => void;
  onSaved: (event: TicketEvent) => void;
}

const inputClass = 'w-full rounded-lg border border-ink/20 px-3 py-2 font-normal';

function defaultStart(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setHours(19, 0, 0, 0);
  return toDateTimeLocal(d.toISOString());
}

export function EventFormDialog({ event, onClose, onSaved }: Props) {
  const [code, setCode] = useState(event?.code ?? '');
  const [name, setName] = useState(event?.name ?? '');
  const [venue, setVenue] = useState(event?.venue ?? '');
  const [category, setCategory] = useState<Category>(event?.category ?? 'concert');
  const [dateTime, setDateTime] = useState(event ? toDateTimeLocal(event.dateTime) : defaultStart());
  const [price, setPrice] = useState(String(event?.price ?? ''));
  const [seats, setSeats] = useState('100');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const details = { code, name, venue, category, dateTime: fromDateTimeLocal(dateTime), price: Number(price) };
    try {
      const saved = event
        ? await api.updateEvent(event.id, details)
        : await api.createEvent({ ...details, seatsAvailable: Number(seats) });
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the event.');
      setSaving(false);
    }
  }

  return (
    <Modal title={event ? 'Edit event' : 'New event'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label="Event code"><input required value={code} onChange={(e) => setCode(e.target.value)} className={inputClass} /></Field>
        <Field label="Name"><input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} /></Field>
        <Field label="Venue"><input required value={venue} onChange={(e) => setVenue(e.target.value)} className={inputClass} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category">
            <select value={category} onChange={(e) => setCategory(e.target.value as Category)} className={`${inputClass} capitalize`}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Ticket price">
            <input required type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} />
          </Field>
        </div>
        <Field label="Date and time">
          <input required type="datetime-local" value={dateTime} onChange={(e) => setDateTime(e.target.value)} className={inputClass} />
        </Field>
        {!event && (
          <Field label="Seats available">
            <input required type="number" min={0} step={1} value={seats} onChange={(e) => setSeats(e.target.value)} className={inputClass} />
          </Field>
        )}
        {error && <p role="alert" className="rounded-lg bg-signal/10 px-3 py-2 text-sm font-medium text-signal-dark">{error}</p>}
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-ink/20 px-4 py-2.5 font-semibold hover:bg-paper">Cancel</button>
          <button type="submit" disabled={saving} className="flex-[2] rounded-lg bg-ink px-4 py-2.5 font-semibold text-white hover:bg-signal disabled:opacity-60">
            {saving ? 'Saving...' : event ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
