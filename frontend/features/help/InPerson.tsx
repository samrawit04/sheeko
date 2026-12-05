'use client';

// F12 Report in person (Person 4). Get user's real location and fetch nearby places from backend.
import { useEffect, useState } from 'react';
import { getServices } from '@/lib/api';
import { DEMO_LOCATION, SERVICE_LABEL } from '@/lib/mock';
import type { IconName, ServiceType } from '@/lib/types';
import type { Service } from '@/lib/types';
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

type Location = { lat: number; lng: number; label: string };

export function InPerson({ onBack }: { onBack: () => void }) {
  const [filter, setFilter] = useState<ServiceType | 'all'>('all');
  const [mapWarn, setMapWarn] = useState<string | null>(null);
  const [location, setLocation] = useState<Location | null>(null);
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<(Service & { km: number })[]>([]);
  const t = useT();

  // Fetch user's real location on mount
  useEffect(() => {
    setLoading(true);

    // Try to get cached location from localStorage first
    const cached = localStorage.getItem('sheeko_location');
    if (cached) {
      try {
        const loc = JSON.parse(cached);
        setLocation(loc);
        setLoading(false);
        return;
      } catch (e) {
        console.error('Failed to parse cached location:', e);
      }
    }

    // Request real location from device
    if (!navigator.geolocation) {
      setLocation(DEMO_LOCATION as Location);
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const loc: Location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          label: 'Your location',
        };
        setLocation(loc);
        // Cache location in localStorage
        localStorage.setItem('sheeko_location', JSON.stringify(loc));
        setLoading(false);
      },
      (error) => {
        console.error('Geolocation error:', error.code, error.message);
        // Silently fallback to demo location without showing error
        setLocation(DEMO_LOCATION as Location);
        setLoading(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }, [t]);

  // Fetch services when location changes
  useEffect(() => {
    if (!location) return;
    getServices(location.lat, location.lng).then(setServices).catch((err) => {
      console.error('Failed to load services:', err);
      setServices([]);
    });
  }, [location]);

  const shown = services.filter((s) => filter === 'all' || s.type === filter);

  return (
    <>
      <ShopHeader onBack={onBack} title="በአካል ይሂዱ" />
      <div className="page fade-in" style={{ paddingTop: 6 }}>
        <Title text="በአቅራቢያዎ ያሉ የእርዳታ ቦታዎች" />
        {loading ? (
          <div className="row muted small" style={{ justifyContent: 'center', padding: '20px' }}>
            {t('ቦታ በመጠየቅ ላይ...')}
          </div>
        ) : (
          <div className="row muted small"><Icon name="pin" size={14} /> {t('በ{place} አቅራቢያ', { place: location?.label || '' })}</div>
        )}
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
        <p className="muted small" style={{ textAlign: 'center' }}>{t('የእርስዎ ስልክ ቦታ በማይታይ መንገድ ጥቅም ላይ ሊውል ይችላል። ስልክዎን ወደ ሚስጥር አሁን ይለውጡ።')}</p>
      </div>
    </>
  );
}
