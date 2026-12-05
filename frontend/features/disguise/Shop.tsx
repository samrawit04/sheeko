'use client';

// F2 Disguised shop (Person 1). This is all an abuser sees with the shop PIN,
// so it must feel like a real shopping app.
import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, HERO_SLIDES, PRODUCTS } from '@/lib/mock';
import type { Product, ShopCategory } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { ProductArt } from '@/components/ProductArt';
import { NavContext, ShopHeader, TabBar, TopNav, birr, scrollTop } from '@/components/ui';
import { Assistant } from '@/features/ai/Assistant';

type ShopTab = 'home' | 'cats' | 'deals' | 'cart' | 'me';
interface CartItem { id: string; size?: string; color: string; qty: number }

export function Shop({ onLock }: { onLock: () => void }) {
  const [tab, setTab] = useState<ShopTab>('home');
  const [cat, setCat] = useState<ShopCategory>('all');
  const [open, setOpen] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>([{ id: 'p2', color: '#e11d48', qty: 1 }]);
  const [liked, setLiked] = useState<Set<string>>(new Set(['p8']));
  const [query, setQuery] = useState('');

  const toggleLike = (id: string) => setLiked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const go = (t: ShopTab) => { setOpen(null); setTab(t); scrollTop(); };
  const show = (p: Product) => { setOpen(p); scrollTop(); };
  const cartCount = cart.reduce((n, c) => n + c.qty, 0);

  const tabs = [
    { id: 'home', label: 'መነሻ', icon: 'home' as const },
    { id: 'cats', label: 'ምድቦች', icon: 'grid' as const },
    { id: 'deals', label: 'ቅናሽ', icon: 'tag' as const },
    { id: 'cart', label: 'ቅርጫት', icon: 'cart' as const, badge: cartCount },
    { id: 'me', label: 'እኔ', icon: 'user' as const },
  ];
  const nav = { tabs, active: open ? '' : tab, onChange: (t: string) => go(t as ShopTab) };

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
                    <b>{c.name}</b>
                    <span className="muted small">{PRODUCTS.filter((p) => p.cat === c.id).length} ዕቃዎች</span>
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
            <div className="card-soft" style={{ background: 'linear-gradient(135deg,#ffe4ea,#fff3e0)' }}>
              <b style={{ fontSize: 18 }}>እስከ 50% ቅናሽ 🔥</b>
              <div className="muted small">ቅናሹ ዛሬ ማታ ያበቃል</div>
            </div>
            <Grid items={PRODUCTS.filter((p) => p.oldPrice)} liked={liked} onLike={toggleLike} onOpen={show} />
          </div>
        </>
      )}
      {tab === 'cart' && <Cart cart={cart} setCart={setCart} onShop={() => go('home')} />}
      {tab === 'me' && <Me onLock={onLock} liked={liked.size} />}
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
  const items = useMemo(
    () => PRODUCTS.filter((p) => (cat === 'all' || p.cat === cat) && (!query || p.name.includes(query))),
    [cat, query],
  );
  const flash = PRODUCTS.filter((p) => p.oldPrice).slice(0, 6);

  return (
    <>
      <header className="header">
        <div className="head-row">
          <div className="brand">ቆንጆ<b>.</b></div>
          <label className="search">
            <Icon name="search" size={18} />
            <span className="sr-only">ፈልግ</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ቀሚስ፣ ጉትቻ፣ ሽቶ ይፈልጉ…"
              style={{ border: 'none', background: 'transparent', outline: 'none', flex: 1, fontSize: 14, minWidth: 0 }} />
          </label>
          <TopNav />
          <div className="header-right">
            <button className="icon-btn" aria-label="ማሳወቂያ"><Icon name="heart" /></button>
            <button className="icon-btn mob-only" aria-label="ቅርጫት" onClick={onCart}>
              <Icon name="cart" />
              {cartCount > 0 && <span className="count">{cartCount}</span>}
            </button>
          </div>
        </div>
      </header>

      <div className="page fade-in" style={{ paddingTop: 6 }}>
        <div className="cats">
          {CATEGORIES.map((c) => (
            <button key={c.id} className={`cat ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>
              <span className="ring"><ProductArt kind={c.art} color={c.color} bg={c.bg} ratio="1/1" /></span>
              {c.name}
            </button>
          ))}
        </div>

        {cat === 'all' && !query && (
          <>
            <Hero />
            <div className="flash">
              <div className="between">
                <b style={{ fontSize: 17 }}>⚡ ፈጣን ቅናሽ</b>
                <Countdown />
              </div>
              <div className="hscroll">
                {flash.map((p, i) => (
                  <button key={p.id} className="mini" onClick={() => onOpen(p)}>
                    <div className="art"><ProductArt kind={p.art} color={p.color} accent={p.accent} bg={p.bg} ratio="108/130" image={p.image} /></div>
                    <div className="price" style={{ marginTop: 6 }}>{birr(p.price)}</div>
                    <div className="head-row"><i style={{ width: `${88 - i * 11}%` }} /></div>
                    <div className="sold" style={{ marginTop: 3 }}>{88 - i * 11}% ተሸጧል</div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="between">
          <b style={{ fontSize: 18 }}>{query ? `«${query}» ውጤቶች` : cat === 'all' ? 'ለእርስዎ የተመረጡ' : CATEGORIES.find((c) => c.id === cat)?.name}</b>
          <span className="muted small">{items.length} ዕቃዎች</span>
        </div>
        {items.length ? <Grid items={items} liked={liked} onLike={onLike} onOpen={onOpen} /> : <p className="muted">ምንም አልተገኘም።</p>}
      </div>
    </>
  );
}

function Hero() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % HERO_SLIDES.length), 4000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="hero">
      {HERO_SLIDES.map((s, k) => (
        <div key={k} className="hero-slide" style={{ background: s.bg, opacity: i === k ? 1 : 0 }}>
          <div className="hero-art">
            <ProductArt kind={s.art} color={s.color} accent={s.accent} bg={['transparent', 'transparent']} ratio="150/170" />
          </div>
          <small>{s.kicker}</small>
          <strong style={{ whiteSpace: 'pre-line', position: 'relative' }}>{s.title}</strong>
          <span className="cta">{s.cta} →</span>
        </div>
      ))}
      <div className="hero-dots">{HERO_SLIDES.map((_, k) => <i key={k} className={i === k ? 'on' : ''} />)}</div>
    </div>
  );
}

function Countdown() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const left = now ? 86400 - (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) : 0;
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <div className="timer" aria-label="ቅናሹ የሚያበቃበት ጊዜ">
      <span className="muted small" style={{ marginRight: 4 }}>ያበቃል</span>
      <b>{pad(Math.floor(left / 3600))}</b>:<b>{pad(Math.floor((left % 3600) / 60))}</b>:<b>{pad(left % 60)}</b>
    </div>
  );
}

function Grid({ items, liked, onLike, onOpen }: { items: Product[]; liked: Set<string>; onLike: (id: string) => void; onOpen: (p: Product) => void }) {
  return (
    <div className="masonry">
      {items.map((p) => (
        <div key={p.id} className="pcard" role="button" tabIndex={0} onClick={() => onOpen(p)} onKeyDown={(e) => e.key === 'Enter' && onOpen(p)}>
          <div className="art">
            <ProductArt kind={p.art} color={p.color} accent={p.accent} bg={p.bg} ratio={p.ratio} image={p.image} />
            {p.oldPrice ? <span className="badge-sale">-{Math.round((1 - p.price / p.oldPrice) * 100)}%</span> : p.tag === 'new' ? <span className="badge-new">አዲስ</span> : null}
            <button className="heart" aria-label="ወደ ተወዳጆች" onClick={(e) => { e.stopPropagation(); onLike(p.id); }}>
              <Icon name="heart" size={17} color={liked.has(p.id) ? '#e11d48' : '#161616'} fill={liked.has(p.id) ? '#e11d48' : 'none'} />
            </button>
          </div>
          <div className="name">{p.tag === 'hot' && <b style={{ color: 'var(--rose)' }}>ተወዳጅ · </b>}{p.name}</div>
          <div className="meta">
            <span><span className="price">{birr(p.price)}</span>{p.oldPrice && <span className="old">{p.oldPrice.toLocaleString()}</span>}</span>
          </div>
          <div className="meta" style={{ marginTop: 2 }}>
            <span className="stars">★ <span style={{ color: 'var(--ink-2)' }}>{p.rating.toFixed(1)}</span></span>
            <span className="sold">{p.sold.toLocaleString()}+ ተሸጧል</span>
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

  return (
    <>
      <ShopHeader onBack={onBack} right={
        <>
          <button className="icon-btn" aria-label="ተወዳጅ" onClick={onLike}><Icon name="heart" color={liked ? '#e11d48' : '#161616'} fill={liked ? '#e11d48' : 'none'} /></button>
          <button className="icon-btn" aria-label="ቅርጫት" onClick={onCart}><Icon name="cart" />{cartCount > 0 && <span className="count">{cartCount}</span>}</button>
        </>
      } />
      <div className="page fade-in" style={{ paddingBottom: 120 }}>
        <div className="pdp">
        <div className="pdp-art"><ProductArt kind={p.art} color={color} accent={p.accent} bg={p.bg} ratio="1/1.05" image={p.image} /></div>
        <div className="pdp-info">
          <div>
            <span className="price" style={{ fontSize: 26 }}>{birr(p.price)}</span>
            {p.oldPrice && <><span className="old" style={{ fontSize: 15 }}>{p.oldPrice.toLocaleString()} ብር</span>
              <span className="badge risk-high" style={{ marginLeft: 8 }}>-{Math.round((1 - p.price / p.oldPrice) * 100)}%</span></>}
          </div>
          <h1 style={{ margin: 0, fontSize: 18, lineHeight: 1.45, fontWeight: 600 }}>{p.name}</h1>
          <div className="row small">
            <span className="stars">★★★★★</span>
            <b>{p.rating.toFixed(1)}</b>
            <span className="muted small">({Math.round(p.sold / 7).toLocaleString()} አስተያየቶች) · {p.sold.toLocaleString()}+ ተሸጧል</span>
          </div>

          <div>
            <div className="muted small" style={{ fontWeight: 700, marginBottom: 8 }}>ቀለም</div>
            <div className="row">
              {p.colors.map((c) => <button key={c} className={`swatch ${c === color ? 'on' : ''}`} style={{ background: c }} aria-label={`ቀለም ${c}`} onClick={() => setColor(c)} />)}
            </div>
          </div>
          {p.sizes && (
            <div>
              <div className="between" style={{ marginBottom: 8 }}>
                <span className="muted small" style={{ fontWeight: 700 }}>መጠን</span>
                <button className="link">የመጠን መመሪያ</button>
              </div>
              <div className="row">{p.sizes.map((s) => <button key={s} className={`size ${s === size ? 'on' : ''}`} onClick={() => setSize(s)}>{s}</button>)}</div>
            </div>
          )}

          <div className="buybar">
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => { onAdd({ id: p.id, color, size, qty: 1 }); setAdded(true); setTimeout(() => setAdded(false), 1500); }}>
              {added ? '✓ ተጨምሯል' : 'ወደ ቅርጫት'}
            </button>
            <button className="btn btn-rose" style={{ flex: 1 }} onClick={() => { onAdd({ id: p.id, color, size, qty: 1 }); onCart(); }}>አሁን ይግዙ</button>
          </div>
          <div className="card-soft" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <div className="row"><Icon name="store" size={18} /> <span><b>ነፃ ማድረሻ</b> ከ2,000 ብር በላይ · በ1–3 ቀናት</span></div>
            <div className="row"><Icon name="check" size={18} /> <span>በ7 ቀናት ውስጥ በነፃ መመለስ ይቻላል</span></div>
            <div className="row"><Icon name="shield" size={18} /> <span>ክፍያ ሲደርስ · ቴሌብር · ሲቢኢ ብር</span></div>
          </div>

          <div>
            <b>የደንበኞች አስተያየት</b>
            {[['ቤ***ም', 'በጣም ያምራል! ልክ በፎቶው እንዳለ ነው። በፍጥነት ደረሰ።'], ['ሰ***ት', 'ጥራቱ ጥሩ ነው፣ መጠኑ ልክ ነው። እንደገና እገዛለሁ።']].map(([n, t]) => (
              <div key={n} style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
                <div className="between small"><b>{n}</b><span className="stars">★★★★★</span></div>
                <div className="muted small" style={{ marginTop: 4 }}>{t}</div>
              </div>
            ))}
          </div>

        </div>
        </div>
        {related.length > 0 && (
          <>
            <b style={{ fontSize: 18 }}>ተመሳሳይ ዕቃዎች</b>
            <div className="hscroll">
              {related.map((r) => (
                <button key={r.id} className="mini" onClick={() => onOpen(r)}>
                  <div className="art"><ProductArt kind={r.art} color={r.color} accent={r.accent} bg={r.bg} ratio="108/130" image={r.image} /></div>
                  <div className="price" style={{ marginTop: 6 }}>{birr(r.price)}</div>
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
  const lines = cart.map((c, i) => ({ ...c, i, p: PRODUCTS.find((p) => p.id === c.id)! }));
  const total = lines.reduce((n, l) => n + l.p.price * l.qty, 0);
  const delivery = total >= 2000 || total === 0 ? 0 : 80;

  if (ordered) {
    return (
      <>
        <ShopHeader title="ትዕዛዝ" />
        <div className="page narrow fade-in" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 60 }}>
          <span className="pin-logo" style={{ width: 72, height: 72 }}><Icon name="check" size={34} color="#fff" width={2.6} /></span>
          <h1 className="h1">ትዕዛዝዎ ተቀብለናል!</h1>
          <p className="muted">ትዕዛዝ ቁጥር #KJ-20418 · በ1–3 ቀናት ውስጥ ይደርሳል። ሲደርስ ይከፍላሉ።</p>
          <button className="btn btn-dark btn-block" onClick={() => { setCart([]); setOrdered(false); onShop(); }}>ግዢ ይቀጥሉ</button>
        </div>
      </>
    );
  }

  return (
    <>
      <ShopHeader title={`ቅርጫት (${cart.length})`} />
      <div className="page fade-in">
        <div className="cart-layout">
        <div className="cards" style={{ display: 'flex' }}>
        {lines.length === 0 && (
          <div style={{ textAlign: 'center', padding: '50px 0' }}>
            <Icon name="cart" size={48} color="#c9c3c8" />
            <p className="muted">ቅርጫትዎ ባዶ ነው።</p>
            <button className="btn btn-dark" onClick={onShop}>ግዢ ይጀምሩ</button>
          </div>
        )}
        {lines.map((l) => (
          <div key={l.i} className="row" style={{ alignItems: 'stretch', gap: 12 }}>
            <div style={{ width: 92, borderRadius: 14, overflow: 'hidden', flexShrink: 0 }}>
              <ProductArt kind={l.p.art} color={l.color} accent={l.p.accent} bg={l.p.bg} ratio="92/112" image={l.p.image} />
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
              <div style={{ fontSize: 13, lineHeight: 1.4 }}>{l.p.name}</div>
              <div className="row small muted"><span className="swatch" style={{ background: l.color, width: 14, height: 14 }} />{l.size && `መጠን ${l.size}`}</div>
              <div className="between" style={{ marginTop: 'auto' }}>
                <span className="price">{birr(l.p.price)}</span>
                <div className="row" style={{ gap: 0, border: '1px solid var(--line)', borderRadius: 999 }}>
                  <button className="icon-btn" style={{ width: 32, height: 32 }} aria-label="ቀንስ"
                    onClick={() => setCart(l.qty === 1 ? cart.filter((_, k) => k !== l.i) : cart.map((c, k) => (k === l.i ? { ...c, qty: c.qty - 1 } : c)))}>−</button>
                  <b style={{ minWidth: 20, textAlign: 'center', fontSize: 14 }}>{l.qty}</b>
                  <button className="icon-btn" style={{ width: 32, height: 32 }} aria-label="ጨምር"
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
              <div className="between"><span className="muted">ንዑስ ድምር</span><span>{birr(total)}</span></div>
              <div className="between"><span className="muted">ማድረሻ</span><span>{delivery ? birr(delivery) : 'ነፃ'}</span></div>
              <div className="between" style={{ fontSize: 17 }}><b>ጠቅላላ</b><b className="price" style={{ fontSize: 18 }}>{birr(total + delivery)}</b></div>
            </div>
            <button className="btn btn-rose btn-block" onClick={() => setOrdered(true)}>ትዕዛዝ ያስገቡ</button>
          </aside>
        )}
        </div>
      </div>
    </>
  );
}

// ---------- Me ----------
function Me({ onLock, liked }: { onLock: () => void; liked: number }) {
  const rows: [string, string][] = [['ትዕዛዞቼ', '2 በመንገድ ላይ'], ['ተወዳጆቼ', `${liked} ዕቃዎች`], ['አድራሻዎቼ', 'ቦሌ፣ አዲስ አበባ'], ['የክፍያ ዘዴዎች', 'ቴሌብር'], ['እገዛ', '']];
  return (
    <>
      <ShopHeader title="የእኔ መለያ" />
      <div className="page narrow fade-in">
        <div className="row" style={{ padding: '6px 0' }}>
          <span className="avatar" style={{ background: 'linear-gradient(135deg,#e11d48,#6b2d5c)', color: '#fff', width: 58, height: 58, fontSize: 22 }}>ቤ</span>
          <div><b style={{ fontSize: 18 }}>ሰላም፣ ቤተልሔም</b><div className="muted small">የወርቅ አባል · 340 ነጥቦች</div></div>
        </div>
        <div className="grid2" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {[['3', 'ኩፖኖች'], ['340', 'ነጥቦች'], [String(liked), 'ተወዳጆች'], ['2', 'ትዕዛዞች']].map(([n, l]) => (
            <div key={l} style={{ textAlign: 'center' }}><b style={{ fontSize: 18 }}>{n}</b><div className="muted small">{l}</div></div>
          ))}
        </div>
        <div className="card" style={{ padding: 0 }}>
          {rows.map(([a, b], i) => (
            <div key={a} className="between" style={{ padding: '15px 16px', borderTop: i ? '1px solid var(--line)' : 'none' }}>
              <span>{a}</span>
              <span className="row muted small">{b}<Icon name="chevron" size={16} /></span>
            </div>
          ))}
        </div>
        <button className="btn btn-soft btn-block" onClick={onLock}><Icon name="lock" size={18} /> መተግበሪያውን ቆልፍ</button>
      </div>
    </>
  );
}
