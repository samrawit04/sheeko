'use client';

// F12 Report in person (Person 4). Distance is computed on the phone; location never leaves it.
import { useMemo, useState } from 'react';
import { getServices } from '@/lib/api';
import { DEMO_LOCATION, SERVICE_LABEL } from '@/lib/mock';
import type { IconName, ServiceType } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { CallButton, ShopHeader, Title } from '@/components/ui';
import { useT } from '@/lib/i18n';

const FILTERS: (ServiceType | 'all')[] = ['all', 'one_stop', 'police', 'legal', 'hospital', 'shelter'];
const TYPE_STYLE: Record<ServiceType, { icon: IconName; bg: string; fg: string }> = {
  one_stop: { icon: 'shield', bg: '#dcfce7', fg: '#15803d' },
  police: { icon: 'shield', bg: '#e0ecff', fg: '#1d4ed8' },
  legal: { icon: 'check', bg: '#fbf1df', fg: '#8a5a00' },
  hospital: { icon: 'heart', bg: '#e3f4ec', fg: '#157a52' },
  shelter: { icon: 'home', bg: '#f1e8ff', fg: '#6d28d9' },
};

export function InPerson({ onBack }: { onBack: () => void }) {
  const [filter, setFilter] = useState<ServiceType | 'all'>('all');
  const [mapWarn, setMapWarn] = useState<string | null>(null);
  const t = useT();
  const list = useMemo(() => getServices(DEMO_LOCATION.lat, DEMO_LOCATION.lng), []);
  const shown = list.filter((s) => filter === 'all' || s.type === filter);

  return (
    <>
      <ShopHeader onBack={onBack} title="በአካል ይሂዱ" />
      <div className="page fade-in" style={{ paddingTop: 6 }}>
        <Title text="በአቅራቢያዎ ያሉ የእርዳታ ቦታዎች" />
        <div className="row muted small"><Icon name="pin" size={14} /> {t('በ{place} አቅራቢያ (የሙከራ ቦታ)', { place: t(DEMO_LOCATION.label) })}</div>
        <div className="chips">
          {FILTERS.map((f) => (
            <button key={f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>{f === 'all' ? t('ሁሉም') : t(SERVICE_LABEL[f])}</button>
          ))}
        </div>
        <div className="cards">
        {shown.map((s) => {
          const st = TYPE_STYLE[s.type];
          return (
            <div key={s.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <span className="avatar" style={{ background: st.bg, borderRadius: 14 }}><Icon name={st.icon} color={st.fg} /></span>
                <div style={{ flex: 1 }}>
                  <b>{t(s.name)}</b>
                  <div className="muted small">{t(SERVICE_LABEL[s.type])} · {t(s.address)}</div>
                  <div className="muted small">{t(s.hours)}</div>
                </div>
                <span className="badge" style={{ background: 'var(--surface)' }}>{t('{n} ኪ.ሜ', { n: s.km.toFixed(1) })}</span>
              </div>
              <div className="row">
                <CallButton phone={s.phone} label={t('ይደውሉ {phone}', { phone: s.phone })} variant="dark" />
                <button className="btn btn-soft" style={{ minHeight: 42, padding: '8px 14px', fontSize: 14 }} onClick={() => setMapWarn(mapWarn === s.id ? null : s.id)}>
                  <Icon name="pin" size={16} /> {t('አቅጣጫ')}
                </button>
              </div>
              {mapWarn === s.id && (
                <div className="note warn" style={{ flexDirection: 'column' }}>
                  <span>{t('ጉግል ካርታን መክፈት ይህን ቦታ በካርታ ታሪክዎ ውስጥ ያስቀምጣል። ደህና ከሆነ ብቻ ይቀጥሉ።')}</span>
                  <a className="btn btn-dark" style={{ minHeight: 40 }} target="_blank" rel="noreferrer"
                    href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}>{t('ወደ ካርታ ቀጥል')}</a>
                </div>
              )}
            </div>
          );
        })}
        </div>
        <p className="muted small" style={{ textAlign: 'center' }}>{t('የሙከራ ዝርዝር። ከመጀመሩ በፊት እያንዳንዱ ቦታ ከአጋሮች ጋር ይረጋገጣል።')}</p>
      </div>
    </>
  );
}
