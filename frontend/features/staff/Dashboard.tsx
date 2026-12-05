'use client';

// F17 Caseworker dashboard + F18 statistics (Person 4)
import { useEffect, useState } from 'react';
import { staffListCases, staffReply, staffSetStatus } from '@/lib/api';
import { STATS_BY_HARM } from '@/lib/mock';
import type { CaseStatus, StaffCase } from '@/lib/types';
import { LanguageSwitch, useT } from '@/lib/i18n';

const WANTS = { record: 'መዝገብ', talk: 'መነጋገር', formal: 'መደበኛ' } as const;
const STATUS_AM: Record<CaseStatus, string> = { received: 'ደርሷል', reviewed: 'ታይቷል', referred: 'ተላልፏል', closed: 'ተዘግቷል' };
const RISK_AM = { high: 'ከፍተኛ', medium: 'መካከለኛ', low: 'ዝቅተኛ' } as const;

export function Dashboard() {
  const [signedIn, setSignedIn] = useState(false);
  const [tab, setTab] = useState<'cases' | 'stats'>('cases');
  const [cases, setCases] = useState<StaffCase[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const t = useT();

  useEffect(() => {
    if (signedIn) staffListCases().then((c) => { setCases(c); setSel(c[0]?.code ?? null); });
  }, [signedIn]);

  const current = cases.find((c) => c.code === sel);
  const refresh = async () => setCases(await staffListCases());

  if (!signedIn) {
    return (
      <main style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#f6f2ec', padding: 20 }}>
        <form className="panel" style={{ padding: 28, width: 360, display: 'flex', flexDirection: 'column', gap: 12 }}
          onSubmit={(e) => { e.preventDefault(); setSignedIn(true); }}>
          <LanguageSwitch />
          <h1 style={{ margin: 0, fontSize: 22 }}>{t('የባለሙያ መግቢያ')}</h1>
          <p className="muted" style={{ margin: 0 }}>{t('ለተፈቀደላቸው የአጋር ድርጅት ባለሙያዎች ብቻ።')}</p>
          <label className="label">{t('ኢሜይል')}<input className="input" type="email" defaultValue="caseworker@ewla.demo" /></label>
          <label className="label">{t('የይለፍ ቃል')}<input className="input" type="password" defaultValue="demo1234" /></label>
          <button className="btn btn-primary" style={{ background: '#1f4d3f' }}>{t('ግባ')}</button>
          <span className="muted small">{t('ለሙከራ፦ ማንኛውም ግብዓት ይሰራል።')}</span>
        </form>
      </main>
    );
  }

  const high = cases.filter((c) => c.risk === 'high').length;
  const alerts = cases.filter((c) => c.urgentAlert);

  return (
    <div className="staff">
      <nav className="staff-nav">
        <LanguageSwitch />
        <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 18 }}>{t('ትሰማ · ባለሙያ')}</div>
        <button className={tab === 'cases' ? 'on' : ''} onClick={() => setTab('cases')}>{t('ጉዳዮች')}</button>
        <button className={tab === 'stats' ? 'on' : ''} onClick={() => setTab('stats')}>{t('ስታቲስቲክስ')}</button>
        <div style={{ marginTop: 'auto', fontSize: 12, opacity: 0.75 }}>{t('የገባው፦ ባለሙያ (ሙከራ)')}</div>
      </nav>

      <main className="staff-main">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24 }}>{tab === 'cases' ? t('ጉዳዮች') : t('ስታቲስቲክስ')}</h1>
            <p className="muted" style={{ margin: 0 }}>{tab === 'cases' ? t('በአደጋ ደረጃ የተደረደሩ። ስሞችና ስልክ ቁጥሮች በራስ-ሰር ይወገዳሉ።') : t('ስም-አልባ ድምሮች ብቻ። ምንም የግል መረጃ የለም።')}</p>
          </div>
          <span className="badge" style={{ border: '1.5px dashed #c8643b', color: '#9a4a2a' }}>{t('የሙከራ መረጃ — ልብ ወለድ')}</span>
        </div>

        {alerts.length > 0 && tab === 'cases' && (
          <div className="danger-box" style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 14 }}>
            <b style={{ flex: 1 }}>{t('ጸጥ ያለ ማንቂያ፦ {codes} — አሁኑኑ መልሰው ይደውሉ', { codes: alerts.map((a) => a.code).join(', ') })}</b>
            <button className="btn" style={{ background: '#fff', color: 'var(--danger)' }} onClick={() => setSel(alerts[0].code)}>{t('ክፈት')}</button>
          </div>
        )}

        <div className="kpis">
          <Kpi label="ጠቅላላ ሪፖርቶች" value="120" />
          <Kpi label="ክፍት ከፍተኛ አደጋ" value={String(high)} color="var(--danger)" />
          <Kpi label="የተላለፉ" value="61" color="#1f4d3f" />
          <Kpi label="አማካይ የመጀመሪያ ምላሽ" value={t('{n} ሰዓት', { n: 5.2 })} />
        </div>

        {tab === 'cases' ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
            <div className="panel table-wrap" style={{ flex: '3 1 520px', minWidth: 0 }}>
              <table>
                <thead><tr>{['ኮድ', 'አደጋ', 'ጉዳት', 'ክልል', 'ፍላጎት', 'ሁኔታ', 'ቀን'].map((h) => <th key={h}>{t(h)}</th>)}</tr></thead>
                <tbody>
                  {cases.map((c) => (
                    <tr key={c.code} className={`trow ${sel === c.code ? 'on' : ''}`} onClick={() => setSel(c.code)}>
                      <td style={{ fontWeight: 700 }}>{c.code}{c.urgentAlert ? ' ⚠' : ''}</td>
                      <td><span className={`badge risk-${c.risk}`}>{t(RISK_AM[c.risk])}</span></td>
                      <td>{t(c.harm)}</td><td>{t(c.region)}</td><td>{t(WANTS[c.wants])}</td><td>{t(STATUS_AM[c.status])}</td><td>{c.received}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {current && (
              <div className="panel" style={{ flex: '2 1 320px', minWidth: 0, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <b style={{ fontSize: 17 }}>{current.code}</b>
                  <span className={`badge risk-${current.risk}`}>{t(RISK_AM[current.risk])}</span>
                </div>
                <div className="note ok" style={{ color: 'var(--ink)' }}><span><b>{t('የሰው ሰራሽ አስተውሎት ማጠቃለያ፦')}</b> {current.summary}</span></div>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>
                  “{current.redacted.split('█████').map((part, i, arr) => (
                    <span key={i}>{part}{i < arr.length - 1 && <span className="redact">█████</span>}</span>
                  ))}”
                </p>
                <span className="muted small">{t('ስሞችና ስልክ ቁጥሮች በራስ-ሰር ተወግደዋል')}</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <label className="label">{t('ሁኔታ')}
                    <select className="select" value={current.status}
                      onChange={async (e) => { await staffSetStatus(current.code, e.target.value as CaseStatus); refresh(); }}>
                      {(['received', 'reviewed', 'referred', 'closed'] as CaseStatus[]).map((s) => <option key={s} value={s}>{t(STATUS_AM[s])}</option>)}
                    </select>
                  </label>
                  <label className="label">{t('አስተላልፍ ለ')}
                    <select className="select" defaultValue="የሴቶች የሕግ ድጋፍ">
                      {['የሴቶች የሕግ ድጋፍ', 'የአንድ ማዕከል አገልግሎት', 'ኤምኤስአይ ኢትዮጵያ', 'ፖሊስ', 'መጠለያ'].map((s) => <option key={s} value={s}>{t(s)}</option>)}
                    </select>
                  </label>
                </div>
                <div className="chat" style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {current.messages.map((m, i) => (
                    <div key={i} className={`bubble ${m.from === 'counselor' ? 'me' : 'them'}`} style={m.from === 'counselor' ? { background: '#1f4d3f' } : undefined}>
                      {m.text}<time>{m.time}</time>
                    </div>
                  ))}
                </div>
                <label className="label">{t('ደህንነቱ የተጠበቀ መልስ')}
                  <textarea className="textarea" style={{ minHeight: 70 }} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={t('ለተጎጂዋ ይጻፉ…')} />
                </label>
                <button className="btn btn-primary" style={{ background: '#1f4d3f' }} disabled={!reply.trim()}
                  onClick={async () => { await staffReply(current.code, reply.trim()); setReply(''); refresh(); }}>
                  {t('ለተጎጂዋ ላክ')}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="panel" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <b>{t('ሪፖርቶች በጉዳት አይነት · ያለፉት 8 ሳምንታት')}</b>
            {STATS_BY_HARM.map((b) => (
              <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                <span style={{ width: 140 }}>{t(b.label)}</span>
                <span className="hbar"><i style={{ width: `${(b.n / STATS_BY_HARM[0].n) * 100}%` }} /></span>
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
