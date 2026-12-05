'use client';

// App shell (Person 1): one route ("/"), all screens switched in memory.
// Why: the URL and browser history never show "report" or "chat", and
// clearing state on exit leaves nothing behind.
// Layout: responsive website — top nav on desktop, bottom tab bar on phones.
import { useCallback, useEffect, useRef, useState } from 'react';
import { sendSilentAlert } from '@/lib/api';
import { DEMO_LOCATION, DEMO_TRUSTED_CONTACTS } from '@/lib/mock';
import type { CaseView } from '@/lib/types';
import { PinScreen } from '@/features/disguise/PinScreen';
import { SetupScreen } from '@/features/disguise/SetupScreen';
import { hasAccount, type Vault } from '@/lib/pinStore';
import { Shop } from '@/features/disguise/Shop';
import { SupportHome } from '@/features/disguise/SupportHome';
import { ReportFlow } from '@/features/report/ReportFlow';
import { CaseChat, MyChats } from '@/features/report/CaseChat';
import { TalkMatch } from '@/features/ai/TalkMatch';
import { Assistant } from '@/features/ai/Assistant';
import { Urgent } from '@/features/help/Urgent';
import { InPerson } from '@/features/help/InPerson';
import { ExitContext, NavContext, TabBar, scrollTop } from './ui';

export type Screen = 'home' | 'urgent' | 'report' | 'talk' | 'inperson' | 'case' | 'chat';
// 'starting' until we know whether this phone already has a passcode (avoids a flash of the wrong screen).
type Mode = 'starting' | 'setup' | 'locked' | 'shop' | 'safe';

const INACTIVITY_MS = 3 * 60 * 1000;

// Safe-side tabs look like the shop's tab bar.
const SAFE_TABS = [
  { id: 'home', label: 'መነሻ', icon: 'home' as const },
  { id: 'urgent', label: 'አስቸኳይ', icon: 'bolt' as const },
  { id: 'case', label: 'መልእክቶች', icon: 'chat' as const },
  { id: 'inperson', label: 'ቦታዎች', icon: 'pin' as const },
  { id: 'exit', label: 'ውጣ', icon: 'x' as const },
];

export function App() {
  const [mode, setMode] = useState<Mode>('starting');
  const [screen, setScreen] = useState<Screen>('home');
  const [chat, setChat] = useState<CaseView | null>(null);
  // Her chat list, unlocked by the safety PIN. Memory only: wiped on exit, lock and timeout.
  const [vault, setVault] = useState<Vault | null>(null);
  const [chatCodes, setChatCodes] = useState<string[]>([]);
  const [session, setSession] = useState(0); // bump to wipe all screen state
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const wipe = useCallback(() => {
    setChat(null);
    setVault(null);
    setChatCodes([]);
    setScreen('home');
    setSession((s) => s + 1);
    window.history.replaceState(null, '', '/');
    scrollTop();
  }, []);

  // F3 Quick exit: straight to the shop, everything cleared.
  const exit = useCallback(() => { wipe(); setMode('shop'); }, [wipe]);
  const lock = useCallback(() => { wipe(); setMode('locked'); }, [wipe]);
  const go = useCallback((s: Screen) => { setScreen(s); scrollTop(); }, []);

  // Esc key = quick exit (only on the support side).
  useEffect(() => {
    if (mode !== 'safe') return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') exit(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, exit]);

  // First run on this phone → create the shop passcode; otherwise the normal PIN screen.
  useEffect(() => {
    setMode(hasAccount() ? 'locked' : 'setup');
  }, []);

  // Lock after 3 minutes without interaction.
  useEffect(() => {
    if (mode === 'locked' || mode === 'setup' || mode === 'starting') return;
    const reset = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(lock, INACTIVITY_MS);
    };
    reset();
    const events = ['pointerdown', 'keydown', 'scroll'];
    events.forEach((e) => window.addEventListener(e, reset, true));
    return () => {
      events.forEach((e) => window.removeEventListener(e, reset, true));
      if (timer.current) clearTimeout(timer.current);
    };
  }, [mode, lock]);

  let content: React.ReactNode;

  if (mode === 'starting') {
    content = null;
  } else if (mode === 'setup') {
    content = <SetupScreen onDone={() => setMode('shop')} />;
  } else if (mode === 'locked') {
    content = (
      <PinScreen
        onReset={() => setMode('setup')}
        onUnlock={(r, v) => {
          if (r === 'emergency') {
            // F16 Emergency PIN: looks like the shop, alert goes out silently.
            // A failure must never show: the screen has to look like a normal shop.
            sendSilentAlert({
              source: 'emergency_pin',
              contacts: DEMO_TRUSTED_CONTACTS.map((c) => c.phone),
              location: { lat: DEMO_LOCATION.lat, lng: DEMO_LOCATION.lng },
            }).catch(() => {});
            setMode('shop');
          } else {
            setVault(v);
            setChatCodes(v?.chats ?? []);
            setMode(r);
          }
        }}
      />
    );
  } else if (mode === 'shop') {
    content = (
      <div key={session}>
        <Shop onLock={lock} />
      </div>
    );
  } else {
    const home = () => go('home');
    const openChat = (c: CaseView) => { setChat(c); go('chat'); remember(c.code); };
    // New chats (and reports) are saved under her safety PIN, so she never has to note a code.
    const remember = (code: string) => {
      if (!vault || chatCodes[0] === code) return;
      setChatCodes((codes) => [code, ...codes.filter((x) => x !== code)]);
      vault.addChat(code).catch(() => {});
    };
    const activeTab = screen === 'chat' ? 'case' : ['home', 'urgent', 'case', 'inperson'].includes(screen) ? screen : 'home';
    const nav = { tabs: SAFE_TABS, active: activeTab, onChange: (id: string) => (id === 'exit' ? exit() : go(id as Screen)) };
    content = (
      <ExitContext.Provider value={exit}>
      <NavContext.Provider value={nav}>
        <div key={session}>
          {screen === 'home' && <SupportHome go={go} />}
          {screen === 'urgent' && <Urgent onBack={home} code={chat?.code ?? chatCodes[0]} />}
          {screen === 'report' && <ReportFlow onHome={home} onTalk={() => go('talk')} onSubmitted={remember} />}
          {screen === 'talk' && <TalkMatch onBack={home} onChat={openChat} onUrgent={() => go('urgent')} onMyChats={chatCodes.length ? () => go('case') : undefined} />}
          {screen === 'inperson' && <InPerson onBack={home} />}
          {screen === 'case' && <MyChats codes={chatCodes} onHome={home} onOpen={openChat} onTalk={() => go('talk')} />}
          {screen === 'chat' && chat && <CaseChat initial={chat} onBack={home} />}
          {screen !== 'chat' && (
            <>
              <Assistant mode="safe" go={go} />
              <TabBar {...nav} />
            </>
          )}
        </div>
      </NavContext.Provider>
      </ExitContext.Provider>
    );
  }

  return <div className="app">{content}</div>;
}
