import type { IconName } from '@/lib/types';

const PATHS: Record<IconName, string> = {
  bag: 'M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 0 1 6 0v2',
  dress: 'M9 3h6l-1 4 4 13H6l4-13-1-4z',
  ring: 'M12 9a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 3h6l-3 5-3-5z',
  lipstick: 'M9 21h6V11H9v10zM10 11V6l4-3v8',
  scarf: 'M4 6c4 3 12 3 16 0v4c-4 3-12 3-16 0V6zM8 12l-2 8M12 13v8M16 12l2 8',
  shoe: 'M3 17h18v3H3v-3zM3 17V9l5 3 6 2 5 1a2 2 0 0 1 2 2',
  perfume: 'M7 9h10v12H7V9zM10 9V6h4v3M9 3h6',
  necklace: 'M5 3c0 6 3 10 7 10s7-4 7-10M12 13v3M10 18a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  store: 'M4 9l1-5h14l1 5M4 9h16v11H4V9zM9 20v-6h6v6',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
  chat: 'M4 5h16v11H8l-4 4V5z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  x: 'M6 6l12 12M18 6L6 18',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  pin: 'M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zM12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  lock: 'M5 11h14v10H5V11zM8 11V7a4 4 0 0 1 8 0v4',
  key: 'M8 11a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM11.2 12.3 20 3.5M16.5 7l2.5 2.5M18.5 5l2 2',
  send: 'M4 12L20 4l-6 16-3-7-7-1z',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  sparkle: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6z',
  back: 'M15 5l-7 7 7 7',
  cart: 'M3 4h2l2 12h11l2-8H6M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM17 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  check: 'M5 12l5 5 9-10',
  alert: 'M12 3L2 20h20L12 3zM12 10v4M12 17h.01',
  shield: 'M12 3L4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z',
  gift: 'M4 10h16v10H4V10zM3 7h18v3H3V7zM12 7v13M12 7c-1-3-5-3-5 0M12 7c1-3 5-3 5 0',
  heart: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4v-9z',
  grid: 'M4 4h7v7H4V4zM13 4h7v7h-7V4zM4 13h7v7H4v-7zM13 13h7v7h-7v-7z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  tag: 'M3 12V4h8l10 10-8 8L3 12zM7.5 8.5h.01',
  chevron: 'M9 5l7 7-7 7',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z',
};

export function Icon({ name, size = 22, color = 'currentColor', label, fill = 'none', width = 1.9 }: { name: IconName; size?: number; color?: string; label?: string; fill?: string; width?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
