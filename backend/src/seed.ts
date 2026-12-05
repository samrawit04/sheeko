// `npm run db:seed` — FICTIONAL demo data for Person 4's dashboard (hackathon rule: no real survivor data).
// Safe to run again: organisations, accounts and cases that already exist are skipped.
import dataSource from './data-source.js'; // loads .env first
import { PasswordHasher } from '@nestjs/authentication';
import { encrypt, encryptJson, hashCaseCode } from './common/crypto.js';
import type { ReportContent } from './common/contract.js';

export const DEMO_PASSWORD = 'demo1234';

const ORGS = ['EWLA (demo)', '7711 Hotline (demo)'];
const CASEWORKERS = [
  { username: 'ewla', org: 'EWLA (demo)' },
  { username: 'hotline', org: '7711 Hotline (demo)' },
];

// Same fictional people as the frontend's COUNSELORS (lib/mock.ts), so the AI match finds them by name.
const COUNSELLORS = [
  { name: 'ሐና ተስፋዬ', type: 'lawyer', specialty: 'የቤተሰብ ሕግ፣ የጥበቃ ትዕዛዝ', org: 'የሴቶች የሕግ ድጋፍ ማኅበር (ሙከራ)', languages: ['አማርኛ', 'አፋን ኦሮሞ'], online: true },
  { name: 'ሜሮን አለሙ', type: 'lawyer', specialty: 'የኦንላይን ጥቃት፣ የፎቶ ማስፈራሪያ', org: 'የሴቶች የሕግ ድጋፍ ማኅበር (ሙከራ)', languages: ['አማርኛ', 'እንግሊዝኛ'], online: true },
  { name: 'ሰላማዊት በቀለ', type: 'psychologist', specialty: 'የስሜት ቁስልና የሥነ-ልቦና ድጋፍ', org: 'የአንድ ማዕከል አገልግሎት (ሙከራ)', languages: ['አማርኛ', 'ትግርኛ'], online: true },
  { name: 'ትዕግስት ኃይሌ', type: 'social_worker', specialty: 'መጠለያ፣ ገንዘብ፣ ቀጣይ እርምጃዎች', org: 'የሴቶች መጠለያ (ሙከራ)', languages: ['አማርኛ'], online: false },
  { name: 'ዶ/ር ሊዲያ መኮንን', type: 'health_worker', specialty: 'የጾታዊ ጥቃት ሕክምና፣ ጉዳት፣ እርግዝና', org: 'የአንድ ማዕከል አገልግሎት (ሙከራ)', languages: ['አማርኛ', 'አፋን ኦሮሞ'], online: true },
] as const;

type SeedCase = {
  code: string; org: string | null; risk: 'high' | 'medium' | 'low'; status: 'open' | 'in_progress' | 'referred' | 'closed';
  daysAgo: number; consent: boolean; summary?: string; report: ReportContent; urgent?: boolean; counsellor?: string;
  messages?: { from: 'her' | 'counsellor'; text: string }[];
};

const CASES: SeedCase[] = [
  { code: 'ROSE-47-SUN', org: 'EWLA (demo)', risk: 'high', status: 'in_progress', daysAgo: 0, consent: true, counsellor: 'ሐና ተስፋዬ',
    summary: 'በባለቤቷ ተደጋጋሚ አካላዊ ጥቃት፤ ትናንት ማታ ዛቻ ደርሶባታል። አሁን በዘመድ ቤት ናት።',
    report: { reporter: 'self', harms: ['physical', 'emotional'], when: 'week', region: 'አዲስ አበባ', setting: 'ቤት', wish: 'talk',
      story: 'ባለቤቴ █████ ዳግመኛ መታኝ፣ ለማንም ብናገር እንደሚጎዳኝ ተናገረ። ስልኬ █████ ነው…' },
    messages: [
      { from: 'counsellor', text: 'ሰላም። ሪፖርትዎን አግኝተናል። አሁን ደህና ነዎት?' },
      { from: 'her', text: 'አዎ፣ እህቴ ቤት ነኝ።' },
    ] },
  { code: 'RIVER-12-STAR', org: null, risk: 'high', status: 'open', daysAgo: 1, consent: true, urgent: true,
    summary: 'ገንዘብ ካልከፈለች የግል ፎቶዎቿን እንደሚያሰራጭ እየዛተባት ነው። ስክሪንሾቶች ተያይዘዋል።',
    report: { reporter: 'self', harms: ['online'], when: 'today', region: 'ኦሮሚያ', setting: 'ኦንላይን', wish: 'formal',
      story: '█████ የተባለ ሰው በቴሌግራም ፎቶዎቼን እንደሚለጥፍ ይዝታል…' } },
  { code: 'MOON-64-ROSE', org: '7711 Hotline (demo)', risk: 'high', status: 'referred', daysAgo: 2, consent: true,
    summary: 'በውጭ ሀገር ሥራ ተስፋ ተሰጥቷት ሰነዶቿ በአሠሪው ተወስደዋል።',
    report: { reporter: 'self', harms: ['trafficking'], when: 'month', region: 'ድሬዳዋ', setting: 'ሥራ ቦታ', wish: 'talk',
      story: 'ደላላው █████ ፓስፖርቴን ወሰደ…' } },
  { code: 'COFFEE-88-MOON', org: null, risk: 'medium', status: 'open', daysAgo: 0, consent: false,
    report: { reporter: 'self', harms: ['sexual'], when: 'week', region: 'አማራ', setting: 'ትምህርት ቤት', wish: 'talk',
      story: 'መምህሬ █████ በ█████ ትምህርት ቤት…' } },
  { code: 'LION-05-TREE', org: 'EWLA (demo)', risk: 'medium', status: 'open', daysAgo: 4, consent: true,
    summary: 'ባለቤቷ ደሞዟን በሙሉ ይወስዳል፣ ገንዘቧን ይቆጣጠራል።',
    report: { reporter: 'self', harms: ['economic'], when: 'ongoing', region: 'ሲዳማ', setting: 'ቤት', wish: 'record',
      story: 'ደሞዜን ከ█████ ይወስዳል…' } },
  { code: 'TREE-73-LION', org: null, risk: 'low', status: 'closed', daysAgo: 7, consent: true,
    summary: 'ከቤተሰብ አባል የሚደርስ ተደጋጋሚ ስድብና ውርደት።',
    report: { reporter: 'other', harms: ['emotional'], when: 'long', region: 'ትግራይ', setting: 'ቤት', wish: 'record',
      story: 'አማቴ █████…' } },
];

await dataSource.initialize();
try {
  const hasher = new PasswordHasher();
  const hash = await hasher.hash(DEMO_PASSWORD);
  let made = { orgs: 0, caseworkers: 0, cases: 0, counsellors: 0 };

  await dataSource.transaction(async (tx) => {
    const orgId: Record<string, string> = {};
    for (const name of ORGS) {
      const ins = await tx.query('INSERT INTO organizations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING RETURNING id', [name]);
      if (ins[0]) made.orgs++;
      orgId[name] = (await tx.query('SELECT id FROM organizations WHERE name = $1', [name]))[0].id;
    }
    for (const w of CASEWORKERS) {
      const ins = await tx.query(
        'INSERT INTO caseworkers (organization_id, username, password_hash) VALUES ($1, $2, $3) ON CONFLICT (username) DO NOTHING RETURNING id',
        [orgId[w.org], w.username, hash]);
      if (ins[0]) made.caseworkers++;
    }
    // Counsellors: added if missing, details refreshed if they already exist.
    const counsellorId: Record<string, string> = {};
    for (const [i, c] of COUNSELLORS.entries()) {
      const rows: { id: string; inserted: boolean }[] = await tx.query(
        `INSERT INTO counsellors (name, type, specialty, org, languages, online, sort) VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (name) DO UPDATE SET type = EXCLUDED.type, specialty = EXCLUDED.specialty, org = EXCLUDED.org,
           languages = EXCLUDED.languages, online = EXCLUDED.online, sort = EXCLUDED.sort
         RETURNING id, (xmax = 0) AS inserted`,
        [c.name, c.type, c.specialty, c.org, [...c.languages], c.online, i]);
      if (rows[0].inserted) made.counsellors++;
      counsellorId[c.name] = rows[0].id;
    }
    for (const c of CASES) {
      const ins: { id: string }[] = await tx.query(
        `INSERT INTO cases (code_hmac, organization_id, status, risk, summary_consent, summary_ciphertext, counsellor_id, created_at, updated_at, last_activity_at)
         VALUES ($1, $2, $3, $4, $5, $6, $8, now() - make_interval(days => $7), now() - make_interval(days => $7), now() - make_interval(days => $7))
         ON CONFLICT (code_hmac) DO NOTHING RETURNING id`,
        [hashCaseCode(c.code), c.org ? orgId[c.org] : null, c.status, c.risk, c.consent, c.consent && c.summary ? encrypt(c.summary) : null, c.daysAgo,
         c.counsellor ? counsellorId[c.counsellor] : null]);
      if (!ins[0]) {
        // Seeded before the chat existed: link the demo counsellor so the chat shows who she's talking to.
        if (c.counsellor) await tx.query('UPDATE cases SET counsellor_id = $2 WHERE code_hmac = $1 AND counsellor_id IS NULL', [hashCaseCode(c.code), counsellorId[c.counsellor]]);
        continue;
      }
      made.cases++;
      const id = ins[0].id;
      await tx.query('INSERT INTO reports (case_id, content_ciphertext) VALUES ($1, $2)', [id, encryptJson(c.report)]);
      // One minute apart, so the conversation keeps its order.
      const msgs = c.messages ?? [];
      for (const [i, m] of msgs.entries()) {
        await tx.query(
          'INSERT INTO messages (case_id, sender, content_ciphertext, created_at) VALUES ($1, $2, $3, now() - make_interval(mins => $4))',
          [id, m.from, encrypt(m.text), msgs.length - i]);
      }
      if (c.urgent) {
        await tx.query(`INSERT INTO alerts (case_id, source, contacts_count, delivery_status) VALUES ($1, 'silent_alert', 2, 'mock_sent')`, [id]);
      }
    }
  });
  console.log(`Demo data: +${made.orgs} organisations, +${made.caseworkers} caseworkers, +${made.counsellors} counsellors, +${made.cases} cases (existing ones skipped).`);
  console.log(`Logins: ${CASEWORKERS.map((w) => w.username).join(' / ')} · password ${DEMO_PASSWORD}`);
} finally {
  await dataSource.destroy();
}
