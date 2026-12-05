import { randomInt } from 'node:crypto';

// Easy to read aloud and type on a phone, hard to guess: 64 × 10 000 × 64 ≈ 41 million codes,
// and lookups are rate-limited. Words avoid look-alike letters so codes are easy to copy by hand.
const WORDS = [
  'ROSE', 'SUN', 'RIVER', 'STAR', 'COFFEE', 'MOON', 'LION', 'TREE', 'RAIN', 'LEAF', 'BIRD', 'CLOUD', 'HONEY', 'LAKE', 'SEED', 'WIND',
  'STONE', 'FIRE', 'SALT', 'BREAD', 'MANGO', 'LEMON', 'OLIVE', 'PEARL', 'AMBER', 'CORAL', 'TIGER', 'ZEBRA', 'EAGLE', 'DOVE', 'FERN', 'PALM',
  'CEDAR', 'MAPLE', 'TULIP', 'DAISY', 'LILY', 'IRIS', 'JADE', 'RUBY', 'GOLD', 'SILK', 'WAVE', 'HILL', 'FIELD', 'SPRING', 'SNOW', 'DAWN',
  'DUSK', 'NOON', 'COMET', 'ORBIT', 'SPICE', 'MINT', 'BASIL', 'CANDLE', 'LAMP', 'BELL', 'DRUM', 'FLUTE', 'HARP', 'KITE', 'BOAT', 'BRIDGE',
];

export function newCaseCode(): string {
  const w = () => WORDS[randomInt(WORDS.length)];
  return `${w()}-${String(randomInt(10_000)).padStart(4, '0')}-${w()}`;
}
