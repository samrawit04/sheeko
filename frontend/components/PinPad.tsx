'use client';

// Shared PIN keypad (4 digits): dots + number pad + physical keyboard. Calls onComplete when full,
// then clears itself. The PIN lives only in this component's memory.
import { useCallback, useEffect, useState } from 'react';
import { PIN_LENGTH } from '@/lib/pinStore';
import { useT } from '@/lib/i18n';

export function PinPad({ onComplete, disabled, shake, resetKey }: {
  onComplete: (pin: string) => void;
  disabled?: boolean;
  shake?: boolean;
  resetKey?: unknown; // change it to clear the dots
}) {
  const [pin, setPin] = useState('');
  const t = useT();

  useEffect(() => { setPin(''); }, [resetKey]);

  const press = useCallback((d: string) => {
    if (disabled) return;
    setPin((p) => {
      if (p.length >= PIN_LENGTH) return p;
      const next = p + d;
      if (next.length === PIN_LENGTH) {
        setTimeout(() => { onComplete(next); setPin(''); }, 120); // let the last dot show
      }
      return next;
    });
  }, [disabled, onComplete]);

  const back = useCallback(() => setPin((p) => p.slice(0, -1)), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') back();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press, back]);

  return (
    <>
      <div className={`pin-dots ${shake ? 'shake' : ''}`} aria-label={`${pin.length}/${PIN_LENGTH}`}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => <i key={i} className={i < pin.length ? 'on' : ''} />)}
      </div>
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" className="key" disabled={disabled} onClick={() => press(d)}>{d}</button>
        ))}
        <span />
        <button type="button" className="key" disabled={disabled} onClick={() => press('0')}>0</button>
        <button type="button" className="key key-ghost" onClick={back} aria-label={t('አጥፋ')}>⌫</button>
      </div>
    </>
  );
}
