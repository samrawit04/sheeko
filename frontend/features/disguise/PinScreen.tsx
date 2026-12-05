'use client';

// F1 Two-PIN lock (Person 1)
import { useState } from 'react';
import { checkPin } from '@/lib/api';
import { DEMO_PINS } from '@/lib/mock';
import type { PinResult } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { LanguageSwitch, useT } from '@/lib/i18n';

export function PinScreen({ onUnlock }: { onUnlock: (r: Exclude<PinResult, 'wrong'>) => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const t = useT();

  async function press(d: string) {
    if (busy) return;
    setError(false);
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length === 4) {
      setBusy(true);
      const r = await checkPin(next);
      setBusy(false);
      setPin('');
      // A wrong PIN looks like any shopping app: nothing hints at a hidden side.
      if (r === 'wrong') setError(true);
      else onUnlock(r);
    }
  }

  return (
    <div className="pin-wrap">
      <LanguageSwitch />
      <span className="pin-logo"><Icon name="bag" size={36} color="#fff" /></span>
      <div style={{ textAlign: 'center' }}>
        <div className="brand" style={{ justifyContent: 'center', fontSize: 28 }}>{t('ቆንጆ')}<b>.</b></div>
        <div className="muted">{t('ትዕዛዞችዎንና የተቀመጡ ካርዶችዎን ለማየት የይለፍ ቁጥርዎን ያስገቡ')}</div>
      </div>
      <div className={`pin-dots ${error ? 'shake' : ''}`} aria-label={t('{n} ከ4 ቁጥሮች ገብተዋል', { n: pin.length })}>
        {[0, 1, 2, 3].map((i) => <i key={i} className={i < pin.length ? 'on' : ''} />)}
      </div>
      <div style={{ minHeight: 20, color: 'var(--danger)', fontSize: 14, fontWeight: 600 }}>{error && t('የተሳሳተ ቁጥር። እንደገና ይሞክሩ።')}</div>
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} className="key" onClick={() => press(d)}>{d}</button>
        ))}
        <span />
        <button className="key" onClick={() => press('0')}>0</button>
        <button className="key" aria-label={t('አጥፋ')} style={{ background: 'transparent', boxShadow: 'none' }} onClick={() => setPin(pin.slice(0, -1))}>⌫</button>
      </div>
      <button className="link" style={{ color: 'var(--muted)' }}>{t('ቁጥሩን ረሱት?')}</button>
      {/* ለሙከራ ብቻ — ለእውነተኛ ተጠቃሚዎች ከማሳየትዎ በፊት ያጥፉት */}
      <p className="muted small" style={{ textAlign: 'center', margin: 0 }}>
        {t('ለሙከራ፦ ሱቅ {shop} · ድጋፍ {safe} · አስቸኳይ {emergency}', DEMO_PINS)}
      </p>
    </div>
  );
}
