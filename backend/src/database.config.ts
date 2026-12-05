export function getDatabaseConfig() {
  return {
    type: 'postgres' as const,
    host: process.env.DB_HOST ?? 'dpg-dc9s7iek1f9s73fves70-a.oregon-postgres.render.com',
    port: parseInt(process.env.DB_PORT ?? '5432'),
    username: process.env.DB_USER ?? 'sheekoo_user',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME ?? 'sheekoo',
    ssl: {
      rejectUnauthorized: false,
    },
  };
}
