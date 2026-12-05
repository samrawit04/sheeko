// PIN storage — "Option A: on the phone, disguised" (team decision), kept simple:
// on her first visit she creates a 4-digit SHOPPING PIN and a 4-digit SAFETY PIN. After that she
// only types a PIN: the shopping PIN opens the shop, the safety PIN opens the help screens.
//
// What an inspected phone shows: one ordinary shop record, `konjo.account`:
//   - pin:   the SHOPPING PIN as a slow one-way hash (PBKDF2-SHA256)
//   - cards: two encrypted "saved cards" records
// The SAFETY (and optional emergency) PIN is never stored: it is the key that opens one "cards"
// record. The second record is random filler of the same size.
// Her chats: the safety-PIN record also holds the codes of her chats with counsellors, so her safety
// PIN is the only code she needs (see openVault). They stay inside the same fixed-size encrypted record. Every unlock does the same amount
// of work, so the time it takes reveals nothing.
//
// Limit (accepted: the team chose simple 4-digit PINs): someone with the phone and skills could try
// all 10,000 PINs offline. The slow hash makes that take time; a later version can check PINs on the server.

export type PinRole = 'shop' | 'safe' | 'emergency';
export type PinCheck = PinRole | 'wrong' | 'locked';

const STORAGE_KEY = 'konjo.account';
export const PIN_LENGTH = 4;
/** The shopping PIN is the same for everyone and shown on screen: it is the PIN she can give to anyone. */
export const SHOP_PIN = '1111';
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
interface RoleRecord { role: Exclude<PinRole, 'shop'>; cards: { brand: string; last4: string }[]; chats?: string[] }

async function sealRole(pin: string, role: Exclude<PinRole, 'shop'>): Promise<Sealed> {
  const salt = random(16);
  return sealWith(await aesKey(pin, salt), salt, { role, cards: [{ brand: 'telebirr', last4: '4821' }] });
}

/** Encrypts a record with an already-derived key, padded to the fixed size. */
async function sealWith(key: CryptoKey, salt: Uint8Array, record: RoleRecord): Promise<Sealed> {
  const iv = random(12);
  const body = enc.encode(JSON.stringify(record));
  const padded = new Uint8Array(BLOB_BYTES - 16); // AES-GCM adds a 16-byte tag
  if (body.length > padded.length) throw new Error('record too large');
  padded.set(body);
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, padded);
  return { salt: b64(salt), iv: b64(iv), data: b64(data) };
}

/** Random filler that no PIN opens, same shape and size as a real record. */
const filler = (): Sealed => ({ salt: b64(random(16)), iv: b64(random(12)), data: b64(random(BLOB_BYTES)) });

async function openRecord(pin: string, s: Sealed): Promise<{ record: RoleRecord; key: CryptoKey } | null> {
  try {
    const key = await aesKey(pin, unb64(s.salt));
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(s.iv) as BufferSource }, key, unb64(s.data) as BufferSource);
    const record = JSON.parse(dec.decode(plain).replace(/\0+$/, '')) as RoleRecord;
    return record.role === 'safe' || record.role === 'emergency' ? { record, key } : null;
  } catch {
    return null; // wrong PIN (or filler): AES-GCM refuses to open it
  }
}

async function openRole(pin: string, s: Sealed): Promise<Exclude<PinRole, 'shop'> | null> {
  return (await openRecord(pin, s))?.record.role ?? null;
}

// ---------- public API ----------

export function hasAccount(): boolean {
  return read() !== null;
}

/** First visit, once: her secret (safety) PIN. The shopping PIN is always SHOP_PIN. Emergency PIN is optional (demo mode). */
export async function createAccount(safePin: string, emergencyPin?: string, shopPin: string = SHOP_PIN): Promise<void> {
  const salt = random(16);
  const cards: [Sealed, Sealed] = [await sealRole(safePin, 'safe'), emergencyPin ? await sealRole(emergencyPin, 'emergency') : filler()];
  if (random(1)[0] & 1) cards.reverse(); // position doesn't tell which record is which
  write({ v: 1, created: new Date().toISOString(), pin: { salt: b64(salt), hash: await hashPin(shopPin, salt) }, cards });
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

/** Unlock attempt from the PIN screen: counts wrong tries and pauses for a minute after 5. */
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

// ---------- her chats, unlocked by the safety PIN ----------

/** Codes of her chats, newest first. Held in memory only while the safety side is open. */
export interface Vault {
  chats: string[];
  /** Remembers a new chat under her safety PIN (re-encrypts the same fixed-size record). */
  addChat: (code: string) => Promise<void>;
}

const MAX_CHATS = 5; // keeps the record within its fixed size

/** Opens her safety-PIN record. Returns null for any other PIN. The derived key stays in memory, never stored. */
export async function openVault(pin: string): Promise<Vault | null> {
  const a = read();
  if (!a) return null;
  for (const index of [0, 1] as const) {
    const opened = await openRecord(pin, a.cards[index]);
    if (!opened || opened.record.role !== 'safe') continue;
    const { key } = opened;
    const salt = unb64(a.cards[index].salt);
    let record = opened.record;
    const vault: Vault = {
      chats: [...(record.chats ?? [])],
      async addChat(code: string) {
        const chats = [code, ...(record.chats ?? []).filter((c) => c !== code)].slice(0, MAX_CHATS);
        record = { ...record, chats };
        const fresh = read();
        if (!fresh) return;
        const cards = [...fresh.cards] as [Sealed, Sealed];
        cards[index] = await sealWith(key, salt, record);
        write({ ...fresh, cards });
        vault.chats = [...chats];
      },
    };
    return vault;
  }
  return null;
}

/** "Forgot passcode?": back to the first-visit setup. This also forgets which chats were hers on this phone. */
export function resetAccount(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/** The only rule: the two PINs must be different. Returns an Amharic message key for t(), or null. */
export function pinProblem(pin: string, mustDifferFrom: string[] = []): string | null {
  return mustDifferFrom.includes(pin) ? 'ይህ ቁጥር ከሌላው የይለፍ ቁጥርዎ የተለየ መሆን አለበት።' : null;
}

// ---------- demo mode (NEXT_PUBLIC_DEMO_MODE=true) ----------
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
export const DEMO_PINS = { shop: SHOP_PIN, safe: '2580', emergency: '9999' };

export async function createDemoAccount(): Promise<void> {
  await createAccount(DEMO_PINS.safe, DEMO_PINS.emergency);
  // The seeded demo chat (backend `npm run db:seed`) opens with the safety PIN like a real one.
  await (await openVault(DEMO_PINS.safe))?.addChat('ROSE-47-SUN');
}
