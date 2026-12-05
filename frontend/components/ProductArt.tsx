'use client';

// Fashion illustrations for the demo shop (no photos needed, nothing loaded from the web).
// To use real photos later: put them in /public/products and set `image` on the product.
import { useId } from 'react';
import type { ArtKind } from '@/lib/types';

interface Props {
  kind: ArtKind;
  color: string;
  accent?: string;
  bg: [string, string];
  ratio?: string; // CSS aspect-ratio, e.g. '3/4'
  image?: string;
}

export function ProductArt({ kind, color, accent = '#c8963e', bg, ratio = '3/4', image }: Props) {
  const id = useId().replace(/:/g, '');
  const style = { aspectRatio: ratio, background: `linear-gradient(160deg, ${bg[0]}, ${bg[1]})`, display: 'grid', placeItems: 'center', width: '100%' } as const;
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" style={{ ...style, objectFit: 'cover' }} />;
  }
  const g = `g${id}`, a = `a${id}`, p = `p${id}`, sh = `s${id}`;
  return (
    <div style={style} aria-hidden>
      <svg viewBox="0 0 200 250" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.82" />
            <stop offset="1" stopColor={color} />
          </linearGradient>
          <linearGradient id={a} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff6d8" />
            <stop offset="0.45" stopColor={accent} />
            <stop offset="1" stopColor="#8a6420" />
          </linearGradient>
          <pattern id={p} width="10" height="12" patternUnits="userSpaceOnUse">
            <rect width="10" height="12" fill={accent} />
            <path d="M5 1 L9 6 L5 11 L1 6 Z" fill="#fff" opacity="0.85" />
            <circle cx="5" cy="6" r="1.4" fill={color} />
          </pattern>
          <radialGradient id={sh}>
            <stop offset="0" stopColor="#000" stopOpacity="0.18" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="100" cy="236" rx="70" ry="8" fill={`url(#${sh})`} />
        {ART[kind]({ g: `url(#${g})`, a: `url(#${a})`, p: `url(#${p})`, color, accent })}
      </svg>
    </div>
  );
}

type Fill = { g: string; a: string; p: string; color: string; accent: string };

const hanger = (
  <g fill="none" stroke="#6d6470" strokeWidth="2.2" strokeLinecap="round">
    <path d="M100 30 q0-10 8-10 q7 0 7 7 q0 5-7 8 L100 38" />
    <path d="M100 38 L66 56 M100 38 L134 56" />
  </g>
);

const ART: Record<ArtKind, (f: Fill) => React.ReactNode> = {
  dress: (f) => (
    <g>
      {hanger}
      <path d="M84 52 L88 76 M116 52 L112 76" stroke={f.color} strokeWidth="3" />
      <path d="M86 74 Q100 84 114 74 L120 112 Q100 120 80 112 Z" fill={f.g} />
      <path d="M80 112 Q100 120 120 112 L150 226 Q100 238 50 226 Z" fill={f.g} />
      <path d="M92 118 L80 226 M108 118 L120 226 M100 120 L100 232" stroke="#fff" strokeOpacity="0.25" strokeWidth="2" fill="none" />
      <path d="M80 112 Q100 120 120 112" stroke="#fff" strokeOpacity="0.5" strokeWidth="3" fill="none" />
    </g>
  ),
  kemis: (f) => (
    <g>
      {hanger}
      <path d="M78 56 L54 128 L66 132 L84 88 Z M122 56 L146 128 L134 132 L116 88 Z" fill="#fbf8f1" stroke="#e7dfcf" />
      <path d="M78 56 Q100 48 122 56 L130 112 L152 230 Q100 242 48 230 L70 112 Z" fill="#fdfbf6" stroke="#e7dfcf" />
      <rect x="93" y="58" width="14" height="176" fill={f.p} />
      <path d="M50 216 Q100 228 150 216 L152 230 Q100 242 48 230 Z" fill={f.p} />
      <path d="M54 120 L66 124 L64 132 L52 128 Z M146 120 L134 124 L136 132 L148 128 Z" fill={f.p} />
      <path d="M88 54 Q100 66 112 54" stroke={f.accent} strokeWidth="3" fill="none" />
    </g>
  ),
  blouse: (f) => (
    <g>
      {hanger}
      <path d="M68 62 L86 52 Q100 64 114 52 L132 62 L154 100 L138 110 L128 92 L128 168 Q100 176 72 168 L72 92 L62 110 L46 100 Z" fill={f.g} />
      <path d="M86 52 Q100 64 114 52" stroke="#fff" strokeOpacity="0.6" strokeWidth="3" fill="none" />
      <circle cx="100" cy="90" r="2.5" fill="#fff" /><circle cx="100" cy="112" r="2.5" fill="#fff" /><circle cx="100" cy="134" r="2.5" fill="#fff" />
      <path d="M100 70 L100 170" stroke="#fff" strokeOpacity="0.3" strokeWidth="1.5" />
    </g>
  ),
  skirt: (f) => (
    <g>
      <rect x="72" y="60" width="56" height="14" rx="4" fill={f.color} />
      <path d="M72 74 L128 74 L154 214 Q100 226 46 214 Z" fill={f.g} />
      {[82, 92, 100, 108, 118].map((x, i) => (
        <path key={i} d={`M${x} 76 L${46 + (x - 72) * 1.93} 216`} stroke="#fff" strokeOpacity="0.28" strokeWidth="2" />
      ))}
    </g>
  ),
  earrings: (f) => (
    <g>
      {[{ x: 74, y: 64 }, { x: 126, y: 80 }].map((e, i) => (
        <g key={i}>
          <path d={`M${e.x} ${e.y} q-9 0-9 9 q0 7 9 8`} stroke={f.a} strokeWidth="3" fill="none" />
          <circle cx={e.x} cy={e.y + 22} r="6" fill={f.a} />
          <path d={`M${e.x} ${e.y + 28} L${e.x} ${e.y + 46}`} stroke={f.a} strokeWidth="2" />
          <path d={`M${e.x} ${e.y + 46} C${e.x - 18} ${e.y + 70} ${e.x - 15} ${e.y + 96} ${e.x} ${e.y + 102} C${e.x + 15} ${e.y + 96} ${e.x + 18} ${e.y + 70} ${e.x} ${e.y + 46} Z`} fill={f.g} stroke={f.a} strokeWidth="2.5" />
          <path d={`M${e.x - 5} ${e.y + 66} q3-8 8-10`} stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.7" fill="none" />
        </g>
      ))}
      <path d="M150 52 l3 8 8 3-8 3-3 8-3-8-8-3 8-3z M44 150 l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill={f.accent} opacity="0.8" />
    </g>
  ),
  hoops: (f) => (
    <g>
      <circle cx="76" cy="118" r="32" fill="none" stroke={f.a} strokeWidth="8" />
      <circle cx="128" cy="130" r="32" fill="none" stroke={f.a} strokeWidth="8" />
      <circle cx="76" cy="86" r="5" fill={f.a} /><circle cx="128" cy="98" r="5" fill={f.a} />
      <path d="M58 100 a26 26 0 0 1 12-10" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.7" fill="none" />
      <path d="M160 70 l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill={f.accent} opacity="0.8" />
    </g>
  ),
  necklace: (f) => (
    <g>
      <path d="M44 48 Q100 170 156 48" fill="none" stroke={f.a} strokeWidth="3.5" strokeDasharray="5 3" />
      <circle cx="100" cy="112" r="5" fill="none" stroke={f.a} strokeWidth="3" />
      <path d="M100 118 L118 140 L100 172 L82 140 Z" fill={f.g} stroke={f.a} strokeWidth="3" />
      <path d="M90 140 L100 124 L104 132" stroke="#fff" strokeWidth="2.5" opacity="0.7" fill="none" />
      <path d="M150 150 l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill={f.accent} opacity="0.8" />
    </g>
  ),
  ring: (f) => (
    <g>
      <ellipse cx="100" cy="150" rx="40" ry="40" fill="none" stroke={f.a} strokeWidth="9" />
      <path d="M100 82 L120 100 L100 122 L80 100 Z" fill={f.g} stroke={f.a} strokeWidth="3" />
      <path d="M80 100 L120 100 M100 82 L92 100 L100 122 L108 100 Z" stroke="#fff" strokeWidth="1.5" opacity="0.6" fill="none" />
      <path d="M150 70 l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill={f.accent} opacity="0.8" />
    </g>
  ),
  heels: (f) => (
    <g>
      <path d="M34 178 L112 168 Q140 164 152 132 L166 130 Q168 172 150 186 L56 194 Q36 194 34 184 Z" fill={f.g} />
      <path d="M148 186 L154 228 L162 228 L164 182" fill={f.color} />
      <path d="M34 184 Q36 194 56 194 L150 186" stroke="#000" strokeOpacity="0.25" strokeWidth="3" fill="none" />
      <path d="M60 176 Q100 160 140 150" stroke="#fff" strokeOpacity="0.4" strokeWidth="3" fill="none" />
      <circle cx="120" cy="160" r="5" fill={f.a} />
    </g>
  ),
  bag: (f) => (
    <g>
      <path d="M70 104 Q70 52 100 52 Q130 52 130 104" fill="none" stroke={f.color} strokeWidth="9" strokeLinecap="round" />
      <path d="M44 104 Q44 96 52 96 L148 96 Q156 96 156 104 L162 208 Q162 220 150 220 L50 220 Q38 220 38 208 Z" fill={f.g} />
      <path d="M44 104 Q100 150 156 104" fill={f.color} opacity="0.9" />
      <rect x="90" y="118" width="20" height="14" rx="3" fill={f.a} />
      <path d="M56 200 L144 200" stroke="#fff" strokeOpacity="0.25" strokeWidth="2" strokeDasharray="4 4" />
    </g>
  ),
  perfume: (f) => (
    <g>
      <rect x="82" y="58" width="36" height="30" rx="6" fill={f.a} />
      <rect x="90" y="86" width="20" height="14" fill="#e9e1e6" />
      <rect x="60" y="98" width="80" height="124" rx="22" fill={f.g} opacity="0.92" />
      <rect x="70" y="108" width="14" height="100" rx="7" fill="#fff" opacity="0.35" />
      <rect x="76" y="148" width="48" height="32" rx="4" fill="#fff" opacity="0.85" />
      <path d="M86 164 h28" stroke={f.color} strokeWidth="2" />
    </g>
  ),
  lipstick: (f) => (
    <g>
      <path d="M86 98 L86 52 Q86 44 96 46 L114 60 L114 98 Z" fill={f.g} />
      <rect x="82" y="96" width="36" height="34" rx="3" fill={f.a} />
      <rect x="76" y="128" width="48" height="92" rx="6" fill="#2a2228" />
      <rect x="82" y="136" width="6" height="76" rx="3" fill="#fff" opacity="0.18" />
      <rect x="76" y="168" width="48" height="6" fill={f.a} />
    </g>
  ),
  sunglasses: (f) => (
    <g>
      <path d="M22 112 L40 104 M178 112 L160 104" stroke="#2a2228" strokeWidth="5" strokeLinecap="round" />
      <path d="M36 104 Q36 96 46 96 L88 96 Q96 96 94 106 L90 132 Q86 148 66 148 Q42 148 38 130 Z" fill={f.g} stroke="#2a2228" strokeWidth="4" />
      <path d="M164 104 Q164 96 154 96 L112 96 Q104 96 106 106 L110 132 Q114 148 134 148 Q158 148 162 130 Z" fill={f.g} stroke="#2a2228" strokeWidth="4" />
      <path d="M94 104 Q100 96 106 104" stroke="#2a2228" strokeWidth="4" fill="none" />
      <path d="M50 108 L62 104 M124 108 L136 104" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
    </g>
  ),
  scarf: (f) => (
    <g>
      <path d="M50 60 Q100 40 150 60 Q140 110 150 160 Q120 150 116 220 L92 224 Q96 150 60 150 Q66 110 50 60 Z" fill={f.g} />
      <path d="M50 60 Q100 40 150 60" stroke={f.accent} strokeWidth="6" fill="none" />
      <path d="M116 220 L92 224" stroke={f.accent} strokeWidth="6" />
      <path d="M70 80 Q100 70 130 82 M64 110 Q100 100 136 112" stroke="#fff" strokeOpacity="0.35" strokeWidth="2.5" fill="none" />
      {[94, 100, 106, 112].map((x) => <path key={x} d={`M${x} 224 l-1 10`} stroke={f.accent} strokeWidth="2" />)}
    </g>
  ),
};
