'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { IconName } from '@/lib/types';
import { Icon } from './Icon';

// Quick exit is available to every support screen through this context.
export const ExitContext = createContext<null | (() => void)>(null);

// Tabs for the current side (shop or support). Shown as a top nav on desktop
// and as the bottom tab bar on phones.
export interface Tab { id: string; label: string; icon: IconName; badge?: number }
export interface Nav { tabs: Tab[]; active: string; onChange: (id: string) => void }
export const NavContext = createContext<Nav | null>(null);

export function scrollTop() {
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
}

export function TopNav() {
  const nav = useContext(NavContext);
  if (!nav) return null;
  return (
    <nav className="topnav" aria-label="ዋና ምናሌ">
      {nav.tabs.filter((t) => t.id !== 'exit').map((t) => (
        <button key={t.id} className={nav.active === t.id ? 'on' : ''} onClick={() => nav.onChange(t.id)} aria-current={nav.active === t.id}>
          <Icon name={t.icon} size={17} /> {t.label}{t.badge ? ` (${t.badge})` : ''}
        </button>
      ))}
    </nav>
  );
}

export function Brand() {
  return <div className="brand">ቆንጆ<b>.</b></div>;
}

// Same header on both sides, so the support side still looks like the shop.
export function ShopHeader({ onBack, title, right }: { onBack?: () => void; title?: string; right?: ReactNode }) {
  const exit = useContext(ExitContext);
  return (
    <header className="header">
      <div className="head-row">
      {onBack && (
        <button className="icon-btn" onClick={onBack} aria-label="ተመለስ">
          <Icon name="back" />
        </button>
      )}
      {title ? <><span className="desk-only"><Brand /></span><span className="crumb">{title}</span></> : <Brand />}
      <TopNav />
      <div className="header-right">
        {right}
        {exit && (
          <button className="exit-pill" onClick={exit} aria-label="ፈጣን መውጫ">
            <Icon name="x" size={14} color="#fff" width={2.6} /> ውጣ
          </button>
        )}
      </div>
      </div>
    </header>
  );
}

export function TabBar({ tabs, active, onChange }: { tabs: Tab[]; active: string; onChange: (id: string) => void }) {
  return (
    <nav className="tabbar">
      {tabs.map((t) => (
        <button key={t.id} className={active === t.id ? 'on' : ''} onClick={() => onChange(t.id)} aria-current={active === t.id}>
          <Icon name={t.icon} size={22} />
          {t.label}
          {!!t.badge && <span className="count" style={{ top: 6, right: 'calc(50% - 20px)' }}>{t.badge}</span>}
        </button>
      ))}
    </nav>
  );
}

export function Title({ text, sub }: { text: string; sub?: string }) {
  return (
    <div>
      <h1 className="h1">{text}</h1>
      {sub && <p className="muted" style={{ margin: '4px 0 0' }}>{sub}</p>}
    </div>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <div className="spinner-wrap" role="status">
      <span className="spinner" />
      <span className="muted">{label}</span>
    </div>
  );
}

export function CallButton({ phone, label, variant = 'soft' }: { phone: string; label: string; variant?: 'soft' | 'dark' | 'danger' }) {
  return (
    <a className={`btn btn-${variant}`} href={`tel:${phone}`} style={{ minHeight: 42, padding: '8px 14px', fontSize: 14 }}>
      <Icon name="phone" size={16} />
      {label}
    </a>
  );
}

export const birr = (n: number) => `${n.toLocaleString('en-US')} ብር`;
