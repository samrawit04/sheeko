'use client';

// F5 Urgent call buttons + F6 Silent alert (Person 4)
import { useEffect, useState } from 'react';
import { sendSilentAlert } from '@/lib/api';
import { DEMO_LOCATION, DEMO_TRUSTED_CONTACTS } from '@/lib/mock';
import { Icon } from '@/components/Icon';
import { CallButton, ShopHeader, Title } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { TrustedContactsManager, useTrustedContacts, type TrustedContact } from './TrustedContacts';

type AlertState = 'idle' | 'countdown' | 'sending' | 'sent' | 'failed';

export function Urgent({ onBack, code }: { onBack: () => void; code?: string }) {
  const [state, setState] = useState<AlertState>('idle');
  const [left, setLeft] = useState(5);
  const [sentTo, setSentTo] = useState(0);
  const { contacts, loaded, add, remove } = useTrustedContacts();
  const t = useT();

  // Use real contacts if available, fallback to demo contacts
  const contactsToUse = loaded && contacts.length > 0 ? contacts : DEMO_TRUSTED_CONTACTS;

  useEffect(() => {
    if (state !== 'countdown') return;
    if (left === 0) {
      setState('sending');
      sendSilentAlert({
        source: 'silent_alert',
        contacts: contactsToUse.map((c) => c.phone),
        location: { lat: DEMO_LOCATION.lat, lng: DEMO_LOCATION.lng },
        code,
      })
        .then((r) => { setSentTo(r.sentTo); setState('sent'); })
        .catch(() => setState('failed'));
      return;
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [state, left, contactsToUse]);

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
          
          {/* Add Trusted Contacts Section */}
          {!loaded ? (
            <div style={{ padding: '12px', textAlign: 'center', color: '#999', fontSize: '13px' }}>
              {t('በመጫን ላይ...')}
            </div>
          ) : (
            <TrustedContactsManager 
              contacts={contacts} 
              onAdd={add}
              onRemove={remove}
            />
          )}
          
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="note ok"><Icon name="check" size={18} /> {t('ማንቂያው ለ{n} የታመኑ ሰዎችና ለባለሙያ ተልኳል። የቻሉትን ያህል ደህንነትዎን ይጠብቁ።', { n: sentTo })}</div>
              
              <div style={{ padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '8px', fontSize: '14px' }}>
                <div className="row small" style={{ fontWeight: 600, marginBottom: '8px', color: '#333' }}><Icon name="send" size={14} /> {t('SMS መልእክት ተልኳል')}</div>
                <div style={{ padding: '10px', backgroundColor: '#fff', borderRadius: '6px', borderLeft: '3px solid #4CAF50', fontSize: '13px', lineHeight: '1.5', color: '#333' }}>
                  Your friend may need help. Location: https://maps.google.com/?q={DEMO_LOCATION.lat.toFixed(5)},{DEMO_LOCATION.lng.toFixed(5)}
                </div>
              </div>
            </div>
          )}
          {contacts.length > 0 && (
            <div className="row small muted" style={{ marginTop: '8px', fontSize: '12px' }}>
              <Icon name="check" size={12} /> {t('የታመኑ ሰዎች የተቀመጡ ናቸው')}: {contacts.map((c) => c.name).join(' · ')}
            </div>
          )}
          {contacts.length === 0 && (
            <div className="row small muted"><Icon name="user" size={14} /> {t('የታመኑ ሰዎች (ለሙከራ)፦ እህቴ · ጓደኛዬ ቤተልሔም')}</div>
          )}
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
