import { loadConfig } from './config';
import { openDatabase } from './db/database';
import { seedDemoEvents } from './bootstrap/seedDemoData';

async function seedDemo(): Promise<void> {
  const config = loadConfig();
  const db = await openDatabase(config.databaseUrl);
  try {
    const created = await seedDemoEvents(db);
    console.log(`Added ${created} demo event(s) to the configured PostgreSQL database`);
  } finally {
    await db.end();
  }
}

seedDemo().catch((error: unknown) => {
  console.error('Unable to seed demo events', error);
  process.exitCode = 1;
});
