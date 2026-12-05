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

export interface StaffCase {
  code: string;
  risk: Risk;
  harm: string;
  region: string;
  wants: Wish;
  status: CaseStatus;
  received: string; // day only
  summary: string;
  redacted: string;
  urgentAlert?: boolean;
  messages: Message[];
}

export type IconName =
  | 'bag' | 'dress' | 'ring' | 'lipstick' | 'scarf' | 'shoe' | 'perfume' | 'necklace'
  | 'store' | 'bolt' | 'chat' | 'search' | 'x' | 'phone' | 'pin' | 'lock' | 'send'
  | 'mic' | 'sparkle' | 'back' | 'cart' | 'check' | 'alert' | 'shield' | 'gift'
  | 'heart' | 'home' | 'grid' | 'user' | 'tag' | 'chevron' | 'star';
