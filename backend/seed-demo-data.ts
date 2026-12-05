import pkg from 'pg';
const { Client } = pkg as any;
import crypto from 'crypto';

process.loadEnvFile('.env');

const client = new Client({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT ?? '5432'),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: { rejectUnauthorized: false },
});

await client.connect();

const secret = process.env.CASE_CODE_SECRET ?? '';

async function createCase(codeStr: string) {
  const codeHmac = crypto.createHmac('sha256', secret).update(codeStr).digest();

  try {
    const result = await client.query(
      'INSERT INTO cases (code_hmac) VALUES ($1) RETURNING id',
      [codeHmac],
    );

    const caseId = result.rows[0].id;
    console.log(`✓ Created empty case: ${codeStr} (ID: ${caseId})`);
  } catch (err: any) {
    if (err.code === '23505') {
      console.log(`⚠ Case ${codeStr} already exists, skipping`);
    } else {
      throw err;
    }
  }
}

// Create empty demo cases (no pre-seeded messages)
// Live chat will start when survivor sends first message
await createCase('ROSE-61-STAR');
await createCase('ROSE-47-SUN');
await createCase('LILY-23-MOON');
await createCase('HOPE-99-DAWN');
await createCase('STAR-55-LIGHT');

console.log('\n✅ Demo cases created (ready for live chat)!');
await client.end();
