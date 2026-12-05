// ALL DATA HERE IS FICTIONAL — for the hackathon demo only.
// Person 4: replace SERVICES with the verified list (names, addresses, phone numbers).
import type { Counselor, Product, Service, ShopCategory, StaffCase } from './types';

export const DEMO_PINS = { shop: '1111', safe: '2580', emergency: '9999' };

// Fixed demo location so "in person" works on stage without GPS.
export const DEMO_LOCATION = { lat: 9.0107, lng: 38.7343, label: 'ልደታ፣ አዲስ አበባ' };

export const HOTLINES = [
  { name: 'ፖሊስ', phone: '991' },
  { name: 'የጾታዊ ጥቃት ነፃ መስመር', phone: '7711' },
  { name: 'ኤምኤስአይ ኢትዮጵያ', phone: '8844' },
  { name: 'ኤሊዳ', phone: '9043' },
  { name: 'ሕገወጥ ዝውውር', phone: '8797' },
];

// ---------- Shop ----------
export const CATEGORIES: { id: ShopCategory; name: string; art: Product['art']; color: string; bg: [string, string] }[] = [
  { id: 'all', name: 'ሁሉም', art: 'dress', color: '#e11d48', bg: ['#ffe4ea', '#ffd0dc'] },
  { id: 'dresses', name: 'ቀሚሶች', art: 'dress', color: '#7c3aed', bg: ['#efe6ff', '#e0d1ff'] },
  { id: 'habesha', name: 'ሀበሻ ልብስ', art: 'kemis', color: '#15803d', bg: ['#f3f9ef', '#e3f1db'] },
  { id: 'jewellery', name: 'ጌጣጌጥ', art: 'earrings', color: '#c8963e', bg: ['#fff6e0', '#fbe8bf'] },
  { id: 'shoes', name: 'ጫማ', art: 'heels', color: '#111827', bg: ['#f1f1f4', '#e4e4ea'] },
  { id: 'bags', name: 'ቦርሳ', art: 'bag', color: '#9a3412', bg: ['#fdeee4', '#f8dccb'] },
  { id: 'beauty', name: 'ውበት', art: 'lipstick', color: '#be123c', bg: ['#ffe8ee', '#ffd6e0'] },
];

export const PRODUCTS: Product[] = [
  { id: 'p1', name: 'የምሽት ሳቲን ቀሚስ — ለሠርግና ለግብዣ', cat: 'dresses', price: 2450, oldPrice: 3900, art: 'dress', color: '#be123c', bg: ['#ffe4ea', '#ffc9d6'], ratio: '3/4', rating: 4.8, sold: 1240, colors: ['#be123c', '#111827', '#7c3aed'], sizes: ['S', 'M', 'L', 'XL'], tag: 'hot' },
  { id: 'p2', name: 'የወርቅ ጠብታ ጉትቻ ከቀይ ዕንቁ ጋር', cat: 'jewellery', price: 890, oldPrice: 1500, art: 'earrings', color: '#e11d48', accent: '#d4a340', bg: ['#fff6e0', '#fde7c2'], ratio: '1/1', rating: 4.9, sold: 3410, colors: ['#e11d48', '#0ea5e9', '#16a34a'] },
  { id: 'p3', name: 'በእጅ የተጠለፈ የሀበሻ ቀሚስ — ልዩ ጥበብ', cat: 'habesha', price: 6800, art: 'kemis', color: '#15803d', accent: '#16a34a', bg: ['#f6f9f1', '#e5f0dc'], ratio: '3/4.4', rating: 5.0, sold: 386, colors: ['#16a34a', '#c8963e', '#be123c'], sizes: ['S', 'M', 'L', 'XL'], tag: 'new' },
  { id: 'p4', name: 'የቆዳ የእጅ ቦርሳ — ሚኒ', cat: 'bags', price: 1950, oldPrice: 2600, art: 'bag', color: '#9a3412', accent: '#d4a340', bg: ['#fdeee4', '#f6d6c2'], ratio: '1/1', rating: 4.7, sold: 905, colors: ['#9a3412', '#111827', '#f5f0e6'] },
  { id: 'p5', name: 'ከፍተኛ ተረከዝ ጫማ — ጥቁር ቬልቬት', cat: 'shoes', price: 2300, art: 'heels', color: '#111827', accent: '#d4a340', bg: ['#f3f3f6', '#e2e2ea'], ratio: '1/1.1', rating: 4.6, sold: 712, colors: ['#111827', '#be123c', '#e7c9a9'], sizes: ['37', '38', '39', '40'] },
  { id: 'p6', name: 'የአንገት ሐብል ከአልማዝ መሰል ድንጋይ', cat: 'jewellery', price: 1250, oldPrice: 1800, art: 'necklace', color: '#38bdf8', accent: '#d4a340', bg: ['#eef8ff', '#d7eefc'], ratio: '3/4', rating: 4.8, sold: 2210, colors: ['#38bdf8', '#e11d48'] },
  { id: 'p7', name: 'የሐር ሸሚዝ — ለቢሮና ለቀን', cat: 'dresses', price: 1150, art: 'blouse', color: '#f59e0b', bg: ['#fff7e6', '#feeac0'], ratio: '1/1', rating: 4.5, sold: 1530, colors: ['#f59e0b', '#ffffff', '#111827'], sizes: ['S', 'M', 'L'], tag: 'new' },
  { id: 'p8', name: 'የጽጌረዳ ሽቶ — 50 ሚሊ', cat: 'beauty', price: 1690, oldPrice: 2200, art: 'perfume', color: '#f472b6', accent: '#d4a340', bg: ['#fff0f6', '#ffd9ea'], ratio: '3/4', rating: 4.9, sold: 4100, colors: ['#f472b6'] },
  { id: 'p9', name: 'የተሸበሸበ ሚዲ ጉርድ ቀሚስ', cat: 'dresses', price: 1380, art: 'skirt', color: '#6d28d9', bg: ['#f3edff', '#e2d6ff'], ratio: '3/4', rating: 4.6, sold: 820, colors: ['#6d28d9', '#065f46', '#111827'], sizes: ['S', 'M', 'L', 'XL'] },
  { id: 'p10', name: 'ማት ሊፕስቲክ — ቀኑን ሙሉ የሚቆይ', cat: 'beauty', price: 420, oldPrice: 650, art: 'lipstick', color: '#be123c', accent: '#d4a340', bg: ['#ffe8ee', '#ffd1dc'], ratio: '1/1', rating: 4.7, sold: 6820, colors: ['#be123c', '#9f1239', '#fb7185'], tag: 'hot' },
  { id: 'p11', name: 'የክብ ወርቅ ጉትቻ — ትልቅ', cat: 'jewellery', price: 760, art: 'hoops', color: '#d4a340', accent: '#d4a340', bg: ['#fffaf0', '#f8ecd2'], ratio: '1/1', rating: 4.8, sold: 2980, colors: ['#d4a340', '#d1d5db'] },
  { id: 'p12', name: 'የአበባ ማክሲ ቀሚስ — ለበጋ', cat: 'dresses', price: 1990, oldPrice: 2800, art: 'dress', color: '#059669', bg: ['#ecfdf5', '#cdf3e2'], ratio: '3/4.4', rating: 4.7, sold: 1100, colors: ['#059669', '#f59e0b', '#be123c'], sizes: ['S', 'M', 'L'] },
  { id: 'p13', name: 'ነጠላ በሀበሻ ጥለት', cat: 'habesha', price: 950, art: 'scarf', color: '#fdfbf6', accent: '#c8963e', bg: ['#faf6ee', '#efe4cf'], ratio: '1/1', rating: 4.9, sold: 1650, colors: ['#c8963e', '#16a34a', '#be123c'] },
  { id: 'p14', name: 'የፀሐይ መነጽር — ድመት-ዓይን', cat: 'beauty', price: 680, oldPrice: 990, art: 'sunglasses', color: '#3f2a35', bg: ['#f5eef2', '#e9dde4'], ratio: '1/1', rating: 4.5, sold: 940, colors: ['#3f2a35', '#9a3412'] },
  { id: 'p15', name: 'የአልማዝ መሰል ቀለበት', cat: 'jewellery', price: 540, art: 'ring', color: '#a78bfa', accent: '#d4a340', bg: ['#f5f1ff', '#e7dcff'], ratio: '1/1', rating: 4.6, sold: 1320, colors: ['#a78bfa', '#38bdf8'], sizes: ['6', '7', '8'] },
  { id: 'p16', name: 'የሠርግ ሀበሻ ቀሚስ — ወርቃማ ጥልፍ', cat: 'habesha', price: 9500, oldPrice: 12000, art: 'kemis', color: '#c8963e', accent: '#c8963e', bg: ['#fffaf0', '#f5e6c6'], ratio: '3/4.4', rating: 5.0, sold: 214, colors: ['#c8963e', '#ffffff'], sizes: ['S', 'M', 'L', 'XL'], tag: 'hot' },
];

export const HERO_SLIDES = [
  { kicker: 'የበዓል ቅናሽ', title: 'እስከ 50% ቅናሽ\nበሀበሻ ልብሶች', cta: 'አሁን ይግዙ', bg: 'linear-gradient(135deg, #e11d48 0%, #6b2d5c 100%)', art: 'kemis' as const, color: '#fdfbf6', accent: '#facc15' },
  { kicker: 'አዲስ ስብስብ', title: 'የምሽት ቀሚሶች\nለሠርግ ወቅት', cta: 'ይመልከቱ', bg: 'linear-gradient(135deg, #111827 0%, #6d28d9 100%)', art: 'dress' as const, color: '#f472b6', accent: '#d4a340' },
  { kicker: 'ነፃ ማድረሻ', title: 'ከ2,000 ብር በላይ\nበአዲስ አበባ', cta: 'ጌጣጌጥ ይግዙ', bg: 'linear-gradient(135deg, #b45309 0%, #c8963e 100%)', art: 'earrings' as const, color: '#e11d48', accent: '#fde68a' },
];

// ---------- Support ----------
export const COUNSELORS: Counselor[] = [
  { id: 'c1', name: 'ሐና ተስፋዬ', role: 'lawyer', specialty: 'የቤተሰብ ሕግ፣ የጥበቃ ትዕዛዝ', org: 'የሴቶች የሕግ ድጋፍ ማኅበር (ሙከራ)', languages: ['አማርኛ', 'አፋን ኦሮሞ'], online: true },
  { id: 'c2', name: 'ሜሮን አለሙ', role: 'lawyer', specialty: 'የኦንላይን ጥቃት፣ የፎቶ ማስፈራሪያ', org: 'የሴቶች የሕግ ድጋፍ ማኅበር (ሙከራ)', languages: ['አማርኛ', 'እንግሊዝኛ'], online: true },
  { id: 'c3', name: 'ሰላማዊት በቀለ', role: 'psychologist', specialty: 'የስሜት ቁስልና የሥነ-ልቦና ድጋፍ', org: 'የአንድ ማዕከል አገልግሎት (ሙከራ)', languages: ['አማርኛ', 'ትግርኛ'], online: true },
  { id: 'c4', name: 'ትዕግስት ኃይሌ', role: 'social_worker', specialty: 'መጠለያ፣ ገንዘብ፣ ቀጣይ እርምጃዎች', org: 'የሴቶች መጠለያ (ሙከራ)', languages: ['አማርኛ'], online: false },
  { id: 'c5', name: 'ዶ/ር ሊዲያ መኮንን', role: 'health_worker', specialty: 'የጾታዊ ጥቃት ሕክምና፣ ጉዳት፣ እርግዝና', org: 'የአንድ ማዕከል አገልግሎት (ሙከራ)', languages: ['አማርኛ', 'አፋን ኦሮሞ'], online: true },
];

export const ROLE_LABEL: Record<Counselor['role'], string> = {
  lawyer: 'ጠበቃ',
  psychologist: 'የሥነ-ልቦና ባለሙያ',
  social_worker: 'ማኅበራዊ ሠራተኛ',
  health_worker: 'የጤና ባለሙያ',
};

// DEMO list — every entry must be replaced/verified before real use.
export const SERVICES: Service[] = [
  { id: 's1', name: 'የአንድ ማዕከል አገልግሎት — ልደታ (ሙከራ)', type: 'one_stop', address: 'ልደታ ክፍለ ከተማ', phone: '7711', hours: '24 ሰዓት', lat: 9.0125, lng: 38.738 },
  { id: 's2', name: 'ልደታ ፖሊስ ጣቢያ (ሙከራ)', type: 'police', address: 'ልደታ ክፍለ ከተማ፣ ዋና መንገድ', phone: '991', hours: '24 ሰዓት', lat: 9.0089, lng: 38.7311 },
  { id: 's3', name: 'የሴቶች የሕግ ድጋፍ ቢሮ (ሙከራ)', type: 'legal', address: 'ቂርቆስ ክፍለ ከተማ', phone: '7711', hours: 'ሰኞ–ዓርብ 2:30–11:30', lat: 9.0055, lng: 38.7569 },
  { id: 's4', name: 'የሴቶች መጠለያ (ሙከራ)', type: 'shelter', address: 'አድራሻው በስልክ ይነገራል', phone: '7711', hours: 'መጀመሪያ ይደውሉ', lat: 9.0301, lng: 38.741 },
  { id: 's5', name: 'የከተማ ሆስፒታል — ድንገተኛ (ሙከራ)', type: 'hospital', address: 'አራዳ ክፍለ ከተማ', phone: '7711', hours: '24 ሰዓት', lat: 9.0365, lng: 38.7525 },
  { id: 's6', name: 'ቂርቆስ ፖሊስ ጣቢያ (ሙከራ)', type: 'police', address: 'ቂርቆስ ክፍለ ከተማ', phone: '991', hours: '24 ሰዓት', lat: 9.011, lng: 38.762 },
];

export const SERVICE_LABEL: Record<Service['type'], string> = {
  one_stop: 'የአንድ ማዕከል አገልግሎት',
  police: 'ፖሊስ',
  legal: 'የሕግ ድጋፍ',
  hospital: 'ሆስፒታል',
  shelter: 'መጠለያ',
};

export const REGIONS = [
  'አዲስ አበባ', 'ኦሮሚያ', 'አማራ', 'ትግራይ', 'ሲዳማ', 'ደቡብ ኢትዮጵያ', 'ማዕከላዊ ኢትዮጵያ',
  'ደቡብ ምዕራብ ኢትዮጵያ', 'ሶማሌ', 'አፋር', 'ቤኒሻንጉል ጉሙዝ', 'ጋምቤላ', 'ሐረሪ', 'ድሬዳዋ',
];

export const STAFF_CASES: StaffCase[] = [
  { code: 'ROSE-47-SUN', risk: 'high', harm: 'አካላዊ፣ ዛቻ', region: 'አዲስ አበባ', wants: 'talk', status: 'reviewed', received: '2026-12-04',
    summary: 'በባለቤቷ ተደጋጋሚ አካላዊ ጥቃት፤ ትናንት ማታ ዛቻ ደርሶባታል። አሁን በዘመድ ቤት ናት።',
    redacted: 'ባለቤቴ █████ ዳግመኛ መታኝ፣ ለማንም ብናገር እንደሚጎዳኝ ተናገረ። ስልኬ █████ ነው…',
    messages: [
      { from: 'counselor', text: 'ሰላም። ሪፖርትዎን አግኝተናል። አሁን ደህና ነዎት?', time: '09:12' },
      { from: 'me', text: 'አዎ፣ እህቴ ቤት ነኝ።', time: '09:20' },
    ] },
  { code: 'RIVER-12-STAR', risk: 'high', harm: 'የኦንላይን ማስፈራሪያ', region: 'ኦሮሚያ', wants: 'formal', status: 'referred', received: '2026-12-03', urgentAlert: true,
    summary: 'ገንዘብ ካልከፈለች የግል ፎቶዎቿን እንደሚያሰራጭ እየዛተባት ነው። ስክሪንሾቶች ተያይዘዋል።',
    redacted: '█████ የተባለ ሰው በቴሌግራም ፎቶዎቼን እንደሚለጥፍ ይዝታል…', messages: [] },
  { code: 'MOON-64-ROSE', risk: 'high', harm: 'ሕገወጥ ዝውውር', region: 'ድሬዳዋ', wants: 'talk', status: 'referred', received: '2026-12-02',
    summary: 'በውጭ ሀገር ሥራ ተስፋ ተሰጥቷት ሰነዶቿ በአሠሪው ተወስደዋል።', redacted: 'ደላላው █████ ፓስፖርቴን ወሰደ…', messages: [] },
  { code: 'COFFEE-88-MOON', risk: 'medium', harm: 'ጾታዊ', region: 'አማራ', wants: 'talk', status: 'received', received: '2026-12-04',
    summary: 'በትምህርት ቤት በመምህር የሚደርስ ጾታዊ ትንኮሳ።', redacted: 'መምህሬ █████ በ█████ ትምህርት ቤት…', messages: [] },
  { code: 'SUN-19-COFFEE', risk: 'medium', harm: 'ያለዕድሜ ጋብቻ', region: 'ደቡብ ኢትዮጵያ', wants: 'formal', status: 'reviewed', received: '2026-12-01',
    summary: 'መምህርት የ14 ዓመት ተማሪ ለጋብቻ እየተዘጋጀች እንደሆነ ሪፖርት አድርጋለች።', redacted: 'ተማሪዬ █████ (14) ነገረችኝ…', messages: [] },
  { code: 'LION-05-TREE', risk: 'medium', harm: 'ኢኮኖሚያዊ', region: 'ሲዳማ', wants: 'record', status: 'received', received: '2026-11-30',
    summary: 'ባለቤቷ ደሞዟን በሙሉ ይወስዳል፣ ገንዘቧን ይቆጣጠራል።', redacted: 'ደሞዜን ከ█████ ይወስዳል…', messages: [] },
  { code: 'STAR-31-RIVER', risk: 'low', harm: 'የኦንላይን ትንኮሳ', region: 'አዲስ አበባ', wants: 'record', status: 'closed', received: '2026-11-28',
    summary: 'የቀድሞ የክፍል ጓደኛ በማኅበራዊ ሚዲያ የሚሰድብ አስተያየት።', redacted: '█████ በፖስቶቼ ላይ ይሰድባል…', messages: [] },
  { code: 'TREE-73-LION', risk: 'low', harm: 'ስሜታዊ', region: 'ትግራይ', wants: 'record', status: 'received', received: '2026-11-27',
    summary: 'ከቤተሰብ አባል የሚደርስ ተደጋጋሚ ስድብና ውርደት።', redacted: 'አማቴ █████…', messages: [] },
];

export const STATS_BY_HARM = [
  { label: 'አካላዊ', n: 38 }, { label: 'ስሜታዊ / ዛቻ', n: 27 }, { label: 'ኦንላይን', n: 21 },
  { label: 'ጾታዊ', n: 16 }, { label: 'ኢኮኖሚያዊ', n: 11 }, { label: 'ጎጂ ልማዶች', n: 7 },
];
