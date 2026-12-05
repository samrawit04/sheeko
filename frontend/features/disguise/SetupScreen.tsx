'use client';

// First run: create the SHOP passcode, like any shopping app. Nothing mentions a hidden side.
// (The safe PIN is set later, only through Me → Gift code.)
import { useState } from 'react';
import { createAccount, createDemoAccount, DEMO_MODE, pinProblem } from '@/lib/pinStore';
import { LogoMark, Wordmark } from '@/components/Logo';
import { PinPad } from '@/components/PinPad';
import { LanguageSwitch, useT } from '@/lib/i18n';

export function SetupScreen({ onDone }: { onDone: () => void }) {
  const [first, setFirst] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const t = useT();

  async function entered(pin: string) {
    setError('');
    if (!first) {
      const problem = pinProblem(pin);
      if (problem) return setError(t(problem));
      return setFirst(pin);
    }
    if (pin !== first) {
      setFirst(null);
      return setError(t('ቁጥሮቹ አይመሳሰሉም። እንደገና ይጀምሩ።'));
    }
    setBusy(true);
    await createAccount(pin);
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
        <h2>{t('እንኳን ወደ ቆንጆ በደህና መጡ')}</h2>
        <p>{t('ትዕዛዞችዎንና የተቀመጡ ካርዶችዎን ለመጠበቅ የይለፍ ቁጥር ይፍጠሩ።')}</p>
      </section>

      <main className="auth-panel">
        <div className="auth-panel-brand"><Wordmark size={30} light /></div>
        <p className="auth-sub">{first ? t('ለማረጋገጥ ቁጥሩን እንደገና ያስገቡ') : t('ባለ 6 አሃዝ የይለፍ ቁጥር ይፍጠሩ')}</p>
        <PinPad onComplete={entered} disabled={busy} shake={!!error} resetKey={first} />
        <div className="auth-msg" role="alert">{busy ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : error}</div>
        {DEMO_MODE && (
          <button type="button" className="link auth-forgot" onClick={useDemo} disabled={busy}>{t('ለሙከራ፦ የሙከራ ቁጥሮችን ተጠቀም')}</button>
        )}
      </main>
    </div>
  );
}
