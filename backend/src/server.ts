import { createApp } from './app';
import { seedAdmin } from './bootstrap/seedAdmin';
import { systemClock } from './clock';
import { loadConfig } from './config';
import { openDatabase } from './db/database';

const config = loadConfig();
const db = openDatabase(config.databasePath);

if (config.adminEmail && config.adminPassword) {
  seedAdmin(db, config.adminEmail, config.adminPassword);
  console.log(`Admin account ready: ${config.adminEmail}`);
}

const app = createApp({
  db,
  clock: systemClock,
  jwtSecret: config.jwtSecret,
  jwtExpiresIn: config.jwtExpiresIn,
});

app.listen(config.port, () => {
  console.log(`Ticket booking API listening on http://localhost:${config.port}`);
});
