'use client';

// F8 Check case by code + F10 Counselor chat (Person 2)
// Messages live only in memory here; the server is the only place they are stored.
import { useEffect, useRef, useState } from 'react';
import { getCase, sendMessage } from '@/lib/api';
import { ROLE_LABEL } from '@/lib/mock';
import type { CaseStatus, CaseView } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { ShopHeader, Title } from '@/components/ui';
import { useT } from '@/lib/i18n';

const STATUS: CaseStatus[] = ['received', 'reviewed', 'referred', 'closed'];
const STATUS_LABEL: Record<CaseStatus, string> = { received: 'ደርሷል', reviewed: 'ታይቷል', referred: 'ተላልፏል', closed: 'ተዘግቷል' };

export function CodeEntry({ onHome, onOpen }: { onHome: () => void; onOpen: (c: CaseView) => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const t = useT();

  async function load() {
    setBusy(true);
    setNotFound(false);
    const c = await getCase(code);
    setBusy(false);
    if (c) onOpen(c);
    else setNotFound(true);
  }

  return (
    <>
      <ShopHeader onBack={onHome} title="ኮድ አለኝ" />
      <div className="page narrow fade-in" style={{ paddingTop: 6 }}>
        <Title text="ኮድዎን ያስገቡ" sub="ሪፖርትዎን ለማየት ወይም ውይይትዎን ለመቀጠል።" />
        <label className="sr-only" htmlFor="code">{t('የጉዳይ ኮድ')}</label>
        <input id="code" className="input code" style={{ fontSize: 20, textAlign: 'center' }} autoComplete="off" autoCapitalize="characters" spellCheck={false}
          placeholder="ROSE-47-SUN" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && code.trim() && load()} />
        {notFound && <div className="note warn">{t('ይህ ኮድ አልተገኘም። አጻጻፉን ይፈትሹ፣ ወይም አዲስ ውይይት ይጀምሩ።')}</div>}
        <button className="btn btn-dark btn-block" disabled={!code.trim() || busy} onClick={load}>{busy ? t('በመክፈት ላይ…') : t('ክፈት')}</button>
        <p className="muted small" style={{ textAlign: 'center' }}>{t('ለሙከራ፦')} ROSE-47-SUN</p>
      </div>
    </>
  );
}

export function CaseChat({ initial, onBack }: { initial: CaseView; onBack: () => void }) {
  const [c, setC] = useState<CaseView>(initial);
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const t = useT();
  const end = useRef<HTMLDivElement>(null);

  // Poll for new counselor messages (real version: same endpoint, or a websocket).
  useEffect(() => {
    const timer = setInterval(async () => {
      const fresh = await getCase(c.code);
      if (fresh) setC({ ...fresh, messages: [...fresh.messages] });
    }, 3000);
    return () => clearInterval(timer);
  }, [c.code]);

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [c.messages.length]);

  async function send(voice = false) {
    const body = voice ? 'የድምፅ መልእክት · 0:12' : text.trim();
    if (!body) return;
    setText('');
    const msgs = await sendMessage(c.code, body, voice);
    setC({ ...c, messages: msgs });
  }

  const idx = STATUS.indexOf(c.status);

  return (
    <>
      <ShopHeader onBack={onBack} title={c.counselor ? c.counselor.name : 'የእኔ ጉዳይ'} />
      <div className="page narrow fade-in" style={{ paddingTop: 4, paddingBottom: 100 }}>
        {c.counselor && (
          <div className="card-soft row">
            <span className="avatar" style={{ background: 'linear-gradient(135deg,#e11d48,#6b2d5c)', color: '#fff' }}>{c.counselor.name.replace('ዶ/ር ', '')[0]}</span>
            <div style={{ flex: 1 }}>
              <b>{t(c.counselor.name)}</b>
              <div className="muted small">{t(ROLE_LABEL[c.counselor.role])} · {t(c.counselor.org)}</div>
            </div>
            <span className="row small" style={{ gap: 5 }}><span className={`dot ${c.counselor.online ? 'on' : ''}`} />{c.counselor.online ? t('መስመር ላይ') : t('በኋላ')}</span>
          </div>
        )}
        <div className="card">
          <div className="between" style={{ marginBottom: 12 }}>
            <span className="muted small" style={{ fontWeight: 700 }}>{t('ሁኔታ')}</span>
            <span className="badge" style={{ background: 'var(--surface)' }}>{c.code}</span>
          </div>
          <div className="timeline">
            {STATUS.map((s, i) => <div key={s} className={i <= idx ? 'on' : ''}><i />{t(STATUS_LABEL[s])}</div>)}
          </div>
        </div>
        <div className="row muted small" style={{ justifyContent: 'center' }}><Icon name="lock" size={13} /> {t('መልእክቶች ተመስጥረዋል፤ በዚህ ስልክ ላይ አይቀመጡም')}</div>
        <div className="chat" aria-live="polite">
          {c.messages.map((m, i) => (
            <div key={i} className={`bubble ${m.from === 'me' ? 'me' : m.from === 'system' ? 'sys' : 'them'}`}>
              {m.voice && <Icon name="mic" size={14} />} {m.from === 'me' && !m.voice ? m.text : t(m.text)}
              {m.from !== 'system' && <time>{m.time}</time>}
            </div>
          ))}
          <div ref={end} />
        </div>
      </div>
      <div className="composer">
        <button className="round" style={{ background: recording ? 'var(--danger-soft)' : 'var(--surface)' }} aria-label={t('የድምፅ መልእክት ቅዳ')} onClick={() => {
          setRecording(true);
          setTimeout(() => { setRecording(false); send(true); }, 2000);
        }}>
          <Icon name="mic" size={20} color={recording ? 'var(--danger)' : 'currentColor'} />
        </button>
        <label className="sr-only" htmlFor="msg">{t('መልእክት')}</label>
        <input id="msg" className="input" autoComplete="off" placeholder={recording ? t('በመቅዳት ላይ…') : t('መልእክት ይጻፉ…')} value={text}
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
        <button className="round" style={{ background: 'var(--ink)' }} aria-label={t('ላክ')} onClick={() => send()}><Icon name="send" size={18} color="#fff" /></button>
      </div>
    </>
  );
}
