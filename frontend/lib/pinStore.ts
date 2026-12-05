// PIN storage — "Option A: on the phone, disguised" (team decision).
//
// What an inspected phone shows: one ordinary shop record, `konjo.account`:
//   - pin:   the SHOP passcode as a slow one-way hash (PBKDF2-SHA256)
//   - cards: two encrypted "saved cards" records
// The SAFE and EMERGENCY PINs are never stored. Each one is the key that opens one "cards" record.
// Before the safe side is set up, both records are random filler of the same size, so the data
// looks identical whether or not a hidden side exists. Every unlock does the same amount of work,
// so the time it takes reveals nothing either.
//
// Limit (accepted for now): someone with the phone and skills could try all 1,000,000 six-digit PINs
// offline. The slow hash makes each try expensive; a later version can check PINs on the server.

export type PinRole = 'shop' | 'safe' | 'emergency';
export type PinCheck = PinRole | 'wrong' | 'locked';

const STORAGE_KEY = 'konjo.account';
export const PIN_LENGTH = 6;
const ITERATIONS = 300_000;
const BLOB_BYTES = 256; // every "cards" record has the same size, real or filler
const MAX_TRIES = 5;
const LOCK_MS = 60_000;

interface Sealed { salt: string; iv: string; data: string }
interface Account {
  v: 1;
  created: string;
  pin: { salt: string; hash: string };
  cards: [Sealed, Sealed];
  tries?: number;
  until?: number; // locked until (ms since epoch) after too many wrong tries
}

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b))));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));

function read(): Account | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Account) : null;
  } catch {
    return null;
  }
}
const write = (a: Account) => localStorage.setItem(STORAGE_KEY, JSON.stringify(a));

async function baseKey(pin: string) {
  return crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits', 'deriveKey']);
}

async function hashPin(pin: string, salt: Uint8Array): Promise<string> {
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt as BufferSource, iterations: ITERATIONS, hash: 'SHA-256' }, await baseKey(pin), 256);
  return b64(bits);
}

async function aesKey(pin: string, salt: Uint8Array) {
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: ITERATIONS, hash: 'SHA-256' },
    await baseKey(pin), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

/** A "cards" record that only `pin` opens. Padded so every record has the same size. */
async function sealRole(pin: string, role: Exclude<PinRole, 'shop'>): Promise<Sealed> {
  const salt = random(16);
  const iv = random(12);
  const body = JSON.stringify({ role, cards: [{ brand: 'telebirr', last4: '4821' }] });
  const padded = new Uint8Array(BLOB_BYTES - 16); // AES-GCM adds a 16-byte tag
  padded.set(enc.encode(body));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, await aesKey(pin, salt), padded);
  return { salt: b64(salt), iv: b64(iv), data: b64(data) };
}

/** Random filler that no PIN opens, same shape and size as a real record. */
const filler = (): Sealed => ({ salt: b64(random(16)), iv: b64(random(12)), data: b64(random(BLOB_BYTES)) });

async function openRole(pin: string, s: Sealed): Promise<Exclude<PinRole, 'shop'> | null> {
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(s.iv) as BufferSource }, await aesKey(pin, unb64(s.salt)), unb64(s.data) as BufferSource);
    const text = dec.decode(plain).replace(/\0+$/, '');
    const role = (JSON.parse(text) as { role?: string }).role;
    return role === 'safe' || role === 'emergency' ? role : null;
  } catch {
    return null; // wrong PIN (or filler): AES-GCM refuses to open it
  }
}

// ---------- public API ----------

export function hasAccount(): boolean {
  return read() !== null;
}

/** First run: the shop passcode. The hidden side starts as filler. */
export async function createAccount(shopPin: string): Promise<void> {
  const salt = random(16);
  write({ v: 1, created: new Date().toISOString(), pin: { salt: b64(salt), hash: await hashPin(shopPin, salt) }, cards: [filler(), filler()] });
}

/** Set (or replace) the safe PIN and the optional emergency PIN, from the gift-code flow. */
export async function setHiddenPins(safePin: string, emergencyPin?: string): Promise<void> {
  const a = read();
  if (!a) throw new Error('No account');
  const cards: [Sealed, Sealed] = [await sealRole(safePin, 'safe'), emergencyPin ? await sealRole(emergencyPin, 'emergency') : filler()];
  // Shuffle so the position doesn't tell which record is which.
  if (random(1)[0] & 1) cards.reverse();
  write({ ...a, cards });
}

/** Milliseconds she still has to wait after too many wrong tries (0 = can try). */
export function lockRemaining(): number {
  const a = read();
  return a?.until && a.until > Date.now() ? a.until - Date.now() : 0;
}

/** Which side this PIN opens, with no side effects. Always does the same work, whatever the answer. */
export async function identifyPin(pin: string): Promise<PinRole | 'wrong'> {
  const a = read();
  if (!a) return 'wrong';
  const [hash, r0, r1] = await Promise.all([hashPin(pin, unb64(a.pin.salt)), openRole(pin, a.cards[0]), openRole(pin, a.cards[1])]);
  return hash === a.pin.hash ? 'shop' : (r0 ?? r1 ?? 'wrong');
}

/** Unlock attempt from the PIN screen: counts wrong tries and locks for a minute after 5. */
export async function checkPin(pin: string): Promise<PinCheck> {
  const a = read();
  if (!a) return 'wrong';
  if (lockRemaining() > 0) return 'locked';
  const result: PinCheck = await identifyPin(pin);
  const fresh = read() ?? a;
  if (result === 'wrong') {
    const tries = (fresh.tries ?? 0) + 1;
    write({ ...fresh, tries: tries >= MAX_TRIES ? 0 : tries, until: tries >= MAX_TRIES ? Date.now() + LOCK_MS : fresh.until });
  } else if (fresh.tries || fresh.until) {
    write({ ...fresh, tries: 0, until: undefined });
  }
  return result;
}

/** "Forgot passcode?": back to a fresh, empty shop. Her case data lives on the server (case code). */
export function resetAccount(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/** Rules for a new PIN. Returns an Amharic message key for t(), or null if the PIN is fine. */
export function pinProblem(pin: string, mustDifferFrom: string[] = []): string | null {
  if (!new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin)) return 'ቁጥሩ 6 አሃዝ መሆን አለበት።';
  const digits = [...pin].map(Number);
  const allSame = digits.every((d) => d === digits[0]);
  const up = digits.every((d, i) => i === 0 || d === (digits[i - 1] + 1) % 10);
  const down = digits.every((d, i) => i === 0 || d === (digits[i - 1] + 9) % 10);
  const repeated = pin.slice(0, 3) === pin.slice(3) || pin.slice(0, 2).repeat(3) === pin;
  if (allSame || up || down || repeated) return 'ይህ ቁጥር በቀላሉ ይገመታል። ሌላ ይምረጡ።';
  if (mustDifferFrom.includes(pin)) return 'ይህ ቁጥር ከሌላው የይለፍ ቁጥርዎ የተለየ መሆን አለበት።';
  return null;
}

// ---------- demo mode (NEXT_PUBLIC_DEMO_MODE=true) ----------
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
export const DEMO_PINS = { shop: '111111', safe: '258025', emergency: '999999' };

export async function createDemoAccount(): Promise<void> {
  await createAccount(DEMO_PINS.shop);
  await setHiddenPins(DEMO_PINS.safe, DEMO_PINS.emergency);
}
