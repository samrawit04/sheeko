import { useState } from 'react';
import { aiMatch, startChat, getCounselors } from '@/lib/api';
import { COUNSELORS, ROLE_LABEL } from '@/lib/mock';
import type { CaseView, Counselor, MatchResult } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { CallButton, ShopHeader, Spinner, Title, scrollTop } from '@/components/ui';

const NEEDS = [
  { id: 'rights', label: 'መብቴን ማወቅ (ሕግ)' },
  { id: 'feelings', label: 'ስሜቴ' },
  { id: 'health', label: 'ጤናዬ / ሰውነቴ' },
  { id: 'online', label: 'ፎቶ / ኦንላይን' },
  { id: 'shelter', label: 'መጠለያ / ገንዘብ' },
];

export function TalkMatch({ onBack, onChat, onUrgent, onHaveCode }: {
  onBack: () => void; onChat: (c: CaseView) => void; onUrgent: () => void; onHaveCode: () => void;
}) {
  const [story, setStory] = useState('');
  const [needs, setNeeds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [share, setShare] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [counselors, setCounselors] = useState<Counselor[]>(COUNSELORS);

  async function find() {
    setBusy(true);
    try {
      // Fetch real counselors from backend
      const backendCounselors = await getCounselors();
      setCounselors(backendCounselors.length > 0 ? backendCounselors : COUNSELORS);
    } catch (e) {
      console.error('Failed to fetch counselors:', e);
      setCounselors(COUNSELORS);
    }
    setMatch(await aiMatch(story, needs.map((n) => NEEDS.find((x) => x.id === n)!.label)));
    setBusy(false);
    scrollTop();
  }

  async function start(c: Counselor) {
    setBusy(true);
    const view = await startChat(c.id, share, match?.summaryForCounselor ?? '');
    setBusy(false);
    onChat(view);
  }

  if (busy) return (<><ShopHeader /><Spinner label="ትክክለኛውን ሰው በመፈለግ ላይ…" /></>);

  if (match) {
    const c = match.counselor;
    return (
      <>
        <ShopHeader onBack={() => setMatch(null)} title="ለእርስዎ የሚመከር" />
        <div className="page narrow fade-in" style={{ paddingTop: 6 }}>
          {match.urgency === 'high' && (
            <div className="danger-box">
              <h2>አሁን አደጋ ላይ ሊሆኑ ይችላሉ።</h2>
              <div className="grid2">
                <a className="btn btn-white" href="tel:991">ፖሊስ 991</a>
                <button className="btn btn-glass" onClick={onUrgent}>ጸጥ ያለ ማንቂያ</button>
              </div>
            </div>
          )}
          <div className="card" style={{ border: '2px solid var(--ink)', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className="badge" style={{ alignSelf: 'flex-start', background: 'var(--rose-soft)', color: 'var(--rose)' }}>
              <Icon name="sparkle" size={12} /> በሰው ሰራሽ አስተውሎት የተመረጠ
            </span>
            <CounselorInline c={c} big />
            <div className="muted small">{c.specialty}</div>
            <div className="note rose" style={{ fontSize: 14 }}>{match.reasonAm}</div>
          </div>
          <label className="card row" style={{ alignItems: 'flex-start' }}>
            <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} style={{ width: 22, height: 22, marginTop: 2, accentColor: '#161616' }} />
            <span>
              <b>አጭር ማጠቃለያ ለ{c.name.split(' ')[0]} ይጋራ?</b>
              <span className="muted small" style={{ display: 'block', marginTop: 4 }}>ታሪክዎን እንደገና እንዳይናገሩ። ስምና ስልክ ቁጥር ይወገዳሉ።</span>
              <span className="small" style={{ display: 'block', marginTop: 6, fontStyle: 'italic' }}>«{match.summaryForCounselor}»</span>
            </span>
          </label>
          <button className="btn btn-dark btn-block" onClick={() => start(c)}><Icon name="chat" size={18} /> ውይይት ጀምር</button>
          <button className="btn btn-ghost" onClick={() => setShowAll(!showAll)}>ሌሎች አማካሪዎችን ይመልከቱ</button>
          {showAll && counselors.filter((x) => x.id !== c.id).map((x) => (
            <button key={x.id} className="card" style={{ textAlign: 'left' }} onClick={() => start(x)}><CounselorInline c={x} /></button>
          ))}
          <p className="muted small" style={{ textAlign: 'center' }}>ሰው ሰራሽ አስተውሎት ይጠቁማል፤ እርስዎ ይመርጣሉ። መልስ የሚሰጠው ሁልጊዜ የሰለጠነ ሰው ነው።</p>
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
              onClick={() => setNeeds(needs.includes(n.id) ? needs.filter((x) => x !== n.id) : [...needs, n.id])}>{n.label}</button>
          ))}
        </div>
        <label className="sr-only" htmlFor="talk-story">ሁኔታዎ</label>
        <textarea id="talk-story" className="textarea" autoComplete="off" value={story} onChange={(e) => setStory(e.target.value)}
          placeholder="ከፈለጉ ይጻፉ… ለምሳሌ፦ «ባለቤቴ ያስፈራራኛል፣ መብቴን ማወቅ እፈልጋለሁ»" />
        <button className="btn btn-dark btn-block" onClick={find}><Icon name="sparkle" size={18} /> ትክክለኛውን ሰው ፈልግ</button>
        <button className="btn btn-ghost" onClick={() => { setStory(''); setNeeds([]); find(); }}>ዝለል — ማንኛውንም አማካሪ አሳየኝ</button>
        <button className="card row" style={{ textAlign: 'left' }} onClick={onHaveCode}>
          <span className="avatar" style={{ background: 'var(--surface)' }}><Icon name="chat" /></span>
          <span style={{ flex: 1 }}><b>ውይይቴን ቀጥል</b><span className="muted small" style={{ display: 'block' }}>አዲስ መልሶችን በኮድዎ ይመልከቱ</span></span>
          <Icon name="chevron" size={18} />
        </button>
        <div className="card-soft row">
          <span style={{ flex: 1 }} className="muted small">መደወል ይመርጣሉ? የጾታዊ ጥቃት መስመሩ ነፃ ነው።</span>
          <CallButton phone="7711" label="7711" variant="dark" />
        </div>
        <p className="muted small" style={{ textAlign: 'center' }}>የጻፉት ሰው ለመጠቆም ብቻ ይጠቅማል፣ ከዚያም ይጠፋል። ሰው ሰራሽ አስተውሎቱ ታሪክዎን አያስቀምጥም።</p>
      </div>
    </>
  );
}

function CounselorInline({ c, big }: { c: Counselor; big?: boolean }) {
  return (
    <div className="row" style={{ gap: 12 }}>
      <span className="avatar" style={{ background: 'linear-gradient(135deg,#ffe4ea,#fde3b0)', width: big ? 56 : 46, height: big ? 56 : 46, fontSize: big ? 22 : 18 }}>
        {c.name.replace('ዶ/ር ', '')[0]}
      </span>
      <div style={{ flex: 1 }}>
        <b style={{ fontSize: big ? 18 : 15 }}>{c.name}</b>
        <div className="muted small">{ROLE_LABEL[c.role]} · {c.org}</div>
        <div className="muted small">{c.languages.join('፣ ')}</div>
      </div>
      <span className="row small" style={{ gap: 5 }}><span className={`dot ${c.online ? 'on' : ''}`} />{c.online ? 'መስመር ላይ' : 'በኋላ'}</span>
    </div>
  );
}
