'use client';

// F1 Two-PIN lock (Person 1), designed as an ordinary shop sign-in page.
// The 4-digit PIN decides what opens: shop PIN → shop, safe PIN → support side,
// emergency PIN → shop + silent alert. Anything else shows a normal "wrong PIN" error.
// Nothing is saved: the PIN lives only in memory and is cleared after every try.
import { useCallback, useEffect, useState } from 'react';
import { checkPin } from '@/lib/api';
import { DEMO_PINS } from '@/lib/mock';
import type { PinResult } from '@/lib/types';
import { LogoMark, Wordmark } from '@/components/Logo';
import { LanguageSwitch, useT } from '@/lib/i18n';

export function PinScreen({ onUnlock }: { onUnlock: (r: Exclude<PinResult, 'wrong'>) => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const t = useT();

  const submit = useCallback(async (value: string) => {
    setBusy(true);
    const r = await checkPin(value);
    setBusy(false);
    setPin('');
    if (r === 'wrong') {
      // A normal shop error — nothing hints at a hidden side.
      setError(t('የተሳሳተ ቁጥር። እንደገና ይሞክሩ።'));
      setShake(true);
      setTimeout(() => setShake(false), 400);
    } else {
      onUnlock(r);
    }
  }, [onUnlock, t]);

  const press = useCallback((d: string) => {
    if (busy) return;
    setError('');
    setPin((p) => {
      if (p.length >= 4) return p;
      const next = p + d;
      if (next.length === 4) void submit(next);
      return next;
    });
  }, [busy, submit]);

  const back = useCallback(() => { setError(''); setPin((p) => p.slice(0, -1)); }, []);

  // Physical keyboard works too (desktop).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.tagName === 'SELECT') return;
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') back();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press, back]);

  return (
    <div className="auth">
      {/* Full-bleed picture of a happy woman (see .auth-bg in globals.css) */}
      <div className="auth-bg" aria-hidden />

      <header className="auth-top">
        <span className="logo-lockup"><LogoMark size={38} /><Wordmark size={26} light /></span>
        <div className="auth-lang"><LanguageSwitch compact /></div>
      </header>

      {/* Left: a general welcome */}
      <section className="auth-welcome">
        <h2>{t('እንኳን ደህና መጣሽ')}</h2>
        <p>{t('ስላየንሽ ደስ ብሎናል። ይህ ቦታ ላንቺ ነው — በራስሽ ጊዜና በራስሽ መንገድ።')}</p>
      </section>

      {/* Right: PIN keypad, as before */}
      <main className="auth-panel">
        <div className="auth-panel-brand"><Wordmark size={30} light /></div>
        <p className="auth-sub">{t('ትዕዛዞችዎንና የተቀመጡ ካርዶችዎን ለማየት የይለፍ ቁጥርዎን ያስገቡ')}</p>

        <div className={`pin-dots ${shake ? 'shake' : ''}`} aria-label={`${pin.length}/4`}>
          {[0, 1, 2, 3].map((i) => <i key={i} className={i < pin.length ? 'on' : ''} />)}
        </div>

        <div className="auth-msg" role="alert">
          {busy ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : error}
        </div>

        <div className="keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button key={d} type="button" className="key" onClick={() => press(d)}>{d}</button>
          ))}
          <span />
          <button type="button" className="key" onClick={() => press('0')}>0</button>
          <button type="button" className="key key-ghost" onClick={back} aria-label={t('አጥፋ')}>
            ⌫
          </button>
        </div>

        <button type="button" className="link auth-forgot">{t('ቁጥሩን ረሱት?')}</button>

        {/* ለሙከራ ብቻ — ለእውነተኛ ተጠቃሚዎች ከማሳየትዎ በፊት ያጥፉት */}
        <p className="auth-demo">{t('ለሙከራ፦ ሱቅ {shop} · ድጋፍ {safe} · አስቸኳይ {emergency}', DEMO_PINS)}</p>
      </main>
    </div>
  );
}
