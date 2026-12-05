'use client';

// First visit, once: she enters her SECRET PIN and goes straight to the help screens.
// The shopping PIN is 1111 for everyone and is shown at the bottom.
// After this she only ever sees the normal PIN screen.
import { useState } from 'react';
import { createAccount, createDemoAccount, DEMO_MODE, pinProblem, SHOP_PIN } from '@/lib/pinStore';
import { LogoMark, Wordmark } from '@/components/Logo';
import { PinPad } from '@/components/PinPad';
import { LanguageSwitch, useT } from '@/lib/i18n';

// After her secret PIN she goes straight to the help screens; demo numbers go to the PIN screen.
export function SetupScreen({ onDone }: { onDone: (next: 'safe' | 'locked') => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const t = useT();

  async function entered(pin: string) {
    setError('');
    const problem = pinProblem(pin, [SHOP_PIN]); // must not be the shopping PIN
    if (problem) return setError(t(problem));
    setBusy(true);
    await createAccount(pin);
    onDone('safe'); // she just typed her secret PIN: open the help screens
  }

  async function useDemo() {
    setBusy(true);
    await createDemoAccount();
    onDone('locked'); // demo: type 1111 (shop) or 2580 (help) on the PIN screen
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
        <p>{t('ስላየንሽ ደስ ብሎናል። ይህ ቦታ ላንቺ ነው — በራስሽ ጊዜና በራስሽ መንገድ።')}</p>
      </section>

      <main className="auth-panel">
        <div className="auth-panel-brand"><Wordmark size={30} light /></div>
        <p className="auth-sub" style={{ fontWeight: 700 }}>{t('ሚስጥራዊ የይለፍ ቃል አስገቢ')}</p>
        <PinPad onComplete={entered} disabled={busy} shake={!!error} />
        <div className="auth-msg" role="alert">{busy ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : error}</div>
        {DEMO_MODE && (
          <button type="button" className="link auth-forgot" onClick={useDemo} disabled={busy}>{t('ለሙከራ፦ የሙከራ ቁጥሮችን ተጠቀም')}</button>
        )}
        <p className="auth-demo">{t('የግዢ ቁጥር፦ {pin}', { pin: SHOP_PIN })}</p>
      </main>
    </div>
  );
}
