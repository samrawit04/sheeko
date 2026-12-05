'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { IconName } from '@/lib/types';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { LanguageSwitch, useT } from '@/lib/i18n';

// Quick exit is available to every support screen through this context.
export const ExitContext = createContext<null | (() => void)>(null);

// Tabs for the current side (shop or support). Shown as a top nav on desktop
// and as the bottom tab bar on phones.
// desk: 'icon' → on desktop shown as a labelled icon on the right (cart, account) instead of a menu link.
// iconOnly: show just the icon (label kept for screen readers).
export interface Tab { id: string; label: string; icon: IconName; badge?: number; desk?: 'icon'; iconOnly?: boolean }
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
      {nav.tabs.filter((tab) => tab.id !== 'exit' && tab.desk !== 'icon').map((tab) => (
        <button key={tab.id} className={nav.active === tab.id ? 'on' : ''} onClick={() => nav.onChange(tab.id)} aria-current={nav.active === tab.id}>
          {t(tab.label)}
        </button>
      ))}
    </nav>
  );
}

/** Desktop-only labelled icons on the right of the header (e.g. account, cart). */
export function NavIcons() {
  const nav = useContext(NavContext);
  const t = useT();
  if (!nav) return null;
  const items = nav.tabs.filter((tab) => tab.desk === 'icon');
  if (!items.length) return null;
  return (
    <div className="nav-icons">
      {items.map((tab) => (
        <button key={tab.id} className={`nav-icon ${nav.active === tab.id ? 'on' : ''}`} onClick={() => nav.onChange(tab.id)} aria-current={nav.active === tab.id}
          aria-label={tab.iconOnly ? t(tab.label) : undefined} title={tab.iconOnly ? t(tab.label) : undefined}>
          <span className="nav-icon-ico">
            <Icon name={tab.icon} size={21} />
            {!!tab.badge && <span className="count">{tab.badge}</span>}
          </span>
          {!tab.iconOnly && <span className="nav-icon-label">{t(tab.label)}</span>}
        </button>
      ))}
    </div>
  );
}

/** Thin promo strip above the header (desktop) — part of the shop disguise on every page. */
export function Announcement() {
  const t = useT();
  return (
    <div className="announce">
      <span><Icon name="store" size={14} color="currentColor" /> {t('ከ2,000 ብር በላይ ነፃ ማድረሻ')}</span>
      <span className="announce-sep" aria-hidden>•</span>
      <span>{t('በ7 ቀናት ውስጥ በነፃ መመለስ ይቻላል')}</span>
      <span className="announce-sep" aria-hidden>•</span>
      <span>{t('ክፍያ ሲደርስ · ቴሌብር · ሲቢኢ ብር')}</span>
    </div>
  );
}

export function Brand() {
  return <Logo size={34} />;
}

// Same header on both sides, so the support side still looks like the shop.
export function ShopHeader({ onBack, title, right }: { onBack?: () => void; title?: string; right?: ReactNode }) {
  const exit = useContext(ExitContext);
  const t = useT();
  return (
    <header className="header">
      {/* Promo strip only on the shop side; the support side (where Exit exists) stays calm and clean. */}
      {!exit && <Announcement />}
      <div className="head-row">
      {onBack && (
        <button className="icon-btn" onClick={onBack} aria-label={t('ተመለስ')}>
          <Icon name="back" />
        </button>
      )}
      {title ? <><span className="desk-only"><Brand /></span><span className="crumb mob-only">{t(title)}</span></> : <Brand />}
      <div className="header-right">
        {right}
        <NavIcons />
        <LanguageSwitch compact />
        {exit && (
          <button className="exit-pill" onClick={exit} aria-label={t('በፍጥነት ውጣ')}>
            <Icon name="x" size={14} color="#fff" width={2.6} /> {t('በፍጥነት ውጣ')}
          </button>
        )}
      </div>
      </div>
      <div className="subnav desk-only">
        <div className="subnav-row">
          <TopNav />
          {title && <div className="crumbs"><span>{t('መነሻ')}</span><Icon name="chevron" size={12} /><b>{t(title)}</b></div>}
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
        <button key={t.id} className={active === t.id ? 'on' : ''} onClick={() => onChange(t.id)} aria-current={active === t.id}
          aria-label={t.iconOnly ? tr(t.label) : undefined}>
          <Icon name={t.icon} size={t.iconOnly ? 24 : 22} />
          {!t.iconOnly && tr(t.label)}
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
