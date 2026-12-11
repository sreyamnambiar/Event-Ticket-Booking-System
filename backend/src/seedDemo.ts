import { loadConfig } from './config';
import { openDatabase } from './db/database';
import { seedDemoEvents } from './bootstrap/seedDemoData';

const config = loadConfig();
const created = seedDemoEvents(openDatabase(config.databasePath));
console.log(`Added ${created} demo event(s) to ${config.databasePath}`);
