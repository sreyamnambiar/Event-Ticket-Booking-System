import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { EventFilters, TicketEvent } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { AddSeatsDialog, DeleteEventDialog } from '../components/AdminDialogs';
import { BookDialog } from '../components/BookDialog';
import { EventFilterBar } from '../components/EventFilters';
import { EventFormDialog } from '../components/EventFormDialog';
import { TicketCard } from '../components/TicketCard';
import { useToast } from '../components/Toast';

type Dialog =
  | { kind: 'book'; event: TicketEvent }
  | { kind: 'form'; event?: TicketEvent }
  | { kind: 'seats'; event: TicketEvent }
  | { kind: 'delete'; event: TicketEvent }
  | null;

export function EventsPage() {
  const { user } = useAuth();
  const notify = useToast();
  const [filters, setFilters] = useState<EventFilters>({});
  const [events, setEvents] = useState<TicketEvent[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [now, setNow] = useState(() => new Date());

  // Keep "already started" accurate while the page stays open.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    try {
      setEvents(await api.searchEvents(filters));
      setLoadError('');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load events.');
    }
  }, [filters]);

  // Wait a moment after typing so we do not fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  const closeDialog = () => setDialog(null);
  const refreshAfter = (message: string) => {
    notify(message);
    closeDialog();
    void load();
  };

  const isAdmin = user?.role === 'admin';
  const adminActions = isAdmin
    ? {
        onEdit: (event: TicketEvent) => setDialog({ kind: 'form', event }),
        onAddSeats: (event: TicketEvent) => setDialog({ kind: 'seats', event }),
        onDelete: (event: TicketEvent) => setDialog({ kind: 'delete', event }),
      }
    : undefined;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold sm:text-6xl">What's on</h1>
          <p className="mt-2 max-w-prose text-lg text-slate">Pick a night, choose your tickets, and you're in.</p>
        </div>
        {isAdmin && (
          <button type="button" onClick={() => setDialog({ kind: 'form' })} className="rounded-lg bg-signal px-5 py-2.5 font-semibold text-white hover:bg-signal-dark">
            New event
          </button>
        )}
      </div>

      <EventFilterBar filters={filters} onChange={setFilters} />

      <section aria-label="Events" className="mt-8 space-y-5">
        {loadError && (
          <div role="alert" className="rounded-xl bg-white p-6">
            <p className="font-semibold text-signal-dark">{loadError}</p>
            <button type="button" onClick={() => void load()} className="mt-2 font-semibold underline">Try again</button>
          </div>
        )}
        {!loadError && events === null && <p className="text-slate">Loading events...</p>}
        {events?.length === 0 && (
          <div className="rounded-xl bg-white p-8 text-center">
            <p className="font-display text-2xl font-bold">No events match</p>
            <p className="mt-1 text-slate">Try a different name, date range or price.</p>
          </div>
        )}
        {events?.map((event) => (
          <TicketCard key={event.id} event={event} now={now} admin={adminActions} onBook={(e) => setDialog({ kind: 'book', event: e })} />
        ))}
      </section>

      {dialog?.kind === 'book' && (
        <BookDialog
          event={dialog.event}
          onClose={closeDialog}
          onConfirm={async (tickets) => {
            await api.book(dialog.event.id, tickets);
            refreshAfter(`Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${dialog.event.name}`);
          }}
        />
      )}
      {dialog?.kind === 'form' && (
        <EventFormDialog event={dialog.event} onClose={closeDialog} onSaved={(saved) => refreshAfter(dialog.event ? `Saved ${saved.name}` : `Created ${saved.name}`)} />
      )}
      {dialog?.kind === 'seats' && (
        <AddSeatsDialog event={dialog.event} onClose={closeDialog} onSaved={(saved) => refreshAfter(`${saved.name} now has ${saved.seatsAvailable} seats`)} />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteEventDialog event={dialog.event} onClose={closeDialog} onDeleted={() => refreshAfter(`Deleted ${dialog.event.name}`)} />
      )}
    </main>
  );
}
