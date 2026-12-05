'use client';

// F5 Urgent call buttons + F6 Silent alert (Person 4)
import { useEffect, useState } from 'react';
import { sendSilentAlert } from '@/lib/api';
import { DEMO_LOCATION, DEMO_TRUSTED_CONTACTS } from '@/lib/mock';
import { Icon } from '@/components/Icon';
import { CallButton, ShopHeader, Title } from '@/components/ui';
import { useT } from '@/lib/i18n';

type AlertState = 'idle' | 'countdown' | 'sending' | 'sent' | 'failed';

export function Urgent({ onBack, code }: { onBack: () => void; code?: string }) {
  const [state, setState] = useState<AlertState>('idle');
  const [left, setLeft] = useState(5);
  const [sentTo, setSentTo] = useState(0);
  const t = useT();

  useEffect(() => {
    if (state !== 'countdown') return;
    if (left === 0) {
      setState('sending');
      // Demo: fixed location and fictional contacts. Production: GPS (only if she allows) and her own contacts.
      sendSilentAlert({
        source: 'silent_alert',
        contacts: DEMO_TRUSTED_CONTACTS.map((c) => c.phone),
        location: { lat: DEMO_LOCATION.lat, lng: DEMO_LOCATION.lng },
        code,
      })
        .then((r) => { setSentTo(r.sentTo); setState('sent'); })
        .catch(() => setState('failed'));
      return;
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [state, left]);

  return (
    <>
      <ShopHeader onBack={onBack} title="አስቸኳይ እርዳታ" />
      <div className="page narrow fade-in" style={{ paddingTop: 6 }}>
        <Title text="አሁን ለእርስዎ ደህና የሆነውን ይምረጡ" />

        <div className="danger-box">
          <div className="row small" style={{ fontWeight: 800, opacity: 0.9 }}><Icon name="phone" size={15} /> {t('መናገር ከቻሉ')}</div>
          <h2>{t('ይደውሉ — ጥሪዎቹ ነፃ ናቸው')}</h2>
          <div className="grid2">
            <a className="btn btn-white" href="tel:991">{t('ፖሊስ 991')}</a>
            <a className="btn btn-glass" href="tel:7711">{t('ነፃ መስመር 7711')}</a>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 18 }}>
          <div className="row small" style={{ fontWeight: 800, color: 'var(--danger)' }}><Icon name="bolt" size={15} /> {t('መናገር ካልቻሉ')}</div>
          <b style={{ fontSize: 18 }}>{t('ጸጥ ያለ ማንቂያ')}</b>
          <span className="muted small">{t('ቦታዎን የያዘ መልእክት ለታመኑ ሰዎችዎና ለሰለጠነ ባለሙያ ይልካል። በመልእክቶችዎ ውስጥ ምንም አይታይም።')}</span>
          {state === 'idle' && (
            <button className="btn btn-danger btn-block" style={{ minHeight: 58, fontSize: 17 }} onClick={() => { setLeft(5); setState('countdown'); }}>
              {t('ማንቂያ ላክ')}
            </button>
          )}
          {state === 'countdown' && (
            <>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 48, fontWeight: 800, color: 'var(--danger)', lineHeight: 1 }}>{left}</div>
                <div className="muted small">{t('ሰከንድ ውስጥ ይላካል')}</div>
              </div>
              <button className="btn btn-outline btn-block" onClick={() => setState('idle')}>{t('ሰርዝ')}</button>
            </>
          )}
          {state === 'sending' && <div className="note warn">{t('በመላክ ላይ…')}</div>}
          {state === 'failed' && (
            <div className="note warn" style={{ flexDirection: 'column' }}>
              <span>{t('ማንቂያው አልተላከም (ኢንተርኔት የለም)። እባክዎ 991 ወይም 7711 ይደውሉ።')}</span>
              <button className="btn btn-danger" style={{ minHeight: 40 }} onClick={() => { setLeft(5); setState('countdown'); }}>{t('እንደገና ሞክር')}</button>
            </div>
          )}
          {state === 'sent' && (
            <div className="note ok"><Icon name="check" size={18} /> {t('ማንቂያው ለ{n} የታመኑ ሰዎችና ለባለሙያ ተልኳል። የቻሉትን ያህል ደህንነትዎን ይጠብቁ።', { n: sentTo })}</div>
          )}
          <div className="row small muted"><Icon name="user" size={14} /> {t('የታመኑ ሰዎች (ለሙከራ)፦ እህቴ · ጓደኛዬ ቤተልሔም')}</div>
        </div>

        <div className="card-soft" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <b>{t('ሌሎች ነፃ መስመሮች')}</b>
          <div className="chips wrap">
            <CallButton phone="8844" label="ኤምኤስአይ 8844" />
            <CallButton phone="9043" label="ኤሊዳ 9043" />
            <CallButton phone="8797" label="ሕገወጥ ዝውውር 8797" />
          </div>
        </div>

        <div className="note warn"><Icon name="alert" size={18} /> {t('ጥሪዎች በስልክዎ የጥሪ ታሪክ ውስጥ ይታያሉ። ስልክዎን የሚፈትሽ ሰው ካለ ያጥፏቸው።')}</div>
      </div>
    </>
  );
}
