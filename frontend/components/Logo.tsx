// sheeko logo: a white sprout on a green tile. Used for the app AND the AI assistant.
import { useId } from 'react';

export function LogoMark({ size = 36, flat = false }: { size?: number; flat?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="sheeko" style={{ flexShrink: 0, display: 'block' }}>
      <defs>
        <linearGradient id={`lg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4ade80" />
          <stop offset="1" stopColor="#15803d" />
        </linearGradient>
      </defs>
      {!flat && <rect width="48" height="48" rx="14" fill={`url(#lg${id})`} />}
      <path d="M24 37V23" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M24 27C16.5 27 12.5 22 12.5 15.5 19.5 15.5 24 19.5 24 27Z" fill="#fff" />
      <path d="M24 23C24 15.5 28.5 11 36 11 36 18.5 31.5 23 24 23Z" fill="#fff" fillOpacity="0.88" />
      <circle cx="35" cy="34" r="2.4" fill="#fff" fillOpacity="0.75" />
    </svg>
  );
}

export function Wordmark({ size = 22, light = false }: { size?: number; light?: boolean }) {
  return (
    <span className="wordmark" style={{ fontSize: size, color: light ? '#fff' : undefined }}>
      sheeko<b style={{ color: light ? '#bbf7d0' : undefined }}>.</b>
    </span>
  );
}

export function Logo({ size = 34, light = false }: { size?: number; light?: boolean }) {
  return (
    <span className="logo-lockup">
      <LogoMark size={size} />
      <Wordmark size={Math.round(size * 0.66)} light={light} />
    </span>
  );
}
