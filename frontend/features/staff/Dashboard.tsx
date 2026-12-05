'use client';

// F17 Caseworker dashboard + F18 statistics (Person 4) — real backend: login, cases, replies, alerts.
// The login token lives in memory only: reloading the page signs the caseworker out.
import { useCallback, useEffect, useState } from 'react';
import {
  ApiError, staffAckAlert, staffAlerts, staffGetCase, staffListCases, staffLogin, staffReply, staffUpdate,
} from '@/lib/api';
import type { CaseStatus, Caseworker, HarmType, StaffAlert, StaffCase, StaffCaseDetail } from '@/lib/types';
import { LanguageSwitch, useT } from '@/lib/i18n';

const WANTS = { record: 'መዝገብ', talk: 'መነጋገር', formal: 'መደበኛ' } as const;
const STATUS_AM: Record<CaseStatus, string> = { received: 'ደርሷል', reviewed: 'ታይቷል', referred: 'ተላልፏል', closed: 'ተዘግቷል' };
const RISK_AM = { high: 'ከፍተኛ', medium: 'መካከለኛ', low: 'ዝቅተኛ', unknown: 'ያልታወቀ' } as const;
const HARM_AM: Record<HarmType, string> = {
  physical: 'አካላዊ', sexual: 'ጾታዊ', emotional: 'ስሜታዊ / ዛቻ', economic: 'ኢኮኖሚያዊ',
  online: 'ኦንላይን', harmful_practice: 'ጎጂ ልማዶች', trafficking: 'ሕገወጥ ዝውውር', other: 'ሌላ',
};
const REFER_TO = ['የሴቶች የሕግ ድጋፍ', 'የአንድ ማዕከል አገልግሎት', 'ኤምኤስአይ ኢትዮጵያ', 'ፖሊስ', 'መጠለያ'];
const SOURCE_AM = { silent_alert: 'ጸጥ ያለ ማንቂያ', emergency_pin: 'የአደጋ ፒን' } as const;
const POLL_MS = 5000;

export function Dashboard() {
  const [auth, setAuth] = useState<{ token: string; me: Caseworker } | null>(null);
  if (!auth) return <Login onIn={setAuth} />;
  return <Board token={auth.token} me={auth.me} onOut={() => setAuth(null)} />;
}

function Login({ onIn }: { onIn: (a: { token: string; me: Caseworker }) => void }) {
  const t = useT();
  const [username, setUsername] = useState('ewla');
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await staffLogin(username, password);
      onIn({ token: r.accessToken, me: r.caseworker });
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? 'የተጠቃሚ ስም ወይም የይለፍ ቃል ትክክል አይደለም።'
        : err instanceof ApiError && err.status === 429 ? 'ብዙ ሙከራዎች። ከአንድ ደቂቃ በኋላ እንደገና ይሞክሩ።'
        : 'ከአገልጋዩ ጋር መገናኘት አልተቻለም።');
    }
    setBusy(false);
  }

  return (
    <main style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#f6f2ec', padding: 20 }}>
      <form className="panel" style={{ padding: 28, width: 360, display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={submit}>
        <LanguageSwitch />
        <h1 style={{ margin: 0, fontSize: 22 }}>{t('የባለሙያ መግቢያ')}</h1>
        <p className="muted" style={{ margin: 0 }}>{t('ለተፈቀደላቸው የአጋር ድርጅት ባለሙያዎች ብቻ።')}</p>
        <label className="label">{t('የተጠቃሚ ስም')}<input className="input" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" /></label>
        <label className="label">{t('የይለፍ ቃል')}<input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
        {error && <div className="note warn">{t(error)}</div>}
        <button className="btn btn-primary" style={{ background: '#1f4d3f' }} disabled={busy}>{busy ? t('በመግባት ላይ…') : t('ግባ')}</button>
        <span className="muted small">{t('ለሙከራ፦')} ewla / hotline · demo1234</span>
      </form>
    </main>
  );
}

function Board({ token, me, onOut }: { token: string; me: Caseworker; onOut: () => void }) {
  const t = useT();
  const [tab, setTab] = useState<'cases' | 'stats'>('cases');
  const [cases, setCases] = useState<StaffCase[]>([]);
  const [alerts, setAlerts] = useState<StaffAlert[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [detail, setDetail] = useState<StaffCaseDetail | null>(null);
  const [reply, setReply] = useState('');
  const [referTo, setReferTo] = useState(REFER_TO[0]);
  const [offline, setOffline] = useState(false);

  const handle = useCallback((e: unknown) => {
    if (e instanceof ApiError && e.status === 401) onOut(); // token expired: sign in again
    else setOffline(true);
  }, [onOut]);

  const refresh = useCallback(async () => {
    try {
      const [c, a] = await Promise.all([staffListCases(token), staffAlerts(token)]);
      setCases(c);
      setAlerts(a);
      setSel((cur) => cur ?? c[0]?.id ?? null);
      setOffline(false);
    } catch (e) { handle(e); }
  }, [token, handle]);

  const loadDetail = useCallback(async (id: string) => {
    try { setDetail(await staffGetCase(token, id)); } catch (e) { handle(e); }
  }, [token, handle]);

  // Poll so new reports, messages and alerts show up without reloading.
  useEffect(() => {
    void refresh();
    const timer = setInterval(refresh, POLL_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    if (!sel) return;
    void loadDetail(sel);
    const timer = setInterval(() => loadDetail(sel), POLL_MS);
    return () => clearInterval(timer);
  }, [sel, loadDetail]);

  async function update(change: { status?: CaseStatus; referTo?: string }) {
    if (!detail) return;
    try { setDetail(await staffUpdate(token, detail.id, change)); void refresh(); } catch (e) { handle(e); }
  }

  async function send() {
    if (!detail || !reply.trim()) return;
    try {
      await staffReply(token, detail.id, reply.trim());
      setReply('');
      void loadDetail(detail.id);
      void refresh();
    } catch (e) { handle(e); }
  }

  async function ack(alert: StaffAlert) {
    try { await staffAckAlert(token, alert.id); void refresh(); } catch (e) { handle(e); }
  }

  const harmText = (h: HarmType[]) => (h.length ? h.map((x) => t(HARM_AM[x] ?? 'ሌላ')).join(', ') : '—');
  // Numbers come from the live case list (Person 2's GET /api/stats can replace this later).
  const byHarm = Object.entries(
    cases.flatMap((c) => (c.harms.length ? c.harms : (['other'] as HarmType[])))
      .reduce<Record<string, number>>((acc, h) => { acc[h] = (acc[h] ?? 0) + 1; return acc; }, {}),
  ).map(([h, n]) => ({ label: HARM_AM[h as HarmType] ?? 'ሌላ', n })).sort((a, b) => b.n - a.n);
  const maxHarm = Math.max(1, ...byHarm.map((b) => b.n));
  const openHigh = cases.filter((c) => c.risk === 'high' && c.status !== 'closed').length;
  const referred = cases.filter((c) => c.status === 'referred').length;

  return (
    <div className="staff">
      <nav className="staff-nav">
        <LanguageSwitch />
        <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 18 }}>{t('ትሰማ · ባለሙያ')}</div>
        <button className={tab === 'cases' ? 'on' : ''} onClick={() => setTab('cases')}>{t('ጉዳዮች')}</button>
        <button className={tab === 'stats' ? 'on' : ''} onClick={() => setTab('stats')}>{t('ስታቲስቲክስ')}</button>
        <div style={{ marginTop: 'auto', fontSize: 12, opacity: 0.75 }}>{t('የገባው፦')} {me.username} · {me.organizationName}</div>
        <button style={{ fontSize: 12 }} onClick={onOut}>{t('ውጣ')}</button>
      </nav>

      <main className="staff-main">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24 }}>{tab === 'cases' ? t('ጉዳዮች') : t('ስታቲስቲክስ')}</h1>
            <p className="muted" style={{ margin: 0 }}>{tab === 'cases' ? t('አስቸኳይ ማንቂያዎች መጀመሪያ፣ ከዚያ በአደጋ ደረጃ። ስሞችና ስልክ ቁጥሮች በራስ-ሰር ይወገዳሉ።') : t('ስም-አልባ ድምሮች ብቻ። ምንም የግል መረጃ የለም።')}</p>
          </div>
          <span className="badge" style={{ border: '1.5px dashed #c8643b', color: '#9a4a2a' }}>{t('የሙከራ መረጃ — ልብ ወለድ')}</span>
        </div>

        {offline && <div className="note warn">{t('ከአገልጋዩ ጋር መገናኘት አልተቻለም። በራስ-ሰር እንደገና ይሞከራል…')}</div>}

        {tab === 'cases' && alerts.map((a) => (
          <div key={a.id} className="danger-box" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', borderRadius: 14 }}>
            <b style={{ flex: 1 }}>
              {t(SOURCE_AM[a.source])}፦ {a.caseRef}
              {a.location && <> · <a style={{ color: '#fff' }} target="_blank" rel="noreferrer" href={`https://maps.google.com/?q=${a.location}`}>{t('ቦታ')}</a></>}
              {' '}— {t('አሁኑኑ ምላሽ ይስጡ')}
            </b>
            <button className="btn" style={{ background: '#fff', color: 'var(--danger)' }} onClick={() => setSel(a.caseId)}>{t('ክፈት')}</button>
            <button className="btn" style={{ background: 'transparent', color: '#fff', border: '1.5px solid #fff' }} onClick={() => ack(a)}>{t('ተቀብያለሁ')}</button>
          </div>
        ))}

        <div className="kpis">
          <Kpi label="ጠቅላላ ሪፖርቶች" value={String(cases.length)} />
          <Kpi label="ክፍት ከፍተኛ አደጋ" value={String(openHigh)} color="var(--danger)" />
          <Kpi label="የተላለፉ" value={String(referred)} color="#1f4d3f" />
          <Kpi label="አስቸኳይ ማንቂያዎች" value={String(alerts.length)} color="var(--danger)" />
        </div>

        {tab === 'cases' ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
            <div className="panel table-wrap" style={{ flex: '3 1 520px', minWidth: 0 }}>
              <table>
                <thead><tr>{['መለያ', 'አደጋ', 'ጉዳት', 'ክልል', 'ፍላጎት', 'ሁኔታ', 'ቀን'].map((h) => <th key={h}>{t(h)}</th>)}</tr></thead>
                <tbody>
                  {cases.map((c) => (
                    <tr key={c.id} className={`trow ${sel === c.id ? 'on' : ''}`} onClick={() => setSel(c.id)}>
                      <td style={{ fontWeight: 700 }}>{c.ref}{c.urgentAlert ? ' ⚠' : ''}</td>
                      <td><span className={`badge risk-${c.risk === 'unknown' ? 'low' : c.risk}`}>{t(RISK_AM[c.risk])}</span></td>
                      <td>{harmText(c.harms)}</td>
                      <td>{c.region ? t(c.region) : '—'}</td>
                      <td>{c.wants ? t(WANTS[c.wants]) : '—'}</td>
                      <td>{t(STATUS_AM[c.status])}</td>
                      <td>{c.received}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {detail && (
              <div className="panel" style={{ flex: '2 1 320px', minWidth: 0, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <b style={{ fontSize: 17 }}>{detail.ref}</b>
                  <span className={`badge risk-${detail.risk === 'unknown' ? 'low' : detail.risk}`}>{t(RISK_AM[detail.risk])}</span>
                </div>
                {detail.summaryShared
                  ? <div className="note ok" style={{ color: 'var(--ink)' }}><span><b>{t('የሰው ሰራሽ አስተውሎት ማጠቃለያ፦')}</b> {detail.summary ?? '—'}</span></div>
                  : <div className="note warn">{t('ተጎጂዋ ማጠቃለያውን ለማጋራት አልፈቀደችም።')}</div>}
                {detail.redacted && (
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>
                    “{detail.redacted.split('█████').map((part, i, arr) => (
                      <span key={i}>{part}{i < arr.length - 1 && <span className="redact">█████</span>}</span>
                    ))}”
                  </p>
                )}
                <span className="muted small">{t('ስሞችና ስልክ ቁጥሮች በራስ-ሰር ተወግደዋል')}</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, alignItems: 'end' }}>
                  <label className="label">{t('ሁኔታ')}
                    <select className="select" value={detail.status} onChange={(e) => update({ status: e.target.value as CaseStatus })}>
                      {(['received', 'reviewed', 'referred', 'closed'] as CaseStatus[]).map((s) => <option key={s} value={s}>{t(STATUS_AM[s])}</option>)}
                    </select>
                  </label>
                  <label className="label">{t('አስተላልፍ ለ')}
                    <select className="select" value={referTo} onChange={(e) => setReferTo(e.target.value)}>
                      {REFER_TO.map((s) => <option key={s} value={s}>{t(s)}</option>)}
                    </select>
                  </label>
                </div>
                <button className="btn btn-soft" onClick={() => update({ referTo })}>{t('አስተላልፍ')} → {t(referTo)}</button>
                <div className="chat" style={{ maxHeight: 220, overflowY: 'auto' }}>
                  {detail.messages.length === 0 && <span className="muted small">{t('ገና መልእክት የለም።')}</span>}
                  {detail.messages.map((m, i) => (
                    <div key={i} className={`bubble ${m.from === 'counselor' ? 'me' : 'them'}`} style={m.from === 'counselor' ? { background: '#1f4d3f' } : undefined}>
                      {m.text}<time>{m.time}</time>
                    </div>
                  ))}
                </div>
                <label className="label">{t('ደህንነቱ የተጠበቀ መልስ')}
                  <textarea className="textarea" style={{ minHeight: 70 }} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={t('ለተጎጂዋ ይጻፉ…')} />
                </label>
                <button className="btn btn-primary" style={{ background: '#1f4d3f' }} disabled={!reply.trim()} onClick={send}>{t('ለተጎጂዋ ላክ')}</button>
                {detail.notes.length > 0 && (
                  <div className="muted small" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <b>{t('ታሪክ')}</b>
                    {detail.notes.slice(0, 5).map((n, i) => (
                      <span key={i}>{n.by ?? '—'} · {n.kind === 'status'
                        ? `${t('ሁኔታ')} → ${t(STATUS_AM[n.detail as CaseStatus] ?? n.detail)}`
                        : n.kind === 'referral' ? `${t('ተላልፏል')} → ${t(n.service ?? n.detail)}` : n.detail}</span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="panel" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <b>{t('ሪፖርቶች በጉዳት አይነት')}</b>
            {byHarm.map((b) => (
              <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                <span style={{ width: 160 }}>{t(b.label)}</span>
                <span className="hbar"><i style={{ width: `${(b.n / maxHarm) * 100}%` }} /></span>
                <b style={{ width: 30, textAlign: 'right' }}>{b.n}</b>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function Kpi({ label, value, color }: { label: string; value: string; color?: string }) {
  const t = useT();
  return (
    <div className="panel" style={{ padding: '14px 16px' }}>
      <div className="muted small">{t(label)}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color }}>{value}</div>
    </div>
  );
}
