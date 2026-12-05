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

// Create a test case
const secret = process.env.CASE_CODE_SECRET ?? '';
const testCode = 'ROSE-47-SUN';
const codeHmac = crypto.createHmac('sha256', secret).update(testCode).digest();

const result = await client.query(
  'INSERT INTO cases (code_hmac) VALUES ($1) RETURNING id',
  [codeHmac],
);

const caseId = result.rows[0].id;
console.log('✓ Created test case:', caseId);

// Encrypt test message
const encKey = Buffer.from(process.env.ENCRYPTION_KEY ?? '', 'hex');
const iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-256-gcm', encKey, iv);
const encrypted = Buffer.concat([cipher.update('ሪፖርት ለመጽሐፍ ታሪኬ', 'utf8'), cipher.final()]);
const authTag = cipher.getAuthTag();
const ciphertext = Buffer.concat([iv, authTag, encrypted]);

// Insert test message
await client.query(
  'INSERT INTO messages (case_id, sender, content_ciphertext) VALUES ($1, $2, $3)',
  [caseId, 'her', ciphertext],
);

console.log('✓ Inserted encrypted message');
await client.end();
