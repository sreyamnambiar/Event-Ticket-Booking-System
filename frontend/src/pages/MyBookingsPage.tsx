import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { Booking } from '../api/types';
import { useToast } from '../components/Toast';
import { formatLongDate, formatPrice } from '../lib/events';

export function MyBookingsPage() {
  const notify = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState('');
  const [confirmingId, setConfirmingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your bookings.');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function cancel(booking: Booking) {
    try {
      await api.cancelBooking(booking.id);
      notify(`Cancelled your booking for ${booking.event.name}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not cancel the booking.', 'error');
    }
    setConfirmingId(null);
    void load();
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <h1 className="mb-8 text-4xl font-extrabold sm:text-6xl">My bookings</h1>

      {error && <p role="alert" className="rounded-xl bg-white p-6 font-semibold text-signal-dark">{error}</p>}
      {!error && bookings === null && <p className="text-slate">Loading your bookings...</p>}
      {bookings?.length === 0 && (
        <div className="rounded-xl bg-white p-8 text-center">
          <p className="font-display text-2xl font-bold">No bookings yet</p>
          <Link to="/" className="mt-2 inline-block font-semibold text-signal-dark underline">Browse events</Link>
        </div>
      )}

      <ul className="space-y-4">
        {bookings?.map((b) => (
          <li key={b.id} className={`flex flex-col gap-4 rounded-xl bg-white p-5 sm:flex-row sm:items-center sm:justify-between ${b.status === 'cancelled' ? 'opacity-70' : ''}`}>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-bold">{b.event.name}</h2>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${b.status === 'confirmed' ? 'bg-mint/15 text-mint' : 'bg-slate/15 text-slate'}`}>
                  {b.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
                </span>
              </div>
              <p className="mt-1 text-slate">{b.event.venue} | {formatLongDate(b.event.dateTime)}</p>
              <p className="mt-1 text-sm text-slate">
                {b.tickets} {b.tickets === 1 ? 'ticket' : 'tickets'} | Booked {formatLongDate(b.bookedAt)}
              </p>
            </div>
            <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
              <p className="font-display text-2xl font-extrabold">{formatPrice(b.totalPrice)}</p>
              {b.cancellable && confirmingId !== b.id && (
                <button type="button" onClick={() => setConfirmingId(b.id)} className="rounded-lg border border-signal/40 px-4 py-2 font-semibold text-signal-dark hover:bg-signal hover:text-white">
                  Cancel booking
                </button>
              )}
              {confirmingId === b.id && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => setConfirmingId(null)} className="rounded-lg border border-ink/20 px-3 py-2 font-semibold hover:bg-paper">Keep it</button>
                  <button type="button" onClick={() => void cancel(b)} className="rounded-lg bg-signal-dark px-3 py-2 font-semibold text-white">Yes, cancel</button>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
