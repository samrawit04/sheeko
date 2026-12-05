'use client';

// F2 Disguised shop (Person 1). This is all an abuser sees with the shop PIN,
// so it must feel like a real shopping app.
import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, HERO_SLIDES, PRODUCTS } from '@/lib/mock';
import type { Product, ShopCategory } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { ProductArt } from '@/components/ProductArt';
import { Announcement, NavContext, NavIcons, ShopHeader, TabBar, TopNav, birr, scrollTop } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { Assistant } from '@/features/ai/Assistant';
import { GiftCode } from '@/features/disguise/GiftCode';
import { LanguageSwitch, useT } from '@/lib/i18n';

type ShopTab = 'home' | 'cats' | 'deals' | 'cart' | 'me';
interface CartItem { id: string; size?: string; color: string; qty: number }

export function Shop({ onLock }: { onLock: () => void }) {
  const [tab, setTab] = useState<ShopTab>('home');
  const [cat, setCat] = useState<ShopCategory>('all');
  const [open, setOpen] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>([{ id: 'p2', color: '#e11d48', qty: 1 }]);
  const [liked, setLiked] = useState<Set<string>>(new Set(['p8']));
  const [query, setQuery] = useState('');
  const [gift, setGift] = useState(false); // Me → Gift code (hidden safe-PIN setup)
  const t = useT();

  const toggleLike = (id: string) => setLiked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const go = (next: ShopTab) => { setOpen(null); setTab(next); scrollTop(); };
  const show = (p: Product) => { setOpen(p); scrollTop(); };
  const cartCount = cart.reduce((n, c) => n + c.qty, 0);

  const tabs = [
    { id: 'home', label: 'መነሻ', icon: 'home' as const },
    { id: 'cats', label: 'ምድቦች', icon: 'grid' as const },
    { id: 'deals', label: 'ቅናሽ', icon: 'tag' as const },
    { id: 'me', label: 'እኔ', icon: 'user' as const, desk: 'icon' as const },
    { id: 'cart', label: 'ቅርጫት', icon: 'cart' as const, badge: cartCount, desk: 'icon' as const },
  ];
  const nav = { tabs, active: open ? '' : tab, onChange: (id: string) => go(id as ShopTab) };

  return <NavContext.Provider value={nav}>{open ? (
      <ProductPage
        p={open}
        liked={liked.has(open.id)}
        onLike={() => toggleLike(open.id)}
        onBack={() => { setOpen(null); scrollTop(); }}
        onOpen={show}
        cartCount={cartCount}
        onCart={() => go('cart')}
        onAdd={(item) => setCart((c) => [...c, item])}
      />
    ) : (
    <>
      {tab === 'home' && (
        <Home cat={cat} setCat={setCat} query={query} setQuery={setQuery} liked={liked} onLike={toggleLike} onOpen={show} cartCount={cartCount} onCart={() => go('cart')} />
      )}
      {tab === 'cats' && (
        <>
          <ShopHeader title="ምድቦች" />
          <div className="page fade-in">
            <div className="tiles">
              {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                <button key={c.id} className="pcard" onClick={() => { setCat(c.id); go('home'); }}>
                  <div className="art" style={{ borderRadius: 20 }}>
                    <ProductArt kind={c.art} color={c.color} bg={c.bg} ratio="1/1" />
                  </div>
                  <div className="between" style={{ padding: '8px 4px' }}>
                    <b>{t(c.name)}</b>
                    <span className="muted small">{t('{n} ዕቃዎች', { n: PRODUCTS.filter((p) => p.cat === c.id).length })}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      {tab === 'deals' && (
        <>
          <ShopHeader title="የዛሬ ቅናሾች" />
          <div className="page fade-in">
            <div className="card-soft" style={{ background: 'linear-gradient(135deg,#dcfce7,#fefce8)' }}>
              <b style={{ fontSize: 18 }}>{t('እስከ 50% ቅናሽ')} 🔥</b>
              <div className="muted small">{t('ቅናሹ ዛሬ ማታ ያበቃል')}</div>
            </div>
            <Grid items={PRODUCTS.filter((p) => p.oldPrice)} liked={liked} onLike={toggleLike} onOpen={show} />
          </div>
        </>
      )}
      {tab === 'cart' && <Cart cart={cart} setCart={setCart} onShop={() => go('home')} />}
      {tab === 'me' && (gift
        ? <GiftCode onBack={() => { setGift(false); scrollTop(); }} />
        : <Me onLock={onLock} liked={liked.size} onGift={() => { setGift(true); scrollTop(); }} />)}
      <Assistant mode="shop" />
      <TabBar {...nav} />
    </>
  )}</NavContext.Provider>;
}

// ---------- Home ----------
function Home({ cat, setCat, query, setQuery, liked, onLike, onOpen, cartCount, onCart }: {
  cat: ShopCategory; setCat: (c: ShopCategory) => void; query: string; setQuery: (q: string) => void;
  liked: Set<string>; onLike: (id: string) => void; onOpen: (p: Product) => void; cartCount: number; onCart: () => void;
}) {
  const t = useT();
  // Search matches the name in Amharic and in the chosen language.
  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter((p) => (cat === 'all' || p.cat === cat) && (!q || p.name.includes(query) || t(p.name).toLowerCase().includes(q)));
  }, [cat, query, t]);
  const flash = PRODUCTS.filter((p) => p.oldPrice).slice(0, 6);

  return (
    <>
      <header className="header">
        <Announcement />
        <div className="head-row">
          <Logo size={34} />
          <form className="search" role="search" onSubmit={(e) => e.preventDefault()}>
            <Icon name="search" size={18} />
            <label className="sr-only" htmlFor="shop-search">{t('ፈልግ')}</label>
            <input id="shop-search" className="search-input" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('ቀሚስ፣ ጉትቻ፣ ሽቶ ይፈልጉ…')} />
            <button type="submit" className="search-btn">{t('ፈልግ')}</button>
          </form>
          <div className="header-right">
            <NavIcons />
            <LanguageSwitch compact />
            <button className="icon-btn mob-only" aria-label={t('ማሳወቂያ')}><Icon name="heart" /></button>
            <button className="icon-btn mob-only" aria-label={t('ቅርጫት')} onClick={onCart}>
              <Icon name="cart" />
              {cartCount > 0 && <span className="count">{cartCount}</span>}
            </button>
          </div>
        </div>
        <div className="subnav desk-only"><div className="subnav-row"><TopNav /></div></div>
      </header>

      <div className="page fade-in" style={{ paddingTop: 6 }}>
        <div className="cats">
          {CATEGORIES.map((c) => (
            <button key={c.id} className={`cat ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>
              <span className="ring"><ProductArt kind={c.art} color={c.color} bg={c.bg} ratio="1/1" /></span>
              {t(c.name)}
            </button>
          ))}
        </div>

        {cat === 'all' && !query && (
          <>
            <Hero />
            <div className="flash">
              <div className="between">
                <b style={{ fontSize: 17 }}>⚡ {t('ፈጣን ቅናሽ')}</b>
                <Countdown />
              </div>
              <div className="hscroll">
                {flash.map((p, i) => (
                  <button key={p.id} className="mini" onClick={() => onOpen(p)}>
                    <div className="art"><ProductArt kind={p.art} color={p.color} accent={p.accent} bg={p.bg} ratio="108/130" image={p.image} /></div>
                    <div className="price" style={{ marginTop: 6 }}>{birr(p.price, t)}</div>
                    <div className="head-row"><i style={{ width: `${88 - i * 11}%` }} /></div>
                    <div className="sold" style={{ marginTop: 3 }}>{t('{n}% ተሸጧል', { n: 88 - i * 11 })}</div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="between">
          <b style={{ fontSize: 18 }}>{query ? t('«{query}» ውጤቶች', { query }) : cat === 'all' ? t('ለእርስዎ የተመረጡ') : t(CATEGORIES.find((c) => c.id === cat)?.name ?? '')}</b>
          <span className="muted small">{t('{n} ዕቃዎች', { n: items.length })}</span>
        </div>
        {items.length ? <Grid items={items} liked={liked} onLike={onLike} onOpen={onOpen} /> : <p className="muted">{t('ምንም አልተገኘም።')}</p>}
      </div>
    </>
  );
}

function Hero() {
  const [i, setI] = useState(0);
  const t = useT();
  useEffect(() => {
    const timer = setInterval(() => setI((x) => (x + 1) % HERO_SLIDES.length), 4000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="hero">
      {HERO_SLIDES.map((s, k) => (
        <div key={k} className="hero-slide" style={{ background: s.bg, opacity: i === k ? 1 : 0 }}>
          <div className="hero-art">
            <ProductArt kind={s.art} color={s.color} accent={s.accent} bg={['transparent', 'transparent']} ratio="150/170" />
          </div>
          <small>{t(s.kicker)}</small>
          <strong style={{ whiteSpace: 'pre-line', position: 'relative' }}>{t(s.title)}</strong>
          <span className="cta">{t(s.cta)} →</span>
        </div>
      ))}
      <div className="hero-dots">{HERO_SLIDES.map((_, k) => <i key={k} className={i === k ? 'on' : ''} />)}</div>
    </div>
  );
}

function Countdown() {
  const [now, setNow] = useState<Date | null>(null);
  const t = useT();
  useEffect(() => { setNow(new Date()); const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);
  const left = now ? 86400 - (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) : 0;
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <div className="timer" aria-label={t('ቅናሹ የሚያበቃበት ጊዜ')}>
      <span className="muted small" style={{ marginRight: 4 }}>{t('ያበቃል')}</span>
      <b>{pad(Math.floor(left / 3600))}</b>:<b>{pad(Math.floor((left % 3600) / 60))}</b>:<b>{pad(left % 60)}</b>
    </div>
  );
}

function Grid({ items, liked, onLike, onOpen }: { items: Product[]; liked: Set<string>; onLike: (id: string) => void; onOpen: (p: Product) => void }) {
  const t = useT();
  return (
    <div className="masonry">
      {items.map((p) => (
        <div key={p.id} className="pcard" role="button" tabIndex={0} onClick={() => onOpen(p)} onKeyDown={(e) => e.key === 'Enter' && onOpen(p)}>
          <div className="art">
            <ProductArt kind={p.art} color={p.color} accent={p.accent} bg={p.bg} ratio={p.ratio} image={p.image} />
            {p.oldPrice ? <span className="badge-sale">-{Math.round((1 - p.price / p.oldPrice) * 100)}%</span> : p.tag === 'new' ? <span className="badge-new">{t('አዲስ')}</span> : null}
            <button className="heart" aria-label={t('ወደ ተወዳጆች')} onClick={(e) => { e.stopPropagation(); onLike(p.id); }}>
              <Icon name="heart" size={17} color={liked.has(p.id) ? '#16a34a' : '#161616'} fill={liked.has(p.id) ? '#16a34a' : 'none'} />
            </button>
          </div>
          <div className="name">{p.tag === 'hot' && <b style={{ color: 'var(--rose)' }}>{t('ተወዳጅ')} · </b>}{t(p.name)}</div>
          <div className="meta">
            <span><span className="price">{birr(p.price, t)}</span>{p.oldPrice && <span className="old">{p.oldPrice.toLocaleString()}</span>}</span>
          </div>
          <div className="meta" style={{ marginTop: 2 }}>
            <span className="stars">★ <span style={{ color: 'var(--ink-2)' }}>{p.rating.toFixed(1)}</span></span>
            <span className="sold">{t('{n}+ ተሸጧል', { n: p.sold.toLocaleString() })}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- Product page ----------
function ProductPage({ p, liked, onLike, onBack, onOpen, cartCount, onCart, onAdd }: {
  p: Product; liked: boolean; onLike: () => void; onBack: () => void; onOpen: (p: Product) => void;
  cartCount: number; onCart: () => void; onAdd: (i: CartItem) => void;
}) {
  const [color, setColor] = useState(p.colors[0]);
  const [size, setSize] = useState<string | undefined>(p.sizes?.[1] ?? p.sizes?.[0]);
  const [added, setAdded] = useState(false);
  const related = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  const t = useT();

  return (
    <>
      <ShopHeader onBack={onBack} right={
        <>
          <button className="icon-btn" aria-label={t('ተወዳጅ')} onClick={onLike}><Icon name="heart" color={liked ? '#16a34a' : '#161616'} fill={liked ? '#16a34a' : 'none'} /></button>
          <button className="icon-btn" aria-label={t('ቅርጫት')} onClick={onCart}><Icon name="cart" />{cartCount > 0 && <span className="count">{cartCount}</span>}</button>
        </>
      } />
      <div className="page fade-in" style={{ paddingBottom: 120 }}>
        <div className="pdp">
        <div className="pdp-art"><ProductArt kind={p.art} color={color} accent={p.accent} bg={p.bg} ratio="1/1.05" image={p.image} /></div>
        <div className="pdp-info">
          <div>
            <span className="price" style={{ fontSize: 26 }}>{birr(p.price, t)}</span>
            {p.oldPrice && <><span className="old" style={{ fontSize: 15 }}>{birr(p.oldPrice, t)}</span>
              <span className="badge risk-high" style={{ marginLeft: 8 }}>-{Math.round((1 - p.price / p.oldPrice) * 100)}%</span></>}
          </div>
          <h1 style={{ margin: 0, fontSize: 18, lineHeight: 1.45, fontWeight: 600 }}>{t(p.name)}</h1>
          <div className="row small">
            <span className="stars">★★★★★</span>
            <b>{p.rating.toFixed(1)}</b>
            <span className="muted small">({t('{n} አስተያየቶች', { n: Math.round(p.sold / 7).toLocaleString() })}) · {t('{n}+ ተሸጧል', { n: p.sold.toLocaleString() })}</span>
          </div>

          <div>
            <div className="muted small" style={{ fontWeight: 700, marginBottom: 8 }}>{t('ቀለም')}</div>
            <div className="row">
              {p.colors.map((c) => <button key={c} className={`swatch ${c === color ? 'on' : ''}`} style={{ background: c }} aria-label={`${t('ቀለም')} ${c}`} onClick={() => setColor(c)} />)}
            </div>
          </div>
          {p.sizes && (
            <div>
              <div className="between" style={{ marginBottom: 8 }}>
                <span className="muted small" style={{ fontWeight: 700 }}>{t('መጠን')}</span>
                <button className="link">{t('የመጠን መመሪያ')}</button>
              </div>
              <div className="row">{p.sizes.map((s) => <button key={s} className={`size ${s === size ? 'on' : ''}`} onClick={() => setSize(s)}>{s}</button>)}</div>
            </div>
          )}

          <div className="buybar">
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => { onAdd({ id: p.id, color, size, qty: 1 }); setAdded(true); setTimeout(() => setAdded(false), 1500); }}>
              {added ? `✓ ${t('ተጨምሯል')}` : t('ወደ ቅርጫት')}
            </button>
            <button className="btn btn-rose" style={{ flex: 1 }} onClick={() => { onAdd({ id: p.id, color, size, qty: 1 }); onCart(); }}>{t('አሁን ይግዙ')}</button>
          </div>
          <div className="card-soft" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <div className="row"><Icon name="store" size={18} /> <span><b>{t('ነፃ ማድረሻ')}</b> {t('ከ2,000 ብር በላይ · በ1–3 ቀናት')}</span></div>
            <div className="row"><Icon name="check" size={18} /> <span>{t('በ7 ቀናት ውስጥ በነፃ መመለስ ይቻላል')}</span></div>
            <div className="row"><Icon name="shield" size={18} /> <span>{t('ክፍያ ሲደርስ · ቴሌብር · ሲቢኢ ብር')}</span></div>
          </div>

          <div>
            <b>{t('የደንበኞች አስተያየት')}</b>
            {[['ቤ***ም', 'በጣም ያምራል! ልክ በፎቶው እንዳለ ነው። በፍጥነት ደረሰ።'], ['ሰ***ት', 'ጥራቱ ጥሩ ነው፣ መጠኑ ልክ ነው። እንደገና እገዛለሁ።']].map(([n, review]) => (
              <div key={n} style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
                <div className="between small"><b>{n}</b><span className="stars">★★★★★</span></div>
                <div className="muted small" style={{ marginTop: 4 }}>{t(review)}</div>
              </div>
            ))}
          </div>

        </div>
        </div>
        {related.length > 0 && (
          <>
            <b style={{ fontSize: 18 }}>{t('ተመሳሳይ ዕቃዎች')}</b>
            <div className="hscroll">
              {related.map((r) => (
                <button key={r.id} className="mini" onClick={() => onOpen(r)}>
                  <div className="art"><ProductArt kind={r.art} color={r.color} accent={r.accent} bg={r.bg} ratio="108/130" image={r.image} /></div>
                  <div className="price" style={{ marginTop: 6 }}>{birr(r.price, t)}</div>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}

// ---------- Cart ----------
function Cart({ cart, setCart, onShop }: { cart: CartItem[]; setCart: (c: CartItem[]) => void; onShop: () => void }) {
  const [ordered, setOrdered] = useState(false);
  const t = useT();
  const lines = cart.map((c, i) => ({ ...c, i, p: PRODUCTS.find((p) => p.id === c.id)! }));
  const total = lines.reduce((n, l) => n + l.p.price * l.qty, 0);
  const delivery = total >= 2000 || total === 0 ? 0 : 80;

  if (ordered) {
    return (
      <>
        <ShopHeader title="ትዕዛዝ" />
        <div className="page narrow fade-in" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 60 }}>
          <span className="pin-logo" style={{ width: 72, height: 72 }}><Icon name="check" size={34} color="#fff" width={2.6} /></span>
          <h1 className="h1">{t('ትዕዛዝዎ ተቀብለናል!')}</h1>
          <p className="muted">{t('ትዕዛዝ ቁጥር #KJ-20418 · በ1–3 ቀናት ውስጥ ይደርሳል። ሲደርስ ይከፍላሉ።')}</p>
          <button className="btn btn-dark btn-block" onClick={() => { setCart([]); setOrdered(false); onShop(); }}>{t('ግዢ ይቀጥሉ')}</button>
        </div>
      </>
    );
  }

  return (
    <>
      <ShopHeader title={t('ቅርጫት ({n})', { n: cart.length })} />
      <div className="page fade-in">
        <div className="cart-layout">
        <div className="cards" style={{ display: 'flex' }}>
        {lines.length === 0 && (
          <div style={{ textAlign: 'center', padding: '50px 0' }}>
            <Icon name="cart" size={48} color="#c9c3c8" />
            <p className="muted">{t('ቅርጫትዎ ባዶ ነው።')}</p>
            <button className="btn btn-dark" onClick={onShop}>{t('ግዢ ይጀምሩ')}</button>
          </div>
        )}
        {lines.map((l) => (
          <div key={l.i} className="row" style={{ alignItems: 'stretch', gap: 12 }}>
            <div style={{ width: 92, borderRadius: 14, overflow: 'hidden', flexShrink: 0 }}>
              <ProductArt kind={l.p.art} color={l.color} accent={l.p.accent} bg={l.p.bg} ratio="92/112" image={l.p.image} />
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
              <div style={{ fontSize: 13, lineHeight: 1.4 }}>{t(l.p.name)}</div>
              <div className="row small muted"><span className="swatch" style={{ background: l.color, width: 14, height: 14 }} />{l.size && `${t('መጠን')} ${l.size}`}</div>
              <div className="between" style={{ marginTop: 'auto' }}>
                <span className="price">{birr(l.p.price, t)}</span>
                <div className="row" style={{ gap: 0, border: '1px solid var(--line)', borderRadius: 999 }}>
                  <button className="icon-btn" style={{ width: 32, height: 32 }} aria-label={t('ቀንስ')}
                    onClick={() => setCart(l.qty === 1 ? cart.filter((_, k) => k !== l.i) : cart.map((c, k) => (k === l.i ? { ...c, qty: c.qty - 1 } : c)))}>−</button>
                  <b style={{ minWidth: 20, textAlign: 'center', fontSize: 14 }}>{l.qty}</b>
                  <button className="icon-btn" style={{ width: 32, height: 32 }} aria-label={t('ጨምር')}
                    onClick={() => setCart(cart.map((c, k) => (k === l.i ? { ...c, qty: c.qty + 1 } : c)))}>+</button>
                </div>
              </div>
            </div>
          </div>
        ))}
        </div>
        {lines.length > 0 && (
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="card-soft" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14 }}>
              <div className="between"><span className="muted">{t('ንዑስ ድምር')}</span><span>{birr(total, t)}</span></div>
              <div className="between"><span className="muted">{t('ማድረሻ')}</span><span>{delivery ? birr(delivery, t) : t('ነፃ')}</span></div>
              <div className="between" style={{ fontSize: 17 }}><b>{t('ጠቅላላ')}</b><b className="price" style={{ fontSize: 18 }}>{birr(total + delivery, t)}</b></div>
            </div>
            <button className="btn btn-rose btn-block" onClick={() => setOrdered(true)}>{t('ትዕዛዝ ያስገቡ')}</button>
          </aside>
        )}
        </div>
      </div>
    </>
  );
}

// ---------- Me ----------
function Me({ onLock, liked, onGift }: { onLock: () => void; liked: number; onGift: () => void }) {
  const t = useT();
  const rows: [string, string][] = [['ትዕዛዞቼ', t('2 በመንገድ ላይ')], ['ተወዳጆቼ', t('{n} ዕቃዎች', { n: liked })], ['አድራሻዎቼ', t('ቦሌ፣ አዲስ አበባ')], ['የክፍያ ዘዴዎች', t('ቴሌብር')], ['የስጦታ ኮድ', ''], ['እገዛ', '']];
  return (
    <>
      <ShopHeader title="የእኔ መለያ" />
      <div className="page narrow fade-in">
        <div className="row" style={{ padding: '6px 0' }}>
          <span className="avatar" style={{ background: 'linear-gradient(135deg,#4ade80,#15803d)', color: '#fff', width: 58, height: 58, fontSize: 22 }}>{t('ቤተልሔም')[0]}</span>
          <div><b style={{ fontSize: 18 }}>{t('ሰላም፣ ቤተልሔም')}</b><div className="muted small">{t('የወርቅ አባል · 340 ነጥቦች')}</div></div>
        </div>
        <div className="grid2" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {[['3', 'ኩፖኖች'], ['340', 'ነጥቦች'], [String(liked), 'ተወዳጆች'], ['2', 'ትዕዛዞች']].map(([n, l]) => (
            <div key={l} style={{ textAlign: 'center' }}><b style={{ fontSize: 18 }}>{n}</b><div className="muted small">{t(l)}</div></div>
          ))}
        </div>
        <div className="card" style={{ padding: 0 }}>
          {rows.map(([a, b], i) => (
            <button key={a} type="button" className="between" onClick={a === 'የስጦታ ኮድ' ? onGift : undefined}
              style={{ width: '100%', padding: '15px 16px', border: 'none', borderTop: i ? '1px solid var(--line)' : 'none', background: 'none', textAlign: 'left', font: 'inherit', color: 'inherit', cursor: 'pointer' }}>
              <span>{t(a)}</span>
              <span className="row muted small">{b}<Icon name="chevron" size={16} /></span>
            </button>
          ))}
        </div>
        <button className="btn btn-soft btn-block" onClick={onLock}><Icon name="lock" size={18} /> {t('መተግበሪያውን ቆልፍ')}</button>
      </div>
    </>
  );
}
