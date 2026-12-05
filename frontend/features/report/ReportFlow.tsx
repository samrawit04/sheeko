'use client';

// F7 Anonymous report + F8 case code (Person 2)
import { useState } from 'react';
import { submitReport } from '@/lib/api';
import { REGIONS } from '@/lib/mock';
import type { HarmType, ReportInput, ReportResult, Wish } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { CallButton, ShopHeader, Spinner, Title, scrollTop } from '@/components/ui';
import { useT } from '@/lib/i18n';

const HARMS: { id: HarmType; label: string; sub: string }[] = [
  { id: 'physical', label: 'አካላዊ', sub: 'መምታት፣ መግፋት' },
  { id: 'sexual', label: 'ጾታዊ', sub: 'ያለፈቃድ የሚደረግ' },
  { id: 'emotional', label: 'ስሜታዊ / ዛቻ', sub: 'ስድብ፣ ማስፈራራት' },
  { id: 'economic', label: 'ኢኮኖሚያዊ', sub: 'ገንዘብ መከልከል' },
  { id: 'online', label: 'ኦንላይን', sub: 'ፎቶ፣ ማስፈራሪያ' },
  { id: 'harmful_practice', label: 'ጎጂ ልማዶች', sub: 'ያለዕድሜ ጋብቻ፣ ግርዛት' },
  { id: 'trafficking', label: 'ሕገወጥ ዝውውር', sub: 'የግዳጅ ሥራ' },
  { id: 'other', label: 'ሌላ', sub: 'ሌላ ጉዳት' },
];
const WHEN: [string, string][] = [['today', 'ዛሬ'], ['week', 'በዚህ ሳምንት'], ['month', 'በዚህ ወር'], ['long', 'ከዚያ በፊት'], ['ongoing', 'አሁንም እየቀጠለ ነው']];
const SETTINGS = ['ቤት', 'ሥራ ቦታ', 'ትምህርት ቤት', 'ሕዝብ የሚበዛበት ቦታ', 'ኦንላይን'];
const WISHES: { id: Wish; label: string; sub: string }[] = [
  { id: 'record', label: 'ለአሁን መዝገብ ብቻ ይቀመጥ', sub: 'ማንም አያገኝዎትም፤ በኋላ መወሰን ይችላሉ' },
  { id: 'talk', label: 'ከአንድ ሰው ጋር መነጋገር እፈልጋለሁ', sub: 'አማካሪ ወይም ጠበቃ በዚህ መተግበሪያ ይመልሳል' },
  { id: 'formal', label: 'መደበኛ ሪፖርት ማቅረብ እፈልጋለሁ', sub: 'ወደ ፖሊስ ወይም የሕግ ድጋፍ እንዲተላለፍ' },
];
const STEPS = 7;

const empty: ReportInput = { reporter: null, harms: [], when: null, region: null, setting: null, story: '', evidenceCount: 0, wish: null };

export function ReportFlow({ onHome, onTalk }: { onHome: () => void; onTalk: () => void }) {
  const [step, setStep] = useState(0);
  const [r, setR] = useState<ReportInput>(empty);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ReportResult | null>(null);
  const [recording, setRecording] = useState(false);
  const t = useT();
  const set = (p: Partial<ReportInput>) => setR({ ...r, ...p });
  const goStep = (n: number) => { setStep(n); scrollTop(); };

  async function submit() {
    setBusy(true);
    setResult(await submitReport(r));
    setBusy(false);
    scrollTop();
  }

  if (busy) return (<><ShopHeader /><Spinner label="በደህንነት በመላክ ላይ…" /></>);
  if (result) return <ReportDone result={result} onHome={onHome} onTalk={onTalk} />;

  const next = () => goStep(Math.min(step + 1, STEPS - 1));
  const back = () => (step === 0 ? onHome() : goStep(step - 1));

  return (
    <>
      <ShopHeader onBack={back} title="ሪፖርት" />
      <div className="report-wrap">
      <section className="report-card fade-in" key={step}>
        <div className="report-top">
          <button className="report-back" onClick={onHome}>
            <Icon name="x" size={16} width={2.4} /> {t('ሰርዝ')}
          </button>
          <span className="report-step">{t('ደረጃ {n} ከ{total}', { n: step + 1, total: STEPS })}</span>
        </div>
        <div className="report-progress" aria-hidden><i style={{ width: `${((step + 1) / STEPS) * 100}%` }} /></div>
        <div className="report-body">

        {step === 0 && (
          <>
            <Title text="ሪፖርት የሚያደርገው ማን ነው?" />
            <Choice on={r.reporter === 'self'} label="ይህ በእኔ ላይ ደርሷል" onClick={() => set({ reporter: 'self' })} />
            <Choice on={r.reporter === 'other'} label="ለሌላ ሰው ነው ሪፖርት የማደርገው" sub="ለጓደኛ፣ ለቤተሰብ፣ ለተማሪ…" onClick={() => set({ reporter: 'other' })} />
          </>
        )}

        {step === 1 && (
          <>
            <Title text="ምን አይነት ጉዳት ደረሰ?" sub="የሚመለከተውን ሁሉ ይምረጡ።" />
            <div className="grid2">
              {HARMS.map((h) => (
                <Choice key={h.id} on={r.harms.includes(h.id)} label={h.label} sub={h.sub}
                  onClick={() => set({ harms: r.harms.includes(h.id) ? r.harms.filter((x) => x !== h.id) : [...r.harms, h.id] })} />
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <Title text="መቼ ተከሰተ?" />
            {WHEN.map(([id, label]) => <Choice key={id} on={r.when === id} label={label} onClick={() => set({ when: id })} />)}
          </>
        )}

        {step === 3 && (
          <>
            <Title text="የት ተከሰተ?" />
            <label className="label">{t('ክልል')}
              <select className="select" value={r.region ?? ''} onChange={(e) => set({ region: e.target.value || null })}>
                <option value="">{t('ይምረጡ (በፍላጎት)')}</option>
                {REGIONS.map((x) => <option key={x} value={x}>{t(x)}</option>)}
              </select>
            </label>
            <div className="label">{t('ቦታ')}</div>
            <div className="chips wrap">
              {SETTINGS.map((s) => <button key={s} className={`chip ${r.setting === s ? 'on' : ''}`} onClick={() => set({ setting: s })}>{t(s)}</button>)}
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <Title text="ምን ተከሰተ?" sub="ለማጋራት ደህንነት የሚሰማዎትን ብቻ ይጻፉ።" />
            <label className="sr-only" htmlFor="story">{t('ምን ተከሰተ')}</label>
            <textarea id="story" className="textarea" autoComplete="off" value={r.story} onChange={(e) => set({ story: e.target.value })} placeholder={t('እዚህ ይጻፉ…')} />
            <button className="btn btn-soft" onClick={() => {
              setRecording(true);
              setTimeout(() => { setRecording(false); set({ story: (r.story + ' ባለቤቴ ትናንት ማታ ዳግመኛ ዛተብኝ።').trim() }); }, 2500);
            }}>
              <Icon name="mic" size={18} color={recording ? 'var(--danger)' : 'currentColor'} /> {recording ? t('በመቅዳት ላይ…') : t('በድምፅ ይናገሩ')}
            </button>
            <label className="label">{t('ማስረጃ (በፍላጎት) — ፎቶ ወይም ስክሪንሾት')}
              <input className="input" type="file" accept="image/*" multiple onChange={(e) => set({ evidenceCount: e.target.files?.length ?? 0 })} />
            </label>
            {r.evidenceCount > 0 && (
              <div className="note ok"><Icon name="check" size={18} /> {t('{n} ፋይል — ከመላኩ በፊት ቦታና የስልክ መረጃ ይወገዳል።', { n: r.evidenceCount })}</div>
            )}
          </>
        )}

        {step === 5 && (
          <>
            <Title text="ቀጥሎ ምን እንዲሆን ይፈልጋሉ?" />
            {WISHES.map((w) => <Choice key={w.id} on={r.wish === w.id} label={w.label} sub={w.sub} onClick={() => set({ wish: w.id })} />)}
          </>
        )}

        {step === 6 && (
          <>
            <Title text="ይፈትሹና ይላኩ" />
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14 }}>
              <Row k="ሪፖርት አድራጊ" v={r.reporter === 'other' ? t('ሌላ ሰው') : r.reporter === 'self' ? t('እኔ') : '—'} onEdit={() => goStep(0)} />
              <Row k="ጉዳት" v={r.harms.map((h) => t(HARMS.find((x) => x.id === h)?.label ?? '')).join(', ') || '—'} onEdit={() => goStep(1)} />
              <Row k="መቼ" v={t(WHEN.find((w) => w[0] === r.when)?.[1] ?? '—')} onEdit={() => goStep(2)} />
              <Row k="የት" v={[r.region, r.setting].filter((x): x is string => !!x).map((x) => t(x)).join(' · ') || '—'} onEdit={() => goStep(3)} />
              <Row k="ታሪክ" v={r.story ? r.story.slice(0, 50) + (r.story.length > 50 ? '…' : '') : '—'} onEdit={() => goStep(4)} />
              <Row k="ቀጣይ" v={t(WISHES.find((w) => w.id === r.wish)?.label ?? '—')} onEdit={() => goStep(5)} />
            </div>
            <div className="note"><Icon name="lock" size={18} /> {t('ከመላኩ በፊት በስልክዎ ላይ ይመሰጠራል። ስምዎ በፍጹም አይጠየቅም።')}</div>
            <button className="btn report-btn-next btn-block" onClick={submit}><Icon name="send" size={16} color="#fff" /> {t('በደህንነት ይላኩ')}</button>
          </>
        )}

        </div>

        {step < 6 && (
          <div className="report-foot">
            {step > 0 && <button className="btn report-btn-back" onClick={back}><Icon name="back" size={16} /> {t('ተመለስ')}</button>}
            <button className="link report-skip" onClick={next}>{t('ይህን ጥያቄ ዝለል')}</button>
            <button className="btn report-btn-next" onClick={next}>{t('ቀጥል')}</button>
          </div>
        )}
        {step === 6 && (
          <div className="report-foot">
            <button className="btn report-btn-back" onClick={back}><Icon name="back" size={16} /> {t('ተመለስ')}</button>
          </div>
        )}
      </section>
      <p className="report-hint"><Icon name="lock" size={14} /> {t('ሁሉም ጥያቄዎች በፍላጎት ናቸው')}</p>
      </div>
    </>
  );
}

function ReportDone({ result, onHome, onTalk }: { result: ReportResult; onHome: () => void; onTalk: () => void }) {
  const [copied, setCopied] = useState(false);
  const t = useT();
  return (
    <>
      <ShopHeader title="ሪፖርት ደርሷል" />
      <div className="page narrow fade-in" style={{ paddingTop: 6 }}>
        {result.risk === 'high' && (
          <div className="danger-box">
            <div className="row small" style={{ fontWeight: 800 }}><Icon name="alert" size={16} /> {t('ከፍተኛ አደጋ')}</div>
            <h2>{t('አሁን አደጋ ላይ ሊሆኑ ይችላሉ።')}</h2>
            <div className="grid2">
              <a className="btn btn-white" href="tel:991">{t('ፖሊስ 991')}</a>
              <a className="btn btn-glass" href="tel:7711">{t('ነፃ መስመር 7711')}</a>
            </div>
          </div>
        )}
        <div className="card" style={{ textAlign: 'center', border: '2px dashed var(--ink)', padding: 20 }}>
          <div className="muted small" style={{ fontWeight: 700 }}>{t('የጉዳይ ኮድዎ')}</div>
          <div className="code" style={{ margin: '6px 0' }}>{result.code}</div>
          <button className="btn btn-soft" style={{ minHeight: 40 }} onClick={() => { void navigator.clipboard?.writeText(result.code); setCopied(true); }}>
            {copied ? `✓ ${t('ተቀድቷል')}` : t('ኮዱን ቅዳ')}
          </button>
          <p className="muted small" style={{ marginBottom: 0 }}>{t('ይህን ኮድ ያስታውሱ። ስልክዎን የሚፈትሽ ሰው ካለ ስክሪንሾት አያንሱ።')}</p>
        </div>
        <b style={{ fontSize: 17 }}>{t('ሊረዱዎት የሚችሉ')}</b>
        {result.referrals.map((ref) => (
          <div key={ref.name} className="card row">
            <div style={{ flex: 1 }}><b>{t(ref.name)}</b><div className="muted small">{t(ref.what)}</div></div>
            <CallButton phone={ref.phone} label={ref.phone} />
          </div>
        ))}
        <p className="muted small row"><Icon name="sparkle" size={14} /> {t('በሰው ሰራሽ አስተውሎት የተጠቆመ። ውሳኔው የእርስዎ ነው።')}</p>
        <button className="btn btn-dark btn-block" onClick={onTalk}>{t('አሁን ከሰው ጋር ይነጋገሩ')}</button>
        <button className="btn btn-ghost" onClick={onHome}>{t('ጨርሻለሁ')}</button>
      </div>
    </>
  );
}

function Choice({ on, label, sub, onClick }: { on: boolean; label: string; sub?: string; onClick: () => void }) {
  const t = useT();
  return (
    <button className={`choice ${on ? 'on' : ''}`} onClick={onClick} aria-pressed={on}>
      <span className="choice-text">
        <span>{t(label)}</span>
        {sub && <small>{t(sub)}</small>}
      </span>
      <span className="choice-mark" aria-hidden>{on && <Icon name="check" size={14} color="#fff" width={3} />}</span>
    </button>
  );
}

function Row({ k, v, onEdit }: { k: string; v: string; onEdit: () => void }) {
  const t = useT();
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
      <span className="muted small" style={{ width: 84, flexShrink: 0 }}>{t(k)}</span>
      <span style={{ flex: 1 }}>{v}</span>
      <button className="link" onClick={onEdit}>{t('አስተካክል')}</button>
    </div>
  );
}
