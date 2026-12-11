import { TicketEvent } from '../api/types';
import { eventState, formatPrice, splitDateTime } from '../lib/events';

export interface AdminActions {
  onEdit: (event: TicketEvent) => void;
  onDelete: (event: TicketEvent) => void;
  onAddSeats: (event: TicketEvent) => void;
}

interface TicketCardProps {
  event: TicketEvent;
  /** Passed in (not read inside) so the "already started" rule is easy to test. */
  now: Date;
  onBook: (event: TicketEvent) => void;
  admin?: AdminActions;
}

const SPINE: Record<TicketEvent['category'], string> = {
  concert: 'bg-concert',
  conference: 'bg-conference',
  sports: 'bg-sports',
  theatre: 'bg-theatre',
};

const BUTTON_LABEL = { open: 'Book', 'sold-out': 'Sold out', started: 'Started' } as const;

export function TicketCard({ event, now, onBook, admin }: TicketCardProps) {
  const state = eventState(event, now);
  const when = splitDateTime(event.dateTime);
  const seatsText = `${event.seatsAvailable} ${event.seatsAvailable === 1 ? 'seat' : 'seats'} left`;

  return (
    <article className="flex flex-col overflow-visible rounded-xl bg-white shadow-[0_2px_0_rgba(28,27,63,0.08)] sm:flex-row">
      <div className="flex flex-1 gap-4 p-5 sm:p-6">
        <span aria-hidden className={`w-1.5 shrink-0 rounded-full ${SPINE[event.category]}`} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold capitalize text-slate">
            {event.category} <span className="font-normal">| {event.code}</span>
          </p>
          <h3 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">{event.name}</h3>
          <p className="mt-2 text-slate">{event.venue}</p>
          {admin && (
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
              <AdminButton label={`Edit ${event.name}`} onClick={() => admin.onEdit(event)}>Edit</AdminButton>
              <AdminButton label={`Add seats to ${event.name}`} onClick={() => admin.onAddSeats(event)}>Add seats</AdminButton>
              <AdminButton label={`Delete ${event.name}`} onClick={() => admin.onDelete(event)} danger>Delete</AdminButton>
            </div>
          )}
        </div>
      </div>

      <div className="stub relative flex items-center justify-between gap-4 border-t-2 border-dashed border-ink/15 p-5 sm:w-64 sm:flex-col sm:items-stretch sm:border-l-2 sm:border-t-0 sm:p-6">
        <span aria-hidden className="notch notch-a" />
        <span aria-hidden className="notch notch-b" />

        <div className="flex items-baseline gap-2 sm:block">
          <p className="font-display text-5xl font-extrabold leading-none">{when.day}</p>
          <p className="font-semibold">
            {when.month}, {when.weekday}
            <span className="block font-normal text-slate">{when.time}</span>
          </p>
        </div>

        <div className="text-right sm:text-left">
          <p className="font-display text-xl font-bold">{formatPrice(event.price)}</p>
          {state === 'open' && (
            <p className={`text-sm ${event.seatsAvailable <= 5 ? 'font-semibold text-signal-dark' : 'text-slate'}`}>
              {seatsText}
            </p>
          )}
          <button
            type="button"
            disabled={state !== 'open'}
            onClick={() => onBook(event)}
            className="mt-2 w-full min-w-28 rounded-lg bg-ink px-4 py-2.5 font-semibold text-white transition-colors hover:bg-signal enabled:active:translate-y-px disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/50"
          >
            {BUTTON_LABEL[state]}
          </button>
        </div>
      </div>
    </article>
  );
}

function AdminButton(props: { label: string; onClick: () => void; danger?: boolean; children: string }) {
  return (
    <button
      type="button"
      aria-label={props.label}
      onClick={props.onClick}
      className={`rounded-md border px-3 py-1 font-medium transition-colors ${
        props.danger
          ? 'border-signal/40 text-signal-dark hover:bg-signal hover:text-white'
          : 'border-ink/20 hover:bg-ink hover:text-white'
      }`}
    >
      {props.children}
    </button>
  );
}
