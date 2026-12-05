'use client';

// F13 AI assistant (Person 3). Same bubble in both modes keeps the disguise:
// shop mode = shopping helper, safe mode = Amharic support guide.
// Voice: record → Gemini transcribes → she confirms or edits the text → sent like a typed message.
import { useEffect, useRef, useState } from 'react';
import { aiAssistant, transcribeVoice, type AssistantAction, type ChatTurn } from '@/lib/api';
import { MAX_SECONDS, startRecording, toWavBase64, type Recording } from '@/lib/voice';
import { Icon } from '@/components/Icon';
import type { Screen } from '@/components/App';
import { useT } from '@/lib/i18n';

interface Msg { from: 'me' | 'ai'; text: string; actions?: AssistantAction[]; voice?: boolean }
type VoiceState =
  | { s: 'idle' }
  | { s: 'recording'; secs: number }
  | { s: 'transcribing' }
  | { s: 'confirm'; text: string }
  | { s: 'error'; msg: string };

const ACTION_LABEL: Record<AssistantAction, string> = {
  urgent: 'አስቸኳይ እርዳታ',
  report: 'ሪፖርት ያድርጉ',
  talk: 'ከሰው ጋር ይነጋገሩ',
  inperson: 'በአቅራቢያ እርዳታ',
};

const SUGGEST = {
  shop: ['ለሠርግ ምን ልልበስ?', 'ለስጦታ የሚሆን', 'ጉትቻ አሳዩኝ'],
  safe: ['ምን ማድረግ እንዳለብኝ አላውቅም', 'ሪፖርት ማድረግ እፈልጋለሁ', 'የት መሄድ እችላለሁ?'],
};

export function Assistant({ mode, go, raised }: { mode: 'shop' | 'safe'; go?: (s: Screen) => void; raised?: boolean }) {
  const greeting = mode === 'shop'
    ? 'ሰላም! እኔ ቆንጆ ረዳት ነኝ 💕 ልዩ ነገር እየፈለጉ ነው? መጻፍ ወይም በድምፅ መናገር ይችላሉ።'
    : 'ሰላም። እኔ ቆንጆ ረዳት ነኝ። ትክክለኛውን እርዳታ እንዲያገኙ ልረዳዎ እዚህ ነኝ። መጻፍ ወይም በድምፅ መናገር ይችላሉ። ምን እየሆነ ነው?';
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ from: 'ai', text: greeting }]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState<VoiceState>({ s: 'idle' });
  const rec = useRef<Recording | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const t = useT();

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs.length, busy, voice.s]);

  // Release the microphone if the window closes or the app exits mid-recording.
  useEffect(() => () => cancelRecording(), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open) cancelRecording(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send(msg = text.trim(), fromVoice = false) {
    if (!msg || busy) return;
    setText('');
    const next: Msg[] = [...msgs, { from: 'me', text: msg, voice: fromVoice }];
    setMsgs(next);
    setBusy(true);
    // Conversation lives only in this component's memory; exit or lock wipes it.
    const history: ChatTurn[] = next.map((m) => ({ role: m.from === 'me' ? 'user' : 'assistant', text: m.text }));
    const r = await aiAssistant(mode, history);
    setBusy(false);
    setMsgs((m) => [...m, { from: 'ai', text: r.text, actions: r.actions }]);
  }

  // ---------- voice ----------
  function clearTick() { if (tick.current) clearInterval(tick.current); tick.current = null; }

  function cancelRecording() {
    clearTick();
    rec.current?.cancel();
    rec.current = null;
    setVoice({ s: 'idle' });
  }

  async function beginRecording() {
    try {
      rec.current = await startRecording();
    } catch {
      setVoice({ s: 'error', msg: 'ማይክሮፎን መጠቀም አልተፈቀደም። እባክዎ ይጻፉ።' });
      return;
    }
    let secs = 0;
    setVoice({ s: 'recording', secs });
    tick.current = setInterval(() => {
      secs += 1;
      if (secs >= MAX_SECONDS) void finishRecording();
      else setVoice({ s: 'recording', secs });
    }, 1000);
  }

  async function finishRecording() {
    clearTick();
    const r = rec.current;
    rec.current = null;
    if (!r) return;
    setVoice({ s: 'transcribing' });
    try {
      const wav = await toWavBase64(await r.stop());
      const { transcript, ok } = await transcribeVoice(wav);
      if (ok && transcript) setVoice({ s: 'confirm', text: transcript });
      else throw new Error('empty');
    } catch {
      setVoice({
        s: 'error',
        msg: mode === 'safe' ? 'በግልጽ አልተሰማም። እባክዎ እንደገና ይሞክሩ፣ ይጻፉ፣ ወይም 7711 ይደውሉ።' : 'በግልጽ አልተሰማም። እባክዎ እንደገና ይሞክሩ ወይም ይጻፉ።',
      });
    }
  }

  const mmss = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

  return (
    <>
      <button className="fab" style={raised === false ? { bottom: 16 } : undefined} aria-label={t('ረዳቱን ክፈት')} onClick={() => setOpen(true)}>
        <Icon name="sparkle" color="#fff" size={24} />
      </button>
      {open && (
        <>
          <div className="sheet-bg" onClick={() => setOpen(false)} />
          <div className="sheet" role="dialog" aria-label={t('ረዳት')}>
            <div className="grab" />
            <div className="row">
              <span className="pin-logo" style={{ width: 40, height: 40, borderRadius: 13 }}><Icon name="sparkle" size={20} color="#fff" /></span>
              <div style={{ flex: 1 }}>
                <b>{t('ቆንጆ ረዳት')}</b>
                <div className="muted small">{mode === 'shop' ? t('የግዢ ረዳት') : t('የድጋፍ መመሪያ · አማካሪ አይደለም')}</div>
              </div>
              <button className="icon-btn" aria-label={t('ዝጋ')} onClick={() => setOpen(false)}><Icon name="x" /></button>
            </div>

            <div className="sheet-body" aria-live="polite">
              {msgs.map((m, i) => (
                <div key={i} className={`bubble ${m.from === 'me' ? 'me' : 'them'}`}>
                  {m.voice && <Icon name="mic" size={13} color="currentColor" />} {m.from === 'me' ? m.text : t(m.text)}
                  {m.actions && go && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                      {m.actions.map((a) => (
                        <button key={a} className="chip" style={a === 'urgent' ? { background: 'var(--danger)', color: '#fff' } : { background: '#fff' }}
                          onClick={() => { setOpen(false); go(a); }}>{t(ACTION_LABEL[a])} →</button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {busy && <div className="bubble them muted">{t('በመጻፍ ላይ…')}</div>}
              {msgs.length === 1 && voice.s === 'idle' && (
                <div className="chips wrap" style={{ marginTop: 4 }}>
                  {SUGGEST[mode].map((s) => <button key={s} className="chip" onClick={() => send(t(s))}>{t(s)}</button>)}
                </div>
              )}

              {voice.s === 'transcribing' && (
                <div className="bubble me" style={{ opacity: 0.7 }}><Icon name="mic" size={13} /> {t('ድምፅዎን በመረዳት ላይ…')}</div>
              )}

              {voice.s === 'confirm' && (
                <div className="confirm">
                  <b style={{ fontSize: 14 }}>{t('ይህን ማለትዎ ነው?')}</b>
                  <label className="sr-only" htmlFor="voice-text">{t('የተሰማው ጽሑፍ')}</label>
                  <textarea id="voice-text" value={voice.text} onChange={(e) => setVoice({ s: 'confirm', text: e.target.value })} />
                  <span className="muted small">{t('ስህተት ካለ እዚሁ ማስተካከል ይችላሉ።')}</span>
                  <div className="row" style={{ gap: 8 }}>
                    <button className="btn btn-dark" style={{ flex: 1, minHeight: 44 }} disabled={!voice.text.trim()}
                      onClick={() => { const said = voice.text.trim(); setVoice({ s: 'idle' }); void send(said, true); }}>
                      <Icon name="send" size={16} color="#fff" /> {t('ላክ')}
                    </button>
                    <button className="btn btn-soft" style={{ minHeight: 44 }} onClick={() => void beginRecording()}>
                      <Icon name="mic" size={16} /> {t('እንደገና')}
                    </button>
                    <button className="btn btn-ghost" style={{ minHeight: 44 }} onClick={() => setVoice({ s: 'idle' })}>{t('ሰርዝ')}</button>
                  </div>
                </div>
              )}

              {voice.s === 'error' && (
                <div className="note warn" style={{ flexDirection: 'column', gap: 8 }}>
                  <span>{t(voice.msg)}</span>
                  <div className="row" style={{ gap: 8 }}>
                    <button className="btn btn-soft" style={{ minHeight: 38, fontSize: 13 }} onClick={() => void beginRecording()}><Icon name="mic" size={14} /> {t('እንደገና ሞክር')}</button>
                    {mode === 'safe' && <a className="btn btn-dark" style={{ minHeight: 38, fontSize: 13 }} href="tel:7711">{t('7711 ይደውሉ')}</a>}
                    <button className="btn btn-ghost" style={{ minHeight: 38, fontSize: 13 }} onClick={() => setVoice({ s: 'idle' })}>{t('ዝጋ')}</button>
                  </div>
                </div>
              )}
              <div ref={end} />
            </div>

            {voice.s === 'recording' ? (
              <div className="row" style={{ gap: 8 }}>
                <button className="round" style={{ background: 'var(--surface)' }} aria-label={t('ቅጂውን ሰርዝ')} onClick={cancelRecording}>
                  <Icon name="x" size={18} />
                </button>
                <div className="rec" role="status">
                  <span className="rec-dot" />
                  {t('በመቅዳት ላይ')} {mmss(voice.secs)}
                  <span className="muted small" style={{ marginLeft: 'auto', fontWeight: 500 }}>{t('ከፍተኛ {n} ሰ', { n: MAX_SECONDS })}</span>
                </div>
                <button className="round" style={{ background: 'var(--ink)' }} aria-label={t('ቅጂውን ጨርስ')} onClick={() => void finishRecording()}>
                  <Icon name="check" size={20} color="#fff" width={2.6} />
                </button>
              </div>
            ) : (
              <div className="row" style={{ gap: 8 }}>
                <button className="round" style={{ background: 'var(--surface)' }} aria-label={t('በድምፅ ይናገሩ')}
                  disabled={busy || voice.s === 'transcribing'} onClick={() => void beginRecording()}>
                  <Icon name="mic" size={20} />
                </button>
                <label className="sr-only" htmlFor="ai-msg">{t('መልእክት')}</label>
                <input id="ai-msg" className="input" style={{ borderRadius: 999 }} autoComplete="off" value={text} onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && send()} placeholder={mode === 'shop' ? t('ስለ ምርቶች ይጠይቁ…') : t('እዚህ ይጻፉ…')} />
                <button className="round" style={{ background: 'var(--ink)' }} aria-label={t('ላክ')} onClick={() => send()}><Icon name="send" size={18} color="#fff" /></button>
              </div>
            )}
            <p className="muted small" style={{ margin: 0, textAlign: 'center' }}>
              {voice.s === 'recording' ? t('ድምፅዎ አይቀመጥም — ወደ ጽሑፍ ከተቀየረ በኋላ ይጠፋል።') : mode === 'safe' ? t('አደጋ ላይ ከሆኑ 991 ይደውሉ።') : ''}
            </p>
          </div>
        </>
      )}
    </>
  );
}
