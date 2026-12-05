'use client';

// F8 Her chats (opened by her safety PIN) + F10 Counselor chat
// Messages live only in memory here; the server is the only place they are stored.
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { getCase, sendMessage } from '@/lib/api';
import { ROLE_LABEL } from '@/lib/mock';
import type { CaseStatus, CaseView } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { ShopHeader, Title } from '@/components/ui';
import { useT } from '@/lib/i18n';

const STATUS: CaseStatus[] = ['received', 'reviewed', 'referred', 'closed'];
const STATUS_LABEL: Record<CaseStatus, string> = { received: 'ደርሷል', reviewed: 'ታይቷል', referred: 'ተላልፏል', closed: 'ተዘግቷል' };

/** Her chats, opened by her safety PIN: no code to remember or type. */
export function MyChats({ codes, onHome, onOpen, onTalk }: {
  codes: string[]; onHome: () => void; onOpen: (c: CaseView) => void; onTalk: () => void;
}) {
  const [chats, setChats] = useState<CaseView[] | null>(null);
  const [failed, setFailed] = useState(false);
  const t = useT();

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const found = await Promise.all(codes.map((code) => getCase(code)));
      setChats(found.filter((c): c is CaseView => !!c)); // a chat the service has closed and removed just disappears
    } catch {
      setFailed(true);
    }
  }, [codes]);
  useEffect(() => { void load(); }, [load]);

  const last = (c: CaseView) => [...c.messages].reverse().find((m) => m.from !== 'system');

  return (
    <>
      <ShopHeader onBack={onHome} title="የእኔ ውይይቶች" />
      <div className="page narrow fade-in" style={{ paddingTop: 6 }}>
        <Title text="የእኔ ውይይቶች" />
        {failed && (
          <div className="note warn" role="alert" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
            <span>{t('አሁን መገናኘት አልተቻለም። ኢንተርኔትዎን ይፈትሹና እንደገና ይሞክሩ።')}</span>
            <button className="btn btn-soft" style={{ minHeight: 38 }} onClick={() => void load()}>{t('እንደገና ሞክር')}</button>
          </div>
        )}
        {!failed && chats === null && codes.length > 0 && <div className="muted small" style={{ textAlign: 'center' }}>{t('በመክፈት ላይ…')}</div>}
        {chats?.map((c) => {
          const m = last(c);
          return (
            <button key={c.code} className="card row" style={{ textAlign: 'left' }} onClick={() => onOpen(c)}>
              <span className="avatar" style={{ background: 'linear-gradient(135deg,#4ade80,#15803d)', color: '#fff' }}>
                {c.counselor ? t(c.counselor.name).replace('ዶ/ር ', '').replace('Dr ', '')[0] : <Icon name="chat" color="#fff" />}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <b>{c.counselor ? t(c.counselor.name) : t('የእኔ ሪፖርት')}</b>
                <span className="muted small" style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {m ? `${m.from === 'me' ? t('እርስዎ') + ': ' : ''}${m.from === 'me' ? m.text : t(m.text)}` : t(STATUS_LABEL[c.status])}
                </span>
              </span>
              <span className="small muted">{m?.time}</span>
              <Icon name="chevron" size={18} />
            </button>
          );
        })}
        {(codes.length === 0 || (chats && chats.length === 0)) && (
          <div className="card" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', padding: 24 }}>
            <span className="avatar" style={{ background: 'var(--surface)' }}><Icon name="chat" /></span>
            <b>{t('እስካሁን ውይይት የለዎትም')}</b>
            <span className="muted small">{t('ከአማካሪ ወይም ከጠበቃ ጋር ውይይት ሲጀምሩ እዚህ ይታያል።')}</span>
            <button className="btn btn-dark" onClick={onTalk}>{t('ከሰው ጋር ይነጋገሩ')}</button>
          </div>
        )}
      </div>
    </>
  );
}

export function CaseChat({ initial, onBack }: { initial: CaseView; onBack: () => void }) {
  const [c, setC] = useState<CaseView>(initial);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);
  const [offline, setOffline] = useState(false);
  const t = useT();
  const end = useRef<HTMLDivElement>(null);

  // Check for counsellor replies every few seconds (same endpoint; a websocket could replace this later).
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const fresh = await getCase(c.code);
        if (fresh) setC({ ...fresh, messages: [...fresh.messages] });
        setOffline(false);
      } catch {
        setOffline(true); // keep showing what she has; try again on the next tick
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [c.code]);

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [c.messages.length, sendError]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setText('');
    setSending(true);
    setSendError(false);
    try {
      const msgs = await sendMessage(c.code, body);
      setC((prev) => ({ ...prev, messages: msgs }));
    } catch {
      setText(body); // give her message back so nothing she wrote is lost
      setSendError(true);
    } finally {
      setSending(false);
    }
  }

  const who = c.counselor;
  const name = who ? t(who.name) : t('የእኔ ሪፖርት');
  const initialLetter = name.replace('ዶ/ር ', '').replace('Dr ', '')[0];
  const started = c.messages.some((m) => m.from !== 'system');

  return (
    <>
      <ShopHeader onBack={onBack} title="መልእክቶች" />
      <div className="chatpage fade-in">
        <div className="chat-top">
          <span className="chat-avatar">
            {initialLetter}
            {who && <i className={who.online ? 'on' : ''} aria-hidden />}
          </span>
          <span className="chat-who">
            <b>{name}</b>
            <span>{who ? `${t(ROLE_LABEL[who.role])}${who.online ? ' · ' + t('መስመር ላይ') : ''}` : ''}</span>
          </span>
          <span className={`chat-status s-${c.status}`}>{t(STATUS_LABEL[c.status])}</span>
        </div>

        <div className="chat-stream" aria-live="polite">
          <div className="chat-secure"><Icon name="lock" size={12} /> {t('የተመሰጠረ ውይይት')}</div>

          {!started ? (
            <div className="chat-empty">
              <span className="chat-avatar big">{initialLetter}</span>
              <b>{who ? t('ለ{name} ሰላም ይበሉ', { name }) : name}</b>
              <span>{t('የሚሰማዎትን በራስዎ ቃላት ይጻፉ። እዚህ ይመልስልዎታል።')}</span>
            </div>
          ) : (
            c.messages.map((m, i) =>
              m.from === 'system' ? (
                <div key={i} className="chat-sys">{t(m.text)}</div>
              ) : (
                <div key={i} className={`msg ${m.from === 'me' ? 'me' : 'them'}`}>
                  <p>{m.from === 'me' ? m.text : t(m.text)}</p>
                  <time>{m.time}</time>
                </div>
              ),
            )
          )}

          {sendError && <div className="chat-alert" role="alert">{t('አልተላከም። እንደገና ይሞክሩ።')}</div>}
          {offline && !sendError && <div className="chat-sys">{t('ግንኙነት ተቋርጧል፤ እንደገና በመሞከር ላይ…')}</div>}
          <div ref={end} />
        </div>
      </div>

      <form className="chat-composer" onSubmit={send}>
        <label className="sr-only" htmlFor="msg">{t('መልእክት')}</label>
        <input id="msg" autoComplete="off" placeholder={t('መልእክት ይጻፉ…')} value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" aria-label={t('ላክ')} disabled={sending || !text.trim()}><Icon name="send" size={18} color="#fff" /></button>
      </form>
    </>
  );
}
