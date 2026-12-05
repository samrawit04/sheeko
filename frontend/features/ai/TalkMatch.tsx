'use client';

// F9 AI counselor match (Person 3). AI suggests, she decides.
import { useCallback, useEffect, useState } from 'react';
import { aiMatch, getCounselors, startChat } from '@/lib/api';
import { ROLE_LABEL } from '@/lib/mock';
import type { CaseView, Counselor, MatchResult } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { CallButton, ShopHeader, Spinner, Title, scrollTop } from '@/components/ui';
import { useT } from '@/lib/i18n';

const NEEDS = [
  { id: 'rights', label: 'መብቴን ማወቅ (ሕግ)' },
  { id: 'feelings', label: 'ስሜቴ' },
  { id: 'health', label: 'ጤናዬ / ሰውነቴ' },
  { id: 'online', label: 'ፎቶ / ኦንላይን' },
  { id: 'shelter', label: 'መጠለያ / ገንዘብ' },
];

export function TalkMatch({ onBack, onChat, onUrgent, onMyChats }: {
  onBack: () => void; onChat: (c: CaseView) => void; onUrgent: () => void; onMyChats?: () => void;
}) {
  const [story, setStory] = useState('');
  const [needs, setNeeds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [share, setShare] = useState(true);
  const [showAll, setShowAll] = useState(false);
  // Counsellors come from the server, so starting a chat uses real ids.
  const [people, setPeople] = useState<Counselor[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [startError, setStartError] = useState(false);
  const t = useT();

  const loadPeople = useCallback(async () => {
    setLoadError(false);
    try { setPeople(await getCounselors()); } catch { setLoadError(true); }
  }, []);
  useEffect(() => { void loadPeople(); }, [loadPeople]);

  /** The AI picks from the demo list; use the server's counsellor with the same name (or the same role). */
  const resolve = (c: Counselor) => people?.find((p) => p.name === c.name) ?? people?.find((p) => p.role === c.role) ?? null;

  async function find() {
    setBusy(true);
    setMatch(await aiMatch(story, needs.map((n) => NEEDS.find((x) => x.id === n)!.label)));
    setBusy(false);
    scrollTop();
  }

  async function start(c: Counselor) {
    setBusy(true);
    setStartError(false);
    try {
      const view = await startChat(c.id, share, match?.summaryForCounselor ?? '');
      onChat(view);
    } catch {
      setStartError(true);
    } finally {
      setBusy(false);
    }
  }

  const unavailable = loadError && (
    <div className="note warn" role="alert" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
      <span>{t('አማካሪዎችን መጫን አልተቻለም። ኢንተርኔትዎን ይፈትሹና እንደገና ይሞክሩ፣ ወይም 7711 ይደውሉ።')}</span>
      <button className="btn btn-soft" style={{ minHeight: 38 }} onClick={() => void loadPeople()}>{t('እንደገና ሞክር')}</button>
    </div>
  );

  if (busy) return (<><ShopHeader /><Spinner label="ትክክለኛውን ሰው በመፈለግ ላይ…" /></>);

  if (match) {
    const c = resolve(match.counselor) ?? match.counselor;
    const ready = !!people && !!resolve(match.counselor);
    return (
      <>
        <ShopHeader onBack={() => setMatch(null)} title="ለእርስዎ የሚመከር" />
        <div className="page narrow fade-in" style={{ paddingTop: 6 }}>
          {match.urgency === 'high' && (
            <div className="danger-box">
              <h2>{t('አሁን አደጋ ላይ ሊሆኑ ይችላሉ።')}</h2>
              <div className="grid2">
                <a className="btn btn-white" href="tel:991">{t('ፖሊስ 991')}</a>
                <button className="btn btn-glass" onClick={onUrgent}>{t('ጸጥ ያለ ማንቂያ')}</button>
              </div>
            </div>
          )}
          <div className="card" style={{ border: '2px solid var(--ink)', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className="badge" style={{ alignSelf: 'flex-start', background: 'var(--rose-soft)', color: 'var(--rose)' }}>
              <Icon name="sparkle" size={12} /> {t('በሰው ሰራሽ አስተውሎት የተመረጠ')}
            </span>
            <CounselorInline c={c} big />
            <div className="muted small">{t(c.specialty)}</div>
            <div className="note rose" style={{ fontSize: 14 }}>{t(match.reasonAm)}</div>
          </div>
          <label className="card row" style={{ alignItems: 'flex-start' }}>
            <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} style={{ width: 22, height: 22, marginTop: 2, accentColor: '#161616' }} />
            <span>
              <b>{t('አጭር ማጠቃለያ ለ{name} ይጋራ?', { name: t(c.name).split(' ')[0] })}</b>
              <span className="muted small" style={{ display: 'block', marginTop: 4 }}>{t('ታሪክዎን እንደገና እንዳይናገሩ። ስምና ስልክ ቁጥር ይወገዳሉ።')}</span>
              <span className="small" style={{ display: 'block', marginTop: 6, fontStyle: 'italic' }}>«{match.summaryForCounselor}»</span>
            </span>
          </label>
          {unavailable}
          {startError && (
            <div className="note warn" role="alert">{t('ውይይቱን መጀመር አልተቻለም። ኢንተርኔትዎን ይፈትሹና እንደገና ይሞክሩ።')}</div>
          )}
          <button className="btn btn-dark btn-block" disabled={!ready} onClick={() => start(c)}><Icon name="chat" size={18} /> {t('ውይይት ጀምር')}</button>
          <button className="btn btn-ghost" disabled={!people} onClick={() => setShowAll(!showAll)}>{t('ሌሎች አማካሪዎችን ይመልከቱ')}</button>
          {showAll && (people ?? []).filter((x) => x.id !== c.id).map((x) => (
            <button key={x.id} className="card" style={{ textAlign: 'left' }} onClick={() => start(x)}><CounselorInline c={x} /></button>
          ))}
          <p className="muted small" style={{ textAlign: 'center' }}>{t('ሰው ሰራሽ አስተውሎት ይጠቁማል፤ እርስዎ ይመርጣሉ። መልስ የሚሰጠው ሁልጊዜ የሰለጠነ ሰው ነው።')}</p>
        </div>
      </>
    );
  }

  return (
    <>
      <ShopHeader onBack={onBack} title="ከሰው ጋር ይነጋገሩ" />
      <div className="page narrow fade-in" style={{ paddingTop: 6 }}>
        <Title text="ማንን ማነጋገር ይፈልጋሉ?" sub="ትንሽ ይንገሩን፤ ትክክለኛውን አማካሪ ወይም ጠበቃ እንጠቁምዎታለን።" />
        <div className="chips wrap">
          {NEEDS.map((n) => (
            <button key={n.id} className={`chip ${needs.includes(n.id) ? 'on' : ''}`}
              onClick={() => setNeeds(needs.includes(n.id) ? needs.filter((x) => x !== n.id) : [...needs, n.id])}>{t(n.label)}</button>
          ))}
        </div>
        <label className="sr-only" htmlFor="talk-story">{t('ሁኔታዎ')}</label>
        <textarea id="talk-story" className="textarea" autoComplete="off" value={story} onChange={(e) => setStory(e.target.value)}
          placeholder={t('ከፈለጉ ይጻፉ… ለምሳሌ፦ «ባለቤቴ ያስፈራራኛል፣ መብቴን ማወቅ እፈልጋለሁ»')} />
        <button className="btn btn-dark btn-block" onClick={find}><Icon name="sparkle" size={18} /> {t('ትክክለኛውን ሰው ፈልግ')}</button>
        <button className="btn btn-ghost" onClick={() => { setStory(''); setNeeds([]); find(); }}>{t('ዝለል — ማንኛውንም አማካሪ አሳየኝ')}</button>
        {onMyChats && (
          <button className="card row" style={{ textAlign: 'left' }} onClick={onMyChats}>
            <span className="avatar" style={{ background: 'var(--surface)' }}><Icon name="chat" /></span>
            <span style={{ flex: 1 }}><b>{t('ውይይቴን ቀጥል')}</b><span className="muted small" style={{ display: 'block' }}>{t('ቀደም ብለው የጀመሯቸውን ውይይቶች ይመልከቱ')}</span></span>
            <Icon name="chevron" size={18} />
          </button>
        )}
        <div className="card-soft row">
          <span style={{ flex: 1 }} className="muted small">{t('መደወል ይመርጣሉ? የጾታዊ ጥቃት መስመሩ ነፃ ነው።')}</span>
          <CallButton phone="7711" label="7711" variant="dark" />
        </div>
        <p className="muted small" style={{ textAlign: 'center' }}>{t('የጻፉት ሰው ለመጠቆም ብቻ ይጠቅማል፣ ከዚያም ይጠፋል። ሰው ሰራሽ አስተውሎቱ ታሪክዎን አያስቀምጥም።')}</p>
      </div>
    </>
  );
}

function CounselorInline({ c, big }: { c: Counselor; big?: boolean }) {
  const t = useT();
  return (
    <div className="row" style={{ gap: 12 }}>
      <span className="avatar" style={{ background: 'linear-gradient(135deg,#dcfce7,#fef9c3)', width: big ? 56 : 46, height: big ? 56 : 46, fontSize: big ? 22 : 18 }}>
        {t(c.name).replace('ዶ/ር ', '').replace('Dr ', '')[0]}
      </span>
      <div style={{ flex: 1 }}>
        <b style={{ fontSize: big ? 18 : 15 }}>{t(c.name)}</b>
        <div className="muted small">{t(ROLE_LABEL[c.role])} · {t(c.org)}</div>
        <div className="muted small">{c.languages.map((l) => t(l)).join(', ')}</div>
      </div>
      <span className="row small" style={{ gap: 5 }}><span className={`dot ${c.online ? 'on' : ''}`} />{c.online ? t('መስመር ላይ') : t('በኋላ')}</span>
    </div>
  );
}
