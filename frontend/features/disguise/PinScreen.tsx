'use client';

// F1 PIN lock (Person 1), designed as an ordinary shop sign-in page.
// Shop PIN → shop, safe PIN → support side, emergency PIN → shop + silent alert.
// Anything else shows a normal "wrong passcode" error. The PINs are checked by lib/pinStore
// (Option A: on the phone, disguised). The demo hint only shows in demo mode.
import { useCallback, useState } from 'react';
import { checkPin, DEMO_MODE, DEMO_PINS, lockRemaining, openVault, resetAccount, SHOP_PIN, type PinRole, type Vault } from '@/lib/pinStore';
import { LogoMark, Wordmark } from '@/components/Logo';
import { PinPad } from '@/components/PinPad';
import { LanguageSwitch, useT } from '@/lib/i18n';

export function PinScreen({ onUnlock, onReset }: { onUnlock: (r: PinRole, vault: Vault | null) => void; onReset: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const t = useT();

  const fail = useCallback((msg: string) => {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 400);
  }, []);

  const submit = useCallback(async (pin: string) => {
    setBusy(true);
    setError('');
    const r = await checkPin(pin);
    // The safety PIN also unlocks her list of chats; the PIN itself goes no further than this screen.
    const vault = r === 'safe' ? await openVault(pin) : null;
    setBusy(false);
    // Ordinary shop messages — nothing hints at a hidden side.
    if (r === 'wrong') fail(t('የተሳሳተ ቁጥር። እንደገና ይሞክሩ።'));
    else if (r === 'locked') fail(t('ብዙ ሙከራዎች። ከ{n} ሰከንድ በኋላ እንደገና ይሞክሩ።', { n: Math.ceil(lockRemaining() / 1000) }));
    else onUnlock(r, vault);
  }, [onUnlock, fail, t]);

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
        <p className="auth-sub">{t('ትዕዛዞችዎንና የተቀመጡ ካርዶችዎን ለማየት የይለፍ ቁጥርዎን ያስገቡ')}</p>

        <PinPad onComplete={submit} disabled={busy} shake={shake} />

        <div className="auth-msg" role="alert">
          {busy ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : error}
        </div>

        {!confirmReset ? (
          <button type="button" className="link auth-forgot" onClick={() => setConfirmReset(true)}>{t('ቁጥሩን ረሱት?')}</button>
        ) : (
          <div className="auth-reset" role="alertdialog">
            <p>{t('አዲስ የይለፍ ቁጥር ለማዘጋጀት በዚህ ስልክ ላይ ያለው የሱቅ መረጃ ይጠፋል።')}</p>
            <div className="row" style={{ gap: 8, justifyContent: 'center' }}>
              <button type="button" className="btn btn-rose" style={{ minHeight: 40 }} onClick={() => { resetAccount(); onReset(); }}>{t('አዲስ ጀምር')}</button>
              <button type="button" className="btn btn-ghost" style={{ minHeight: 40 }} onClick={() => setConfirmReset(false)}>{t('ሰርዝ')}</button>
            </div>
          </div>
        )}

        {DEMO_MODE
          ? <p className="auth-demo">{t('ለሙከራ፦ ሱቅ {shop} · ድጋፍ {safe} · አስቸኳይ {emergency}', DEMO_PINS)}</p>
          : <p className="auth-demo">{t('የግዢ ቁጥር፦ {pin}', { pin: SHOP_PIN })}</p>}
      </main>
    </div>
  );
}
