// Loads backend/.env before any other module reads process.env (imported first in main.ts).
// On a host like Render the variables come from its dashboard and there is no .env file.
import { existsSync } from 'node:fs';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}
