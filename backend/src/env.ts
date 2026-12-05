// Loads backend/.env into process.env before anything else is imported.
// Imported first in main.ts (ES modules run imports in order).
try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on real environment variables (e.g. in production).
}
