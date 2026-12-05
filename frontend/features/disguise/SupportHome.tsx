'use client';

// F4 Support home (Person 1). Same shop look and product art, so a glance across
// the room still looks like shopping.
import { Icon } from '@/components/Icon';
import { ProductArt } from '@/components/ProductArt';
import { ShopHeader } from '@/components/ui';
import type { ArtKind, IconName } from '@/lib/types';
import type { Screen } from '@/components/App';
import { useT } from '@/lib/i18n';

const OPTIONS: { to: Screen; icon: IconName; art: ArtKind; title: string; sub: string; bg: string; color: string; fg: string }[] = [
  { to: 'urgent', icon: 'bolt', art: 'perfume', title: 'አስቸኳይ እርዳታ', sub: 'ይደውሉ ወይም ጸጥ ያለ ማንቂያ ይላኩ', bg: 'linear-gradient(160deg,#ffe1e1,#ffc4c4)', color: '#dc2626', fg: '#b91c1c' },
  { to: 'report', icon: 'dress', art: 'dress', title: 'ሪፖርት ያድርጉ', sub: 'ስም ሳያስፈልግ', bg: 'linear-gradient(160deg,#ffe4ea,#ffd0dc)', color: '#be123c', fg: '#9f1239' },
  { to: 'talk', icon: 'chat', art: 'earrings', title: 'ከሰው ጋር ይነጋገሩ', sub: 'ከአማካሪ ወይም ከጠበቃ ጋር', bg: 'linear-gradient(160deg,#fff4dc,#fde3b0)', color: '#c8963e', fg: '#8a5a00' },
  { to: 'inperson', icon: 'pin', art: 'bag', title: 'በአካል ይሂዱ', sub: 'በአቅራቢያዎ ያሉ ቦታዎች', bg: 'linear-gradient(160deg,#e6f6ee,#c9ecd9)', color: '#15803d', fg: '#166534' },
];

export function SupportHome({ go }: { go: (s: Screen) => void }) {
  const t = useT();
  return (
    <>
      <ShopHeader />
      <div className="page fade-in" style={{ paddingTop: 6 }}>
        <div>
          <h1 className="h1">{t('እንኳን ደህና መጡ')} 🌸</h1>
          <p className="muted" style={{ margin: '4px 0 0' }}>{t('እዚህ ደህንነትዎ የተጠበቀ ነው። የሚፈልጉትን ይምረጡ — በማንኛውም ጊዜ ማቆም ይችላሉ።')}</p>
        </div>
        <div className="tiles">
          {OPTIONS.map((o) => (
            <button key={o.to} className="tile" style={{ background: o.bg }} onClick={() => go(o.to)}>
              <span className="art-bg" style={{ width: 84, height: 100 }}>
                <ProductArt kind={o.art} color={o.color} bg={['transparent', 'transparent']} ratio="84/100" />
              </span>
              <span className="ico"><Icon name={o.icon} color={o.fg} /></span>
              <strong>{t(o.title)}</strong>
              <span>{t(o.sub)}</span>
            </button>
          ))}
        </div>
        <button className="card row" style={{ textAlign: 'left', maxWidth: 760 }} onClick={() => go('case')}>
          <span className="avatar" style={{ background: 'var(--surface)' }}><Icon name="lock" /></span>
          <span style={{ flex: 1 }}>
            <b>{t('ኮድ አለኝ')}</b>
            <span className="muted small" style={{ display: 'block' }}>{t('ሪፖርትዎን ይመልከቱ ወይም ውይይት ይቀጥሉ')}</span>
          </span>
          <Icon name="chevron" size={18} />
        </button>
        <div className="note rose" style={{ maxWidth: 760 }}>
          <Icon name="shield" size={18} />
          <span>{t('ስም የለም። መለያ የለም። በዚህ ስልክ ላይ ምንም አይቀመጥም። «ውጣ»ን ወይም Esc ቁልፍን ሲጫኑ ወዲያው ወደ ሱቁ ይመለሳል።')}</span>
        </div>
      </div>
    </>
  );
}
