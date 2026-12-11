import Database from 'better-sqlite3';

/** Runs several repository calls as one all-or-nothing unit of work. */
export interface Transactor {
  run<T>(work: () => T): T;
}

export function sqliteTransactor(db: Database.Database): Transactor {
  return {
    // better-sqlite3 transactions are synchronous, which also means two bookings
    // can never interleave: the seat check and the seat update happen together.
    run: <T>(work: () => T): T => db.transaction(work)(),
  };
}
