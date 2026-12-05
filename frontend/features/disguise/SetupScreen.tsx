'use client';

// First visit, once: create a 4-digit SHOPPING PIN, then a 4-digit SAFETY PIN. Then she goes to the shop.
// After this she only ever sees the normal PIN screen.
import { useState } from 'react';
import { createAccount, createDemoAccount, DEMO_MODE, pinProblem } from '@/lib/pinStore';
import { LogoMark, Wordmark } from '@/components/Logo';
import { PinPad } from '@/components/PinPad';
import { LanguageSwitch, useT } from '@/lib/i18n';

export function SetupScreen({ onDone }: { onDone: () => void }) {
  const [shopPin, setShopPin] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const t = useT();

  async function entered(pin: string) {
    setError('');
    if (!shopPin) return setShopPin(pin); // step 1 done: shopping PIN
    const problem = pinProblem(pin, [shopPin]); // step 2: safety PIN must be different
    if (problem) return setError(t(problem));
    setBusy(true);
    await createAccount(shopPin, pin);
    onDone();
  }

  async function useDemo() {
    setBusy(true);
    await createDemoAccount();
    onDone();
  }

  return (
    <div className="auth">
      <div className="auth-bg" aria-hidden />
      <header className="auth-top">
        <span className="logo-lockup"><LogoMark size={38} /><Wordmark size={26} light /></span>
        <div className="auth-lang"><LanguageSwitch compact /></div>
      </header>

      <section className="auth-welcome">
        <h2>{t('እንኳን ደህና መጣሽ')}</h2>
        <p>{t('ሁለት ቁጥሮችን ይፍጠሩ፦ አንዱ ለግዢ፣ ሌላው ለደህንነትዎ።')}</p>
      </section>

      <main className="auth-panel">
        <div className="auth-panel-brand"><Wordmark size={30} light /></div>
        <p className="auth-step">{t('ደረጃ {n} ከ{total}', { n: shopPin ? 2 : 1, total: 2 })}</p>
        <p className="auth-sub" style={{ fontWeight: 700 }}>
          {shopPin ? t('የደህንነት ቁጥር ይፍጠሩ (4 አሃዝ)') : t('የግዢ ቁጥር ይፍጠሩ (4 አሃዝ)')}
        </p>
        <p className="auth-sub" style={{ marginTop: -6 }}>
          {shopPin ? t('ይህ ቁጥር የእርዳታ ገጹን ይከፍታል። ለማንም አይንገሩ።') : t('ይህ ቁጥር ሱቁን ይከፍታል።')}
        </p>
        <PinPad onComplete={entered} disabled={busy} shake={!!error} resetKey={shopPin} />
        <div className="auth-msg" role="alert">{busy ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : error}</div>
        {shopPin && !busy && (
          <button type="button" className="link auth-forgot" onClick={() => { setShopPin(null); setError(''); }}>{t('ተመለስ')}</button>
        )}
        {DEMO_MODE && !shopPin && (
          <button type="button" className="link auth-forgot" onClick={useDemo} disabled={busy}>{t('ለሙከራ፦ የሙከራ ቁጥሮችን ተጠቀም')}</button>
        )}
      </main>
    </div>
  );
}
