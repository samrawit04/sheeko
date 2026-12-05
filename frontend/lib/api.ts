// MOCK API. Every function here matches the contract in lib/types.ts.
// Each owner replaces their functions with real fetch() calls to the backend:
//   Person 1: PINs -> DONE, checked on the phone by lib/pinStore.ts (Option A)
//   Person 2: submitReport (still mock)
//   Person 3: aiMatch, aiAssistant (risk check + name removal live on the backend)
//             counsellor chat: getCounselors, startChat, getCase, sendMessage -> DONE, real backend (/api/chat)
//   Person 4: sendSilentAlert, staff* functions  -> DONE, real backend (see "Person 4" below)
//             getServices stays mock until Person 1's GET /api/services exists
// Nothing is saved in the browser: data lives only in memory and is gone on refresh.

import { COUNSELORS, SERVICES } from './mock';
import type { Lang } from './translations';
import type {
  CaseStatus, CaseView, Caseworker, Counselor, HarmType, MatchResult, Message,
  Referral, ReportInput, ReportResult, Risk, Service, StaffAlert, StaffCase, StaffCaseDetail,
} from './types';

const wait = (ms = 600) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toTimeString().slice(0, 5);

// In-memory store for reports made with the mock submitReport() (until Person 1's POST /api/reports exists).
// Chats are real: they live on the server, see "Counsellor chat" below.
const cases = new Map<string, CaseView>();

// ---------- Person 3: AI helpers (mock logic) ----------
// Danger words in all four app languages (Amharic, English, Afaan Oromoo, Tigrinya). Any match = high risk.
// Oromo and Tigrinya words: have a native speaker check and extend this list.
const DANGER_WORDS = [
  'knife', 'kill', 'tonight', 'locked', 'gun',
  'ይገድለኛል', 'ሊገድለኝ', 'ይገድላል', 'ቢላ', 'ዛሬ ማታ', 'ቆልፎ', 'ሽጉጥ', 'አደጋ ላይ',
  'ajjeesa', 'na ajjeesa', 'billaa', 'qawwee', 'balaa irra', "halkan har'aa", 'cufee',
  'ክቐትለኒ', 'ክቐትል', 'ቢለዋ', 'ብረት', 'ሓደጋ', 'ሎሚ ምሸት', 'ዓጽዩኒ',
];

export function mockRisk(text: string, harms: HarmType[] = []): Risk {
  const t = text.toLowerCase();
  if (DANGER_WORDS.some((w) => t.includes(w)) || harms.includes('trafficking')) return 'high';
  if (harms.includes('sexual') || harms.includes('physical')) return 'medium';
  return 'low';
}

function pickCounselor(text: string, needs: string[]): { c: Counselor; am: string } {
  const t = (text + ' ' + needs.join(' ')).toLowerCase();
  const has = (...w: string[]) => w.some((x) => t.includes(x));
  if (has('photo', 'picture', 'telegram', 'tiktok', 'facebook', 'blackmail', 'online', 'ፎቶ', 'ምስል', 'ቴሌግራም', 'ቲክቶክ', 'ፌስቡክ', 'ኦንላይን', 'ማስፈራሪያ'))
    return { c: COUNSELORS[1], am: 'ስለ ፎቶ ወይም ኦንላይን ጥቃት ስለጠቀሱ፣ ሜሮን በዚህ ጉዳይ የተካነች ጠበቃ ናት።' };
  if (has('rape', 'injur', 'pregnan', 'hospital', 'ደፈረ', 'እርጉዝ', 'እርግዝና', 'ጉዳት', 'ቆሰል', 'ሆስፒታል', 'ጤና', 'ሰውነ'))
    return { c: COUNSELORS[4], am: 'በሰውነትዎ ላይ ስለደረሰው ጉዳት ስለጠቀሱ፣ ዶ/ር ሊዲያ በምስጢር የሕክምና እርዳታ ሊሰጡዎት ይችላሉ።' };
  if (has('right', 'divorce', 'children', 'court', 'law', 'police', 'መብት', 'ፍቺ', 'ልጆ', 'ፍርድ', 'ሕግ', 'ጠበቃ', 'ፖሊስ'))
    return { c: COUNSELORS[0], am: 'ስለ መብትዎ ስለጠየቁ፣ ሐና በቤተሰብ ሕግና በጥበቃ ትዕዛዝ የምትረዳ ጠበቃ ናት።' };
  if (has('shelter', 'money', 'leave', 'nowhere', 'መጠለያ', 'ገንዘብ', 'ብር', 'መሄጃ', 'ቤት የለኝ', 'የምሄድበት'))
    return { c: COUNSELORS[3], am: 'ደህና ቦታ ወይም ተግባራዊ እርዳታ ስለሚያስፈልግዎ፣ ትዕግስት ቀጣይ እርምጃዎችን ከእርስዎ ጋር ታቅዳለች።' };
  return { c: COUNSELORS[2], am: 'ሰላማዊት የሥነ-ልቦና ባለሙያ ናት። ያለ ፍርድ ታዳምጥዎታለች፣ ደህንነት እንዲሰማዎትም ትረዳዎታለች።' };
}

export async function aiMatch(story: string, needs: string[]): Promise<MatchResult> {
  await wait(1200);
  const { c, am } = pickCounselor(story, needs);
  return {
    counselor: c,
    reasonAm: am,
    reasonEn: '',
    urgency: mockRisk(story),
    summaryForCounselor: story.trim()
      ? story.trim().slice(0, 140).replace(/\b0?9\d{8}\b/g, '██████████') + (story.length > 140 ? '…' : '')
      : 'ዝርዝር ገና አላጋራችም። የምትፈልገው፦ ' + (needs.join('፣ ') || 'አልተገለጸም') + '።',
  };
}

export type AssistantAction = 'urgent' | 'report' | 'talk' | 'inperson';
export interface AssistantReply { text: string; actions?: AssistantAction[] }

// Real AI: calls the NestJS backend (POST /ai/assistant). The API key stays on the server.
// If the backend is unreachable, falls back to the mock replies below so the demo never breaks.
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export interface ChatTurn { role: 'user' | 'assistant'; text: string }

// `lang` is the language picked in the app; the AI replies in it (or in the language she writes in).
export async function aiAssistant(mode: 'shop' | 'safe', history: ChatTurn[], lang: Lang = 'am'): Promise<AssistantReply> {
  try {
    const res = await fetch(`${API_URL}/ai/assistant`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ mode, lang, messages: history.slice(-12) }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { reply: string; actions?: AssistantAction[] };
    return { text: data.reply, actions: data.actions?.length ? data.actions : undefined };
  } catch {
    return mockAssistant(mode, history[history.length - 1]?.text ?? '');
  }
}

// Voice → text via the backend (Gemini). Returns ok:false if nothing was understood
// or the backend is unreachable — the UI then asks her to type or call 7711.
export async function transcribeVoice(wavBase64: string, lang: Lang = 'am'): Promise<{ transcript: string; ok: boolean }> {
  try {
    const res = await fetch(`${API_URL}/ai/voice`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ audio: wavBase64, mimeType: 'audio/wav', lang }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as { transcript: string; ok: boolean };
  } catch {
    return { transcript: '', ok: false };
  }
}

async function mockAssistant(mode: 'shop' | 'safe', message: string): Promise<AssistantReply> {
  await wait(900);
  const t = message.toLowerCase();
  const has = (...w: string[]) => w.some((x) => t.includes(x));
  if (mode === 'shop') {
    if (has('ሰርግ', 'ሠርግ', 'wedding', 'ግብዣ')) return { text: 'ለሠርግ «የሠርግ ሀበሻ ቀሚስ — ወርቃማ ጥልፍ»ን ከ«የወርቅ ጠብታ ጉትቻ» ጋር ይሞክሩ። ሁለቱም በክምችት አሉ።' };
    if (has('ስጦታ', 'gift')) return { text: '«የጽጌረዳ ሽቶ» በብዛት የሚሸጥ ምርጥ ስጦታ ነው። አሁን 23% ቅናሽ አለው።' };
    if (has('ጉትቻ', 'ጌጣጌጥ', 'earring')) return { text: 'የጉትቻ ስብስባችን ከ760 ብር ይጀምራል። «የክብ ወርቅ ጉትቻ» በጣም ተወዳጅ ነው።' };
    return { text: 'ልብስ፣ ጌጣጌጥ ወይም የውበት ምርቶችን እንዲያገኙ ልረዳዎ እችላለሁ። ዛሬ ምን እየፈለጉ ነው?' };
  }
  if (mockRisk(message) === 'high')
    return { text: 'አሁን አደጋ ላይ ሊሆኑ ይችላሉ። እባክዎ 991 ወይም 7711 ይደውሉ፣ ወይም ጸጥ ያለ ማንቂያ ይላኩ።', actions: ['urgent'] };
  if (has('ሪፖርት', 'report', 'ማመልከት'))
    return { text: 'ያለ ስም ሪፖርት ማድረግ ይችላሉ። ሁሉም ጥያቄዎች በፍላጎት ናቸው፤ ለመከታተል ሚስጥራዊ ኮድ ያገኛሉ።', actions: ['report'] };
  if (has('የት', 'ሆስፒታል', 'ፖሊስ', 'ቦታ', 'where'))
    return { text: 'በአካል እርዳታ የሚሰጡ በአቅራቢያዎ ያሉ ቦታዎች፦ የአንድ ማዕከል አገልግሎት፣ ፖሊስ ጣቢያና የሕግ ድጋፍ።', actions: ['inperson'] };
  return {
    text: 'ሰላም። ከእርስዎ ጋር ነኝ። ከአማካሪ ወይም ከጠበቃ ጋር መነጋገር፣ የሆነውን ሪፖርት ማድረግ፣ ወይም በአቅራቢያዎ እርዳታ ማግኘት ይችላሉ። የትኛው ይሻልዎታል?',
    actions: ['talk', 'report', 'inperson'],
  };
}

// ---------- Person 2: report, case, chat ----------
const WORDS = ['ROSE', 'SUN', 'RIVER', 'STAR', 'COFFEE', 'MOON', 'LION', 'TREE'];
function newCode() {
  const w = () => WORDS[Math.floor(Math.random() * WORDS.length)];
  return `${w()}-${String(Math.floor(Math.random() * 90) + 10)}-${w()}`;
}

function referralsFor(harms: HarmType[]): Referral[] {
  const r: Referral[] = [{ name: 'የሴቶች የሕግ ድጋፍ', what: 'ነፃ የሕግ ምክርና የጥበቃ ትዕዛዝ', phone: '7711' }];
  if (harms.includes('sexual') || harms.includes('physical'))
    r.push({ name: 'የአንድ ማዕከል አገልግሎት', what: 'ሕክምና፣ ማስረጃና የምክር አገልግሎት በአንድ ቦታ', phone: '7711' });
  if (harms.includes('trafficking')) r.push({ name: 'የሕገወጥ ዝውውር መስመር', what: 'ለሕገወጥ ዝውውርና ለግዳጅ ሥራ', phone: '8797' });
  if (harms.includes('sexual')) r.push({ name: 'ኤምኤስአይ ኢትዮጵያ', what: 'የሥነ-ተዋልዶ ጤና', phone: '8844' });
  return r.slice(0, 3);
}

export async function submitReport(input: ReportInput): Promise<ReportResult> {
  await wait(1500); // real version: encrypt on the phone, then POST /reports
  const code = newCode();
  const risk = mockRisk(input.story, input.harms);
  cases.set(code, {
    code,
    status: 'received',
    messages: [{ from: 'system', text: 'ሪፖርትዎ ደርሷል። ባለሙያ እዚህ ይመልስልዎታል።', time: now() }],
  });
  return { code, risk, referrals: referralsFor(input.harms) };
}

// ---------- Person 4: real backend (NestJS, /api/auth, /api/dashboard, /api/alerts) ----------
export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

async function call<T>(path: string, init: RequestInit & { code?: string; token?: string } = {}): Promise<T> {
  const { code, token, headers, ...rest } = init;
  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    cache: 'no-store',
    headers: {
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(code ? { 'X-Case-Code': code.trim() } : {}), // her case code: header only, never the URL
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    throw new ApiError(res.status, msg ?? res.statusText);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}
const post = <T>(path: string, body: unknown, extra: { code?: string; token?: string } = {}) =>
  call<T>(path, { method: 'POST', body: JSON.stringify(body), ...extra });

// ---------- Person 3: counsellor chat (real backend, /api/counsellors and /api/chat) ----------
// Her case code is the only key to her chat: sent in the X-Case-Code header, never in the URL, never saved on the phone.
// Errors are thrown (ApiError) so screens can tell her when something did not go through; no silent mock fallback.

export function getCounselors(): Promise<Counselor[]> {
  return call('/api/counsellors');
}

/** Starts an anonymous chat with the counsellor she chose. The summary is sent only if she agreed to share it. */
export function startChat(counselorId: string, shareSummary: boolean, summary: string): Promise<CaseView> {
  return post('/api/chat', { counsellorId: counselorId, shareSummary, ...(shareSummary && summary.trim() ? { summary: summary.trim() } : {}) });
}

/** Her chat by code, or null if the code is unknown. Network/server problems throw. */
export async function getCase(code: string): Promise<CaseView | null> {
  const local = cases.get(code.trim().toUpperCase()); // a report made with the mock submitReport()
  if (local) return { ...local, messages: [...local.messages] };
  try {
    return await call<CaseView>('/api/chat', { code });
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export async function sendMessage(code: string, text: string, voice = false): Promise<Message[]> {
  const local = cases.get(code);
  if (local) {
    local.messages.push({ from: 'me', text, time: now(), voice });
    return [...local.messages];
  }
  return post('/api/chat/messages', { text }, { code });
}

/** She can withdraw (or give) consent to share her summary at any time. */
export function setSummaryConsent(code: string, consent: boolean): Promise<{ consent: boolean }> {
  return call('/api/chat/consent', { method: 'PATCH', body: JSON.stringify({ consent }), code });
}

/** F6 silent alert / F16 emergency PIN. The server sends the SMS (mock) and alerts the dashboard.
 *  Trusted contacts' numbers are never stored; location is sent only because she triggered the alert. */
export function sendSilentAlert(opts: {
  source?: 'silent_alert' | 'emergency_pin';
  contacts?: string[];
  location?: { lat: number; lng: number };
  code?: string;
} = {}): Promise<{ sentTo: number }> {
  const { code, ...body } = opts;
  return post('/api/alerts', body, { code });
}

// ---------- In person (mock list until Person 1's GET /api/services exists) ----------

function km(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad, dLng = (bLng - aLng) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

// Distance is computed on the phone; the location is never sent anywhere.
export function getServices(lat: number, lng: number): (Service & { km: number })[] {
  return SERVICES.map((s) => ({ ...s, km: km(lat, lng, s.lat, s.lng) })).sort((a, b) => a.km - b.km);
}

// ---------- Person 4: caseworker dashboard (needs the token from staffLogin) ----------
// The token lives in memory only: reloading the page signs the caseworker out.
export function staffLogin(username: string, password: string): Promise<{ accessToken: string; expiresIn: number; caseworker: Caseworker }> {
  return post('/api/auth/login', { username, password });
}

/** Her organisation's cases plus unassigned ones: urgent alerts first, then high → low risk, newest first. */
export function staffListCases(token: string): Promise<StaffCase[]> {
  return call('/api/dashboard/cases', { token });
}

export function staffGetCase(token: string, id: string): Promise<StaffCaseDetail> {
  return call(`/api/dashboard/cases/${id}`, { token });
}

/** Writes into the same messages the survivor's chat reads (Person 3). */
export function staffReply(token: string, id: string, text: string): Promise<Message[]> {
  return post(`/api/dashboard/cases/${id}/reply`, { text }, { token });
}

export function staffUpdate(token: string, id: string, change: { status?: CaseStatus; referTo?: string; note?: string }): Promise<StaffCaseDetail> {
  return call(`/api/dashboard/cases/${id}`, { method: 'PATCH', body: JSON.stringify(change), token });
}

export function staffAlerts(token: string): Promise<StaffAlert[]> {
  return call('/api/dashboard/alerts', { token });
}

export function staffAckAlert(token: string, alertId: string): Promise<{ ok: true }> {
  return call(`/api/dashboard/alerts/${alertId}/ack`, { method: 'POST', token });
}
