// Shapes shared between team members. Change only after telling the team.

/**
 * reports.content_ciphertext holds encryptJson(ReportContent). Written by Person 1 (POST /api/reports),
 * read by Person 4 (dashboard). `story` must already be redacted (Person 2's redact()).
 */
export interface ReportContent {
  reporter?: 'self' | 'other' | null;
  harms?: string[]; // 'physical' | 'sexual' | 'emotional' | 'economic' | 'online' | 'harmful_practice' | 'trafficking' | 'other'
  when?: string | null;
  region?: string | null;
  setting?: string | null;
  story?: string; // redacted
  wish?: 'record' | 'talk' | 'formal' | null;
}

/** case_notes.content_ciphertext holds encryptJson(CaseNoteContent). Person 4. */
export interface CaseNoteContent {
  kind: 'status' | 'referral' | 'note';
  detail: string;
}

// The database uses these statuses; the frontend shows the other names.
export const DB_STATUS = ['open', 'in_progress', 'referred', 'closed'] as const;
export type DbStatus = (typeof DB_STATUS)[number];
export const API_STATUS = ['received', 'reviewed', 'referred', 'closed'] as const;
export type ApiStatus = (typeof API_STATUS)[number];

const toApiMap: Record<DbStatus, ApiStatus> = { open: 'received', in_progress: 'reviewed', referred: 'referred', closed: 'closed' };
const toDbMap: Record<ApiStatus, DbStatus> = { received: 'open', reviewed: 'in_progress', referred: 'referred', closed: 'closed' };
export const statusToApi = (s: DbStatus) => toApiMap[s];
export const statusToDb = (s: ApiStatus) => toDbMap[s];

/** messages.sender in the DB ('her' | 'counsellor') -> frontend Message.from ('me' | 'counselor'). */
export const senderToApi = (s: 'her' | 'counsellor') => (s === 'her' ? 'me' : 'counselor');
