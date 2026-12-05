// Shared types — this is the "contract" between frontend, backend and AI.
// Change only after telling the whole team.

export type PinResult = 'shop' | 'safe' | 'emergency' | 'wrong';

export type Risk = 'high' | 'medium' | 'low';

export type HarmType =
  | 'physical'
  | 'sexual'
  | 'emotional'
  | 'economic'
  | 'online'
  | 'harmful_practice'
  | 'trafficking'
  | 'other';

export type Wish = 'record' | 'talk' | 'formal';

export type CaseStatus = 'received' | 'reviewed' | 'referred' | 'closed';

export type ArtKind =
  | 'dress' | 'kemis' | 'blouse' | 'skirt' | 'earrings' | 'hoops' | 'necklace' | 'ring'
  | 'heels' | 'bag' | 'perfume' | 'lipstick' | 'sunglasses' | 'scarf';

export type ShopCategory = 'all' | 'dresses' | 'habesha' | 'jewellery' | 'shoes' | 'bags' | 'beauty';

export interface Product {
  id: string;
  name: string; // Amharic
  cat: Exclude<ShopCategory, 'all'>;
  price: number; // ETB
  oldPrice?: number;
  art: ArtKind;
  color: string;
  accent?: string;
  bg: [string, string];
  ratio: string; // card shape, e.g. '3/4'
  rating: number;
  sold: number;
  colors: string[];
  sizes?: string[];
  tag?: 'new' | 'hot';
  image?: string; // optional real photo in /public/products
}

export type CounselorRole = 'lawyer' | 'psychologist' | 'social_worker' | 'health_worker';

export interface Counselor {
  id: string;
  name: string;
  role: CounselorRole;
  specialty: string;
  org: string;
  languages: string[];
  online: boolean;
}

export type ServiceType = 'one_stop' | 'police' | 'legal' | 'hospital' | 'shelter';

export interface Service {
  id: string;
  name: string;
  type: ServiceType;
  address: string;
  phone: string;
  hours: string;
  lat: number;
  lng: number;
}

export interface Message {
  from: 'me' | 'counselor' | 'system';
  text: string;
  time: string; // HH:MM
  voice?: boolean;
}

export interface ReportInput {
  reporter: 'self' | 'other' | null;
  harms: HarmType[];
  when: string | null;
  region: string | null;
  setting: string | null;
  story: string;
  evidenceCount: number;
  wish: Wish | null;
}

export interface Referral {
  name: string;
  what: string;
  phone: string;
}

export interface ReportResult {
  code: string;
  risk: Risk;
  referrals: Referral[];
}

export interface CaseView {
  code: string;
  status: CaseStatus;
  counselor?: Counselor;
  messages: Message[];
}

export interface MatchResult {
  counselor: Counselor;
  reasonAm: string;
  reasonEn: string;
  urgency: Risk;
  summaryForCounselor: string;
}

// ---------- Staff (caseworker dashboard, Person 4 — real backend) ----------
// Staff never see her case code: a case is addressed by `id` and shown as `ref` (e.g. C-3DE79F).
export type StaffRisk = Risk | 'unknown';

export interface StaffCase {
  id: string;
  ref: string;
  risk: StaffRisk;
  status: CaseStatus;
  harms: HarmType[];
  region: string | null;
  wants: Wish | null;
  received: string; // day only
  urgentAlert: boolean;
  assigned: boolean; // false = not yet taken by an organisation
  messageCount: number;
  summary: string | null; // null when she did not agree to share it
  summaryShared: boolean;
}

export interface StaffAlert {
  id: string;
  caseId: string;
  caseRef: string;
  source: 'silent_alert' | 'emergency_pin';
  location: string | null; // "lat,lng"
  contactsCount: number;
  at: string;
  acknowledged: boolean;
}

export interface StaffCaseDetail extends StaffCase {
  reporter: 'self' | 'other' | null;
  when: string | null;
  setting: string | null;
  redacted: string | null;
  messages: Message[];
  notes: { kind: 'status' | 'referral' | 'note'; detail: string; service: string | null; by: string | null; at: string }[];
  alerts: Omit<StaffAlert, 'caseId' | 'caseRef'>[];
}

export interface Caseworker { id: string; username: string; role: 'caseworker' | 'admin'; organizationId: string; organizationName: string }

export type IconName =
  | 'bag' | 'dress' | 'ring' | 'lipstick' | 'scarf' | 'shoe' | 'perfume' | 'necklace'
  | 'store' | 'bolt' | 'chat' | 'search' | 'x' | 'phone' | 'pin' | 'lock' | 'key' | 'send'
  | 'mic' | 'sparkle' | 'back' | 'cart' | 'check' | 'alert' | 'shield' | 'gift'
  | 'heart' | 'home' | 'grid' | 'user' | 'tag' | 'chevron' | 'star';
