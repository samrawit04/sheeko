import type { DatabaseService } from '../database/database.service.js';

// Fictional demo profiles, not real service providers.
const COUNSELLORS = [
  { id: 'c1', name: 'ሐና', role: 'lawyer', specialty: 'Family law', org: 'Demo legal support', languages: ['አማርኛ', 'English'], online: true },
  { id: 'c2', name: 'ሜሮን', role: 'lawyer', specialty: 'Online abuse', org: 'Demo legal support', languages: ['አማርኛ'], online: true },
  { id: 'c3', name: 'ሰላማዊት', role: 'psychologist', specialty: 'Trauma support', org: 'Demo support centre', languages: ['አማርኛ'], online: true },
  { id: 'c4', name: 'ሚሚ', role: 'psychologist', specialty: 'Emotional support', org: 'Demo support centre', languages: ['አማርኛ', 'English'], online: false },
  { id: 'c5', name: 'ትዕግስት', role: 'social_worker', specialty: 'Safety planning', org: 'Demo support centre', languages: ['አማርኛ'], online: true },
  { id: 'c6', name: 'ብርሃን', role: 'social_worker', specialty: 'Shelter support', org: 'Demo support centre', languages: ['አማርኛ'], online: false },
  { id: 'c7', name: 'ሊዲያ', role: 'health_worker', specialty: 'Health support', org: 'Demo health centre', languages: ['አማርኛ', 'English'], online: true },
  { id: 'c8', name: 'ራሄል', role: 'health_worker', specialty: 'Medical referrals', org: 'Demo health centre', languages: ['አማርኛ'], online: false },
];

export async function seedDemoCounsellors(db: DatabaseService) {
  await db.query(
    `INSERT INTO counsellors (id, name, role, specialty, org, languages, online)
     SELECT id, name, role, specialty, org, languages, online
     FROM jsonb_to_recordset($1::jsonb) AS c(
       id text, name text, role text, specialty text, org text, languages text[], online boolean
     ) ON CONFLICT (id) DO NOTHING`,
    [JSON.stringify(COUNSELLORS)],
  );
}
