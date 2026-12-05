// MOCK API. Every function here matches the contract in lib/types.ts.
// Each owner replaces their functions with real fetch() calls to the backend:
//   Person 1: checkPin
//   Person 2: submitReport, getCase, sendMessage, startChat
//   Person 3: aiMatch, aiAssistant (risk check + name removal live on the backend)
//   Person 4: sendSilentAlert, getServices, staff* functions
// Nothing is saved in the browser: data lives only in memory and is gone on refresh.

import { COUNSELORS, DEMO_PINS, SERVICES, STAFF_CASES } from './mock';
import type {
  CaseStatus, CaseView, Counselor, HarmType, MatchResult, Message, PinResult,
  Referral, ReportInput, ReportResult, Risk, Service, StaffCase,
} from './types';

const wait = (ms = 600) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toTimeString().slice(0, 5);

// In-memory "database" for the demo.
const cases = new Map<string, CaseView>();
cases.set('ROSE-47-SUN', {
  code: 'ROSE-47-SUN',
  status: 'reviewed',
  counselor: COUNSELORS[0],
  messages: STAFF_CASES[0].messages.concat({
    from: 'counselor',
    text: 'እናመሰግናለን። ሐና እባላለሁ፣ ጠበቃ ነኝ። መብትዎን ላስረዳዎትና የጥበቃ ትዕዛዝ እንዲያገኙ ልረዳዎት እችላለሁ። ለመነጋገር ደህና የሆነ ሰዓት መቼ ነው?',
    time: '09:24',
  }),
});
const staffCases: StaffCase[] = STAFF_CASES.map((c) => ({ ...c, messages: [...c.messages] }));

// ---------- Person 1: disguise ----------
export async function checkPin(pin: string): Promise<PinResult> {
  await wait(250);
  if (pin === DEMO_PINS.shop) return 'shop';
  if (pin === DEMO_PINS.safe) return 'safe';
  if (pin === DEMO_PINS.emergency) return 'emergency';
  return 'wrong';
}

// ---------- Person 3: AI helpers (mock logic) ----------
const DANGER_WORDS = ['knife', 'kill', 'tonight', 'locked', 'gun', 'ይገድለኛል', 'ሊገድለኝ', 'ይገድላል', 'ቢላ', 'ዛሬ ማታ', 'ቆልፎ', 'ሽጉጥ', 'አደጋ ላይ'];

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

export async function aiAssistant(mode: 'shop' | 'safe', history: ChatTurn[]): Promise<AssistantReply> {
  try {
    const res = await fetch(`${API_URL}/ai/assistant`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ mode, messages: history.slice(-12) }),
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
export async function transcribeVoice(wavBase64: string): Promise<{ transcript: string; ok: boolean }> {
  try {
    const res = await fetch(`${API_URL}/ai/voice`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ audio: wavBase64, mimeType: 'audio/wav' }),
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

// ---------- Person 3: Real integration with backend ----------
// Get counsellors from backend
export async function getCounselors(): Promise<Counselor[]> {
  try {
    const res = await fetch(`${API_URL}/api/counsellors`, {
      method: 'GET',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json() as any[];
    // Map backend counsellor format to frontend format
    return data.map((c) => ({
      id: c.id,
      name: c.name,
      role: c.type === 'lawyer' ? 'lawyer' : c.type === 'psychologist' ? 'psychologist' : c.type === 'social_worker' ? 'socialWorker' : 'health',
      org: c.org || 'EWLA',
      languages: c.languages || ['Amharic', 'English'],
      online: c.online !== false,
      specialty: c.specialty || '',
    }));
  } catch (e) {
    console.error('Failed to fetch counsellors from backend, using mock:', e);
    return COUNSELORS;
  }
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

export async function startChat(counselorId: string, shareSummary: boolean, summary: string): Promise<CaseView> {
  // Real backend call: create chat case linked to counselor
  try {
    // For now, use mock (Person 1 integration needed for real case creation)
    await wait(700);
    const counselor = COUNSELORS.find((c) => c.id === counselorId)!;
    const code = newCode();
    const view: CaseView = {
      code,
      status: 'received',
      counselor,
      messages: [
        { from: 'system', text: shareSummary ? `አጭር ማጠቃለያ ለ${counselor.name} ተጋርቷል።` : 'ምንም አልተጋራም። ሲዘጋጁ ይጀምሩ።', time: now() },
        { from: 'counselor', text: `ሰላም፣ ${counselor.name} እባላለሁ። ${shareSummary ? 'ማጠቃለያዎን አንብቤዋለሁ። ' : ''}ለማዳመጥ እዚህ ነኝ። አሁን እንዴት ነዎት?`, time: now() },
      ],
    };
    void summary;
    cases.set(code, view);
    return view;
  } catch (e) {
    console.error('Failed to start chat on backend:', e);
    throw e;
  }
}

// Get messages from backend (real integration)
export async function getCase(code: string): Promise<CaseView | null> {
  try {
    // First try real backend
    const res = await fetch(`${API_URL}/api/chat`, {
      method: 'GET',
      headers: {
        'X-Case-Code': code.trim().toUpperCase(),
        'content-type': 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    
    if (res.ok) {
      const messages = await res.json() as any[];
      // Map backend message format to frontend format
      const frontendMessages = messages.map((m) => ({
        from: m.sender === 'her' ? 'me' : m.sender === 'counsellor' ? 'counselor' : 'system',
        text: m.text,
        time: formatTime(m.createdAt),
        voice: m.voice || false,
      }));
      
      // Get stored case data (counselor, status) from memory
      const storedCase = cases.get(code);
      return {
        code,
        status: storedCase?.status || 'received',
        counselor: storedCase?.counselor,
        messages: frontendMessages,
      };
    } else if (res.status === 404) {
      return null;
    }
  } catch (e) {
    console.error('Backend failed, checking mock data:', e);
  }
  
  // Fallback to mock
  await wait(700);
  return cases.get(code.trim().toUpperCase()) ?? null;
}

// Helper to format ISO timestamp to HH:MM
function formatTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    return date.toTimeString().slice(0, 5);
  } catch {
    return now();
  }
}

// Send message to backend (real integration)
export async function sendMessage(code: string, text: string, voice = false): Promise<Message[]> {
  try {
    // Real backend call
    const res = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'X-Case-Code': code.trim().toUpperCase(),
        'content-type': 'application/json',
      },
      cache: 'no-store',
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(10_000),
    });
    
    if (res.ok) {
      const messages = await res.json() as any[];
      // Map backend message format to frontend format
      return messages.map((m) => ({
        from: m.sender === 'her' ? 'me' : m.sender === 'counsellor' ? 'counselor' : 'system',
        text: m.text,
        time: formatTime(m.createdAt),
        voice: m.voice || false,
      }));
    } else if (res.status === 404) {
      return [];
    }
  } catch (e) {
    console.error('Failed to send message to backend:', e);
  }
  
  // Fallback to mock
  await wait(300);
  const c = cases.get(code);
  if (!c) return [];
  c.messages.push({ from: 'me', text, time: now(), voice });
  // Mock counselor reply
  setTimeout(() => {
    c.messages.push({ from: 'counselor', text: 'ስለነገሩኝ አመሰግናለሁ። ብቻዎን አይደሉም። ያሉዎትን አማራጮች ላስረዳዎት?', time: now() });
  }, 2500);
  return [...c.messages];
}

// ---------- Person 4: urgent, in person, staff ----------
export async function sendSilentAlert(): Promise<{ sentTo: number }> {
  await wait(800); // real version: POST /alerts → server sends SMS + flags dashboard
  staffCases[1] = { ...staffCases[1], urgentAlert: true };
  return { sentTo: 2 };
}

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

export async function staffListCases(): Promise<StaffCase[]> {
  await wait(300);
  const order: Record<Risk, number> = { high: 0, medium: 1, low: 2 };
  return [...staffCases].sort((a, b) => order[a.risk] - order[b.risk]);
}

export async function staffReply(code: string, text: string): Promise<void> {
  await wait(300);
  const s = staffCases.find((c) => c.code === code);
  s?.messages.push({ from: 'counselor', text, time: now() });
  cases.get(code)?.messages.push({ from: 'counselor', text, time: now() });
}

export async function staffSetStatus(code: string, status: CaseStatus): Promise<void> {
  await wait(200);
  const s = staffCases.find((c) => c.code === code);
  if (s) s.status = status;
  const c = cases.get(code);
  if (c) c.status = status;
}
