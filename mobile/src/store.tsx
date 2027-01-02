import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { apply, RuleError, type Action } from './domain/actions.ts';
import { visibleOrders, visibleQuotes } from './domain/roles.ts';
import { day } from './domain/rules.ts';
import { seed, USERS } from './domain/seed.ts';
import type { Order, Quote, State, User } from './domain/types.ts';
import { translate, type Key, type Lang } from './i18n.ts';

/**
 * Demo store: everything lives on this phone. When ERPNext is connected, this
 * file is the one to replace. Screens only use what useApp() returns.
 */
const KEY = 'homework.demo.v1';
type Saved = { data: State; userId: string | null; lang: Lang };
type Notice = { text: string; bad: boolean; id: number };

type App = {
  ready: boolean;
  user: User | null;
  orders: Order[];
  quotes: Quote[];
  today: string;
  lang: Lang;
  notice: Notice | null;
  t: (key: Key) => string;
  setLang: (lang: Lang) => void;
  signIn: (id: string) => void;
  signOut: () => void;
  resetDemo: () => void;
  /** Runs an action. Returns false, and tells the person why, if a rule refuses it. */
  act: (action: Action, done?: string) => boolean;
  tell: (text: string, bad?: boolean) => void;
};

const Context = createContext<App | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved>(() => ({ data: seed(new Date()), userId: null, lang: 'en' }));
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState(() => day(new Date()));
  const [notice, setNotice] = useState<Notice | null>(null);
  // Always the newest state, so two quick taps cannot both act on an old copy.
  const latest = useRef(saved);

  const update = useCallback((next: Saved) => {
    latest.current = next;
    setSaved(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() =>
      setNotice({ text: 'Could not save on this phone.', bad: true, id: Date.now() }),
    );
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((text) => {
        if (!text) return;
        latest.current = JSON.parse(text);
        setSaved(latest.current);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  // A phone left open overnight must not keep yesterday's date.
  useEffect(() => {
    const sub = AppState.addEventListener('change', () => setToday(day(new Date())));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.bad ? 4500 : 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  const value = useMemo<App>(() => {
    const user = USERS.find((u) => u.id === saved.userId) ?? null;
    const tell = (text: string, bad = false) => setNotice({ text, bad, id: Date.now() });
    return {
      ready,
      user,
      today,
      notice,
      lang: saved.lang,
      orders: user ? visibleOrders(saved.data, user) : [],
      quotes: user ? visibleQuotes(saved.data, user) : [],
      t: (key) => translate(saved.lang, key),
      tell,
      setLang: (lang) => update({ ...latest.current, lang }),
      signIn: (userId) => {
        setNotice(null);
        update({ ...latest.current, userId });
      },
      signOut: () => update({ ...latest.current, userId: null }),
      resetDemo: () => {
        update({ ...latest.current, data: seed(new Date()) });
        tell('Demo data is fresh again');
      },
      act: (action, done) => {
        if (!user) return false;
        try {
          const now = new Date();
          update({ ...latest.current, data: apply(latest.current.data, user, action, now, day(now)) });
          if (done) tell(done);
          return true;
        } catch (e) {
          if (!(e instanceof RuleError)) throw e;
          tell(e.message, true);
          return false;
        }
      },
    };
  }, [saved, ready, today, notice, update]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useApp(): App {
  const app = useContext(Context);
  if (!app) throw new Error('useApp needs AppProvider');
  return app;
}

/** For screens that only exist after sign-in. */
export function useSession(): App & { user: User } {
  const app = useApp();
  if (!app.user) throw new Error('Not signed in');
  return app as App & { user: User };
}
