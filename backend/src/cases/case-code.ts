import { randomInt } from 'node:crypto';

const WORDS = [
  'rose', 'sun', 'moon', 'star', 'sky', 'cloud', 'rain', 'snow', 'wind', 'river',
  'lake', 'sea', 'wave', 'beach', 'sand', 'stone', 'hill', 'valley', 'forest', 'tree',
  'leaf', 'grass', 'flower', 'lily', 'daisy', 'tulip', 'olive', 'lemon', 'apple', 'mango',
  'banana', 'grape', 'melon', 'peach', 'berry', 'honey', 'sugar', 'salt', 'bread', 'milk',
  'tea', 'coffee', 'rice', 'corn', 'bean', 'seed', 'root', 'branch', 'bird', 'eagle',
  'dove', 'owl', 'swan', 'duck', 'fish', 'whale', 'crab', 'frog', 'bee', 'lion',
  'tiger', 'zebra', 'horse', 'goat', 'sheep', 'deer', 'fox', 'wolf', 'bear', 'rabbit',
  'mouse', 'camel', 'monkey', 'red', 'blue', 'green', 'gold', 'silver', 'pink', 'purple',
  'orange', 'white', 'brown', 'gray', 'amber', 'ivory', 'coral', 'pearl', 'ruby', 'jade',
  'copper', 'iron', 'glass', 'paper', 'cotton', 'silk', 'wool', 'thread', 'needle', 'button',
  'ribbon', 'basket', 'bottle', 'cup', 'bowl', 'plate', 'spoon', 'table', 'chair', 'bed',
  'door', 'window', 'roof', 'wall', 'house', 'garden', 'path', 'road', 'bridge', 'gate',
  'tower', 'market', 'school', 'book', 'pencil', 'drum', 'flute', 'bell', 'song', 'dance',
  'smile', 'dream', 'peace', 'hope', 'light', 'shadow', 'mist', 'dew', 'frost', 'ice',
  'breeze', 'sunrise', 'sunset', 'dawn', 'dusk', 'noon', 'night', 'spring', 'summer', 'autumn',
  'winter', 'morning', 'evening', 'island', 'desert', 'canyon', 'meadow', 'harbor', 'lantern', 'candle',
  'mirror', 'blanket', 'pillow', 'carpet', 'kettle', 'cradle', 'anchor', 'sail', 'boat', 'train',
  'wheel', 'clock', 'ladder', 'feather', 'petal', 'pebble', 'acorn', 'cherry', 'plum', 'fig',
  'lime', 'pear', 'date', 'guava', 'pepper', 'ginger', 'clove', 'mint', 'thyme', 'basil',
  'kite', 'marble', 'puzzle', 'quilt', 'tent', 'camp', 'trail', 'cliff', 'reef', 'pond',
];

export function generateCaseCode(): string {
  const first = WORDS[randomInt(WORDS.length)];
  let second = WORDS[randomInt(WORDS.length)];
  while (second === first) {
    second = WORDS[randomInt(WORDS.length)];
  }
  const number = randomInt(10, 100);
  return `${first}-${number}-${second}`.toUpperCase();
}