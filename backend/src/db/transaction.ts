import { Pool, PoolClient } from 'pg';

export type QueryExecutor = Pool | PoolClient;

/** Runs repository calls as one all-or-nothing unit of work. */
export interface Transactor {
  run<T>(work: (client: PoolClient) => Promise<T>): Promise<T>;
}

export function postgresTransactor(db: Pool): Transactor {
  return {
    async run<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
      const client = await db.connect();
      let transactionStarted = false;
      try {
        await client.query('BEGIN');
        transactionStarted = true;
        const result = await work(client);
        await client.query('COMMIT');
        transactionStarted = false;
        return result;
      } catch (error) {
        if (transactionStarted) await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
