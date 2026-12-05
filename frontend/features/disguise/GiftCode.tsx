'use client';

// Me → Gift code. To anyone else it's an ordinary promo-code box.
// The real code (given to her by a trusted service: 7711, a one-stop centre, a health worker)
// opens the hidden setup: safe PIN, optional emergency PIN, then a practice try.
// Any other code: "This code has expired." — exactly like a real shop.
import { useState } from 'react';
import { identifyPin, pinProblem, setHiddenPins } from '@/lib/pinStore';
import { ShopHeader } from '@/components/ui';
import { PinPad } from '@/components/PinPad';
import { Icon } from '@/components/Icon';
import { useT } from '@/lib/i18n';

const GIFT_CODE = (process.env.NEXT_PUBLIC_GIFT_CODE ?? 'SELAM').toUpperCase();

type Step =
  | { s: 'code' }
  | { s: 'safe'; first?: string }
  | { s: 'askEmergency'; safe: string }
  | { s: 'emergency'; safe: string; first?: string }
  | { s: 'practice' }
  | { s: 'done' };

export function GiftCode({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState<Step>({ s: 'code' });
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const t = useT();

  function submitCode() {
    setError('');
    if (code.trim().toUpperCase() === GIFT_CODE) { setCode(''); setStep({ s: 'safe' }); }
    else setError(t('ይህ ኮድ ጊዜው አልፎበታል።'));
  }

  async function save(safe: string, emergency?: string) {
    setBusy(true);
    await setHiddenPins(safe, emergency);
    setBusy(false);
    setStep({ s: 'practice' });
  }

  // The new safe PIN must differ from the shop PIN: if checkPin says 'shop', it's the shop PIN.
  async function differsFromShop(pin: string) {
    return (await identifyPin(pin)) !== 'shop'; // no side effects: setup never triggers the lockout
  }

  async function entered(pin: string) {
    setError('');
    if (step.s === 'safe') {
      const problem = pinProblem(pin);
      if (problem) return setError(t(problem));
      if (!step.first) {
        if (!(await differsFromShop(pin))) return setError(t('ይህ ቁጥር ከሌላው የይለፍ ቁጥርዎ የተለየ መሆን አለበት።'));
        return setStep({ s: 'safe', first: pin });
      }
      if (pin !== step.first) { setStep({ s: 'safe' }); return setError(t('ቁጥሮቹ አይመሳሰሉም። እንደገና ይጀምሩ።')); }
      return setStep({ s: 'askEmergency', safe: pin });
    }
    if (step.s === 'emergency') {
      const problem = pinProblem(pin, [step.safe]);
      if (problem) return setError(t(problem));
      if (!step.first) {
        if (!(await differsFromShop(pin))) return setError(t('ይህ ቁጥር ከሌላው የይለፍ ቁጥርዎ የተለየ መሆን አለበት።'));
        return setStep({ s: 'emergency', safe: step.safe, first: pin });
      }
      if (pin !== step.first) { setStep({ s: 'emergency', safe: step.safe }); return setError(t('ቁጥሮቹ አይመሳሰሉም። እንደገና ይጀምሩ።')); }
      return save(step.safe, pin);
    }
    if (step.s === 'practice') {
      setBusy(true);
      const r = await identifyPin(pin);
      setBusy(false);
      if (r === 'safe') setStep({ s: 'done' });
      else setError(t('ያ የድጋፍ ቁጥርዎ አይደለም። እንደገና ይሞክሩ።'));
    }
  }

  const pinStep = step.s === 'safe' || step.s === 'emergency' || step.s === 'practice';
  const title =
    step.s === 'safe' ? (step.first ? 'ለማረጋገጥ የድጋፍ ቁጥሩን እንደገና ያስገቡ' : 'የድጋፍ ቁጥር ይፍጠሩ')
    : step.s === 'emergency' ? (step.first ? 'ለማረጋገጥ የአደጋ ቁጥሩን እንደገና ያስገቡ' : 'የአደጋ ቁጥር ይፍጠሩ')
    : step.s === 'practice' ? 'ይለማመዱ፦ የድጋፍ ቁጥርዎን አሁን ያስገቡ' : '';
  const sub =
    step.s === 'safe' ? 'ይህ ቁጥር የድጋፍ ገጹን ይከፍታል። ከሱቅ ቁጥርዎ የተለየ ይሁን፤ ለማንም አይንገሩ።'
    : step.s === 'emergency' ? 'ይህ ቁጥር ሱቁን ይከፍታል፣ በጸጥታም ማንቂያ ይልካል። ሲገደዱ ይጠቀሙበት።'
    : step.s === 'practice' ? 'እንዳይረሱት አንድ ጊዜ ይሞክሩት።' : '';

  return (
    <>
      <ShopHeader onBack={onBack} title="የስጦታ ኮድ" />
      <div className="page narrow fade-in" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 16 }}>
        {step.s === 'code' && (
          <div className="card" style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'left' }}>
            <b style={{ fontSize: 18 }}><Icon name="gift" size={18} /> {t('የስጦታ ኮድ ያስገቡ')}</b>
            <span className="muted small">{t('ከጓደኛ ወይም ከማስታወቂያ የተቀበሉትን ኮድ ያስገቡ።')}</span>
            <label className="sr-only" htmlFor="gift">{t('የስጦታ ኮድ')}</label>
            <input id="gift" className="input code" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code}
              onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && code.trim() && submitCode()} />
            {error && <div className="note warn">{error}</div>}
            <button className="btn btn-dark btn-block" disabled={!code.trim()} onClick={submitCode}>{t('ተግብር')}</button>
          </div>
        )}

        {pinStep && (
          <>
            <h1 className="h1">{t(title)}</h1>
            <p className="muted" style={{ maxWidth: 420, margin: 0 }}>{t(sub)}</p>
            <PinPad onComplete={entered} disabled={busy} shake={!!error}
              resetKey={step.s + ('first' in step ? step.first ?? '' : '')} />
            <div className="auth-msg" role="alert" style={{ color: 'var(--danger)' }}>{busy ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : error}</div>
          </>
        )}

        {step.s === 'askEmergency' && (
          <div className="card" style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'left' }}>
            <b style={{ fontSize: 18 }}>{t('የአደጋ ቁጥር ማዘጋጀት ይፈልጋሉ?')}</b>
            <span className="muted small">{t('ሶስተኛ ቁጥር፦ ሱቁን ይከፍታል፣ ነገር ግን በጸጥታ ለባለሙያ ማንቂያ ይልካል። ሰው ስልክዎን እንዲከፍቱ ሲያስገድድዎ ይጠቅማል።')}</span>
            <button className="btn btn-dark btn-block" onClick={() => setStep({ s: 'emergency', safe: step.safe })}>{t('አዎ፣ አዘጋጅ')}</button>
            <button className="btn btn-ghost" disabled={busy} onClick={() => save(step.safe)}>{t('አሁን አይደለም')}</button>
          </div>
        )}

        {step.s === 'done' && (
          <div className="card" style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
            <span className="pin-logo" style={{ width: 64, height: 64 }}><Icon name="check" size={30} color="#fff" width={2.6} /></span>
            <b style={{ fontSize: 18 }}>{t('የስጦታ ኮዱ ተግባራዊ ሆኗል!')}</b>
            <span className="muted small">{t('ቀጣዩ ጊዜ መተግበሪያውን ሲከፍቱ፣ የድጋፍ ቁጥርዎን ያስገቡ።')}</span>
            <button className="btn btn-dark btn-block" onClick={onBack}>{t('ተመለስ')}</button>
          </div>
        )}
      </div>
    </>
  );
}
