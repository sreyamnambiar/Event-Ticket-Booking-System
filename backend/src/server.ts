import { createApp } from './app';
import { seedAdmin } from './bootstrap/seedAdmin';
import { systemClock } from './clock';
import { loadConfig } from './config';
import { openDatabase } from './db/database';

async function startServer(): Promise<void> {
  const config = loadConfig();
  const db = await openDatabase(config.databaseUrl);

  if (config.adminEmail && config.adminPassword) {
    await seedAdmin(db, config.adminEmail, config.adminPassword);
    console.log(`Admin account ready: ${config.adminEmail}`);
  }

  const app = createApp({
    db,
    clock: systemClock,
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
  });

  app.listen(config.port, () => {
    console.log(`Ticket booking API listening on port ${config.port}`);
  });
}

startServer().catch((error: unknown) => {
  console.error('Unable to start ticket booking API', error);
  process.exitCode = 1;
});
