'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { IconName } from '@/lib/types';
import { Icon } from './Icon';
import { LanguageSwitch, useT } from '@/lib/i18n';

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
  const t = useT();
  if (!nav) return null;
  return (
    <nav className="topnav" aria-label={t('ዋና ምናሌ')}>
      {nav.tabs.filter((tab) => tab.id !== 'exit').map((tab) => (
        <button key={tab.id} className={nav.active === tab.id ? 'on' : ''} onClick={() => nav.onChange(tab.id)} aria-current={nav.active === tab.id}>
          <Icon name={tab.icon} size={17} /> {t(tab.label)}{tab.badge ? ` (${tab.badge})` : ''}
        </button>
      ))}
    </nav>
  );
}

export function Brand() {
  const t = useT();
  return <div className="brand">{t('ቆንጆ')}<b>.</b></div>;
}

// Same header on both sides, so the support side still looks like the shop.
export function ShopHeader({ onBack, title, right }: { onBack?: () => void; title?: string; right?: ReactNode }) {
  const exit = useContext(ExitContext);
  const t = useT();
  return (
    <header className="header">
      <div className="head-row">
      {onBack && (
        <button className="icon-btn" onClick={onBack} aria-label={t('ተመለስ')}>
          <Icon name="back" />
        </button>
      )}
      {title ? <><span className="desk-only"><Brand /></span><span className="crumb">{t(title)}</span></> : <Brand />}
      <TopNav />
      <div className="header-right">
        <LanguageSwitch compact />
        {right}
        {exit && (
          <button className="exit-pill" onClick={exit} aria-label={t('ፈጣን መውጫ')}>
            <Icon name="x" size={14} color="#fff" width={2.6} /> {t('ውጣ')}
          </button>
        )}
      </div>
      </div>
    </header>
  );
}

export function TabBar({ tabs, active, onChange }: { tabs: Tab[]; active: string; onChange: (id: string) => void }) {
  const tr = useT();
  return (
    <nav className="tabbar">
      {tabs.map((t) => (
        <button key={t.id} className={active === t.id ? 'on' : ''} onClick={() => onChange(t.id)} aria-current={active === t.id}>
          <Icon name={t.icon} size={22} />
          {tr(t.label)}
          {!!t.badge && <span className="count" style={{ top: 6, right: 'calc(50% - 20px)' }}>{t.badge}</span>}
        </button>
      ))}
    </nav>
  );
}

export function Title({ text, sub }: { text: string; sub?: string }) {
  const t = useT();
  return (
    <div>
      <h1 className="h1">{t(text)}</h1>
      {sub && <p className="muted" style={{ margin: '4px 0 0' }}>{t(sub)}</p>}
    </div>
  );
}

export function Spinner({ label }: { label: string }) {
  const t = useT();
  return (
    <div className="spinner-wrap" role="status">
      <span className="spinner" />
      <span className="muted">{t(label)}</span>
    </div>
  );
}

export function CallButton({ phone, label, variant = 'soft' }: { phone: string; label: string; variant?: 'soft' | 'dark' | 'danger' }) {
  const t = useT();
  return (
    <a className={`btn btn-${variant}`} href={`tel:${phone}`} style={{ minHeight: 42, padding: '8px 14px', fontSize: 14 }}>
      <Icon name="phone" size={16} />
      {t(label)}
    </a>
  );
}

// Price in birr. Pass t so the currency word follows the chosen language.
export const birr = (n: number, t?: (s: string, v?: Record<string, string | number>) => string) =>
  t ? t('{n} ብር', { n: n.toLocaleString('en-US') }) : `${n.toLocaleString('en-US')} ብር`;
