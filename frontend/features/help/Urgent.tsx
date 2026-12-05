'use client';

// F5 Urgent call buttons + F6 Silent alert (Person 4)
import { useEffect, useState } from 'react';
import { sendSilentAlert } from '@/lib/api';
import { Icon } from '@/components/Icon';
import { CallButton, ShopHeader, Title } from '@/components/ui';

type AlertState = 'idle' | 'countdown' | 'sending' | 'sent';

export function Urgent({ onBack }: { onBack: () => void }) {
  const [state, setState] = useState<AlertState>('idle');
  const [left, setLeft] = useState(5);
  const [sentTo, setSentTo] = useState(0);

  useEffect(() => {
    if (state !== 'countdown') return;
    if (left === 0) {
      setState('sending');
      sendSilentAlert().then((r) => { setSentTo(r.sentTo); setState('sent'); });
      return;
    }
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [state, left]);

  return (
    <>
      <ShopHeader onBack={onBack} title="አስቸኳይ እርዳታ" />
      <div className="page narrow fade-in" style={{ paddingTop: 6 }}>
        <Title text="አሁን ለእርስዎ ደህና የሆነውን ይምረጡ" />

        <div className="danger-box">
          <div className="row small" style={{ fontWeight: 800, opacity: 0.9 }}><Icon name="phone" size={15} /> መናገር ከቻሉ</div>
          <h2>ይደውሉ — ጥሪዎቹ ነፃ ናቸው</h2>
          <div className="grid2">
            <a className="btn btn-white" href="tel:991">ፖሊስ 991</a>
            <a className="btn btn-glass" href="tel:7711">ነፃ መስመር 7711</a>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 18 }}>
          <div className="row small" style={{ fontWeight: 800, color: 'var(--danger)' }}><Icon name="bolt" size={15} /> መናገር ካልቻሉ</div>
          <b style={{ fontSize: 18 }}>ጸጥ ያለ ማንቂያ</b>
          <span className="muted small">ቦታዎን የያዘ መልእክት ለታመኑ ሰዎችዎና ለሰለጠነ ባለሙያ ይልካል። በመልእክቶችዎ ውስጥ ምንም አይታይም።</span>
          {state === 'idle' && (
            <button className="btn btn-danger btn-block" style={{ minHeight: 58, fontSize: 17 }} onClick={() => { setLeft(5); setState('countdown'); }}>
              ማንቂያ ላክ
            </button>
          )}
          {state === 'countdown' && (
            <>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 48, fontWeight: 800, color: 'var(--danger)', lineHeight: 1 }}>{left}</div>
                <div className="muted small">ሰከንድ ውስጥ ይላካል</div>
              </div>
              <button className="btn btn-outline btn-block" onClick={() => setState('idle')}>ሰርዝ</button>
            </>
          )}
          {state === 'sending' && <div className="note warn">በመላክ ላይ…</div>}
          {state === 'sent' && (
            <div className="note ok"><Icon name="check" size={18} /> ማንቂያው ለ{sentTo} የታመኑ ሰዎችና ለባለሙያ ተልኳል። የቻሉትን ያህል ደህንነትዎን ይጠብቁ።</div>
          )}
          <div className="row small muted"><Icon name="user" size={14} /> የታመኑ ሰዎች (ለሙከራ)፦ እህቴ · ጓደኛዬ ቤተልሔም</div>
        </div>

        <div className="card-soft" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <b>ሌሎች ነፃ መስመሮች</b>
          <div className="chips wrap">
            <CallButton phone="8844" label="ኤምኤስአይ 8844" />
            <CallButton phone="9043" label="ኤሊዳ 9043" />
            <CallButton phone="8797" label="ሕገወጥ ዝውውር 8797" />
          </div>
        </div>

        <div className="note warn"><Icon name="alert" size={18} /> ጥሪዎች በስልክዎ የጥሪ ታሪክ ውስጥ ይታያሉ። ስልክዎን የሚፈትሽ ሰው ካለ ያጥፏቸው።</div>
      </div>
    </>
  );
}
