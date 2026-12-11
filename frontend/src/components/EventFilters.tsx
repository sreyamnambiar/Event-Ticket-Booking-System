import { CATEGORIES, EventFilters } from '../api/types';

interface Props {
  filters: EventFilters;
  onChange: (filters: EventFilters) => void;
}

const inputClass = 'w-full rounded-lg border border-ink/20 bg-white px-3 py-2';

export function EventFilterBar({ filters, onChange }: Props) {
  const set = (key: keyof EventFilters) => (e: { target: { value: string } }) =>
    onChange({ ...filters, [key]: e.target.value });
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <form role="search" aria-label="Filter events" onSubmit={(e) => e.preventDefault()} className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Field label="Event name" className="col-span-2">
        <input type="search" value={filters.name ?? ''} onChange={set('name')} placeholder="Search by name" className={inputClass} />
      </Field>
      <Field label="Venue" className="col-span-2">
        <input type="search" value={filters.venue ?? ''} onChange={set('venue')} placeholder="Search by venue" className={inputClass} />
      </Field>
      <Field label="Category">
        <select value={filters.category ?? ''} onChange={set('category')} className={`${inputClass} capitalize`}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="From date">
        <input type="date" value={filters.from ?? ''} onChange={set('from')} className={inputClass} />
      </Field>
      <Field label="To date">
        <input type="date" value={filters.to ?? ''} onChange={set('to')} className={inputClass} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Min price">
          <input type="number" min={0} value={filters.minPrice ?? ''} onChange={set('minPrice')} className={inputClass} />
        </Field>
        <Field label="Max price">
          <input type="number" min={0} value={filters.maxPrice ?? ''} onChange={set('maxPrice')} className={inputClass} />
        </Field>
      </div>
      {hasFilters && (
        <button type="button" onClick={() => onChange({})} className="col-span-2 justify-self-start text-sm font-semibold text-signal-dark underline md:col-span-4">
          Clear filters
        </button>
      )}
    </form>
  );
}

export function Field(props: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block text-sm font-semibold ${props.className ?? ''}`}>
      <span className="mb-1 block">{props.label}</span>
      {props.children}
    </label>
  );
}
