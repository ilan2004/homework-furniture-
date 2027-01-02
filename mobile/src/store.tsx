import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, type ImageURISource } from 'react-native';
import { api, ApiError, cleanServer } from './api.ts';
import { apply, RuleError, type Action } from './domain/actions.ts';
import { DEMO_CATALOG } from './domain/catalog.ts';
import { visibleOrders, visibleQuotes } from './domain/roles.ts';
import { collectedByWeek, day } from './domain/rules.ts';
import { seed, USERS } from './domain/seed.ts';
import type { Catalog, Order, Quote, Snapshot, State, User, Week } from './domain/types.ts';
import { translate, type Key, type Lang } from './i18n.ts';
import { buzz } from './ui/buzz.ts';
import { dropKey, keepKey, readKey } from './keep.ts';

/**
 * Two ways to run, same screens:
 * live  signed in to ERPNext. The phone keeps a copy to read without signal;
 *       every change goes to ERPNext first and is refused when offline.
 * demo  invented people and orders, kept on this phone only.
 */
const STORE = 'homework.app.v3';
const REFRESH_SECONDS = 60;
/** Set for store builds, so staff never type it. See README. */
export const BUILT_IN_SERVER = process.env.EXPO_PUBLIC_ERP_URL ?? '';

/** An action whose answer was lost. Kept so that trying again cannot do it twice. */
type Unanswered = { id: string; action: string };
type Live = { server: string; snapshot: Snapshot; at: string; unanswered?: Unanswered };
type Saved = { lang: Lang; server: string; demo: State; demoUser: string | null; live: Live | null };
type Notice = { text: string; bad: boolean; id: number };

type App = {
  ready: boolean;
  live: boolean;
  server: string;
  user: User | null;
  orders: Order[];
  quotes: Quote[];
  catalog: Catalog;
  /** Owner only. */
  collected?: Week[];
  today: string;
  lang: Lang;
  notice: Notice | null;
  busy: boolean;
  /** Time of the copy on screen, when ERPNext cannot be reached. */
  offlineSince: string | null;
  t: (key: Key) => string;
  setLang: (lang: Lang) => void;
  /** Sign in to ERPNext. Returns what went wrong, or nothing. */
  connect: (server: string, username: string, password: string) => Promise<string | undefined>;
  enterDemo: (userId: string) => void;
  signOut: () => void;
  resetDemo: () => void;
  refresh: () => Promise<void>;
  /** Runs an action. Returns false, and tells the person why, if it was refused. */
  act: (action: Action, done?: string) => Promise<boolean>;
  tell: (text: string, bad?: boolean) => void;
  photoOf: (photo: string) => ImageURISource;
};

const Context = createContext<App | null>(null);
// Only has to be unlike every other id; it is not a secret.
const newId = () => `${Date.now().toString(36)}-${[0, 1, 2].map(() => Math.random().toString(36).slice(2, 10)).join('')}-hw`;

export function AppProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved>(() => ({ lang: 'en', server: BUILT_IN_SERVER, demo: seed(new Date()), demoUser: null, live: null }));
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState(() => day(new Date()));
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [key, setKey] = useState<string | null>(null);
  // Always the newest values, so two quick taps cannot both act on an old copy.
  const latest = useRef(saved);
  const keyRef = useRef<string | null>(null);
  const working = useRef(false);
  // Counts changes, so a slow refresh cannot put back what was there before one.
  const turn = useRef(0);

  const tell = useCallback((text: string, bad = false) => {
    buzz(bad ? 'bad' : 'good');
    setNotice({ text, bad, id: Date.now() });
  }, []);

  const update = useCallback((change: Partial<Saved>) => {
    latest.current = { ...latest.current, ...change };
    setSaved(latest.current);
    return AsyncStorage.setItem(STORE, JSON.stringify(latest.current)).catch(() => tell('Could not save on this phone.', true));
  }, [tell]);

  const holdKey = useCallback((next: string | null) => {
    keyRef.current = next;
    setKey(next);
  }, []);

  /** Also wipes customers' names and numbers from this phone. */
  const forget = useCallback(() => {
    turn.current++;
    holdKey(null);
    setOffline(false);
    dropKey().catch(() => {});
    update({ live: null });
  }, [holdKey, update]);

  const receive = useCallback(({ user, orders, quotes, catalog, collected }: Snapshot, unanswered?: Unanswered) => {
    turn.current++;
    setOffline(false);
    update({ live: { server: latest.current.live!.server, snapshot: { user, orders, quotes, catalog, collected }, at: new Date().toISOString(), unanswered } });
  }, [update]);

  const refresh = useCallback(async () => {
    const { live } = latest.current;
    if (!live || !keyRef.current || working.current) return;
    const started = turn.current;
    try {
      const answer = await api.sync(live.server, keyRef.current, live.unanswered?.id);
      if (started !== turn.current) return;
      if (live.unanswered && answer.saved) tell('Your last step was saved after all.');
      receive(answer, answer.saved ? undefined : live.unanswered);
    } catch (e) {
      if (!(e instanceof ApiError)) throw e;
      if (started !== turn.current) return;
      if (e.kind === 'signedOut') {
        forget();
        tell(e.message, true);
      } else setOffline(true);
    }
  }, [forget, receive, tell]);

  useEffect(() => {
    (async () => {
      try {
        const [text, kept] = await Promise.all([AsyncStorage.getItem(STORE), readKey()]);
        if (text) latest.current = { ...latest.current, ...JSON.parse(text) };
        if (BUILT_IN_SERVER) latest.current.server = BUILT_IN_SERVER;
        // One without the other is no use.
        if (!kept || !latest.current.live) latest.current.live = null;
        else holdKey(kept);
        setSaved({ ...latest.current });
      } catch {
        latest.current.live = null;
      }
      setReady(true);
      refresh();
    })();
  }, [holdKey, refresh]);

  // Fresh on opening, then every minute while open. Also moves the date on after a night.
  useEffect(() => {
    const look = () => {
      setToday(day(new Date()));
      refresh();
    };
    const sub = AppState.addEventListener('change', (state) => state === 'active' && look());
    const timer = setInterval(() => AppState.currentState !== 'background' && look(), REFRESH_SECONDS * 1000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [refresh]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.bad ? 4500 : 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  const value = useMemo<App>(() => {
    const { live, demo } = saved;
    const demoUser = USERS.find((u) => u.id === saved.demoUser) ?? null;
    const view: Omit<Snapshot, 'user'> & { user: User | null } = live?.snapshot ?? {
      user: demoUser,
      orders: demoUser ? visibleOrders(demo, demoUser) : [],
      quotes: demoUser ? visibleQuotes(demo, demoUser) : [],
      catalog: DEMO_CATALOG,
      collected: demoUser?.role === 'owner' ? collectedByWeek(demo.orders, today) : undefined,
    };

    async function actLive(action: Action, done?: string): Promise<boolean> {
      const now = latest.current.live;
      if (!now || !keyRef.current || working.current) return false;
      working.current = true;
      setBusy(true);
      turn.current++;
      // The same step tried again keeps its id, so ERPNext can tell it is the same one.
      const text = JSON.stringify(action);
      const id = now.unanswered?.action === text ? now.unanswered.id : newId();
      try {
        receive(await api.act(now.server, keyRef.current, id, action));
        if (done) tell(done);
        else setNotice(null);
        return true;
      } catch (e) {
        if (!(e instanceof ApiError)) throw e;
        if (e.kind === 'signedOut') forget();
        if (e.kind === 'offline') {
          setOffline(true);
          // A photo is too big to keep for this; the id alone still answers "was it saved?".
          update({ live: { ...now, unanswered: { id, action: text.length < 20000 ? text : '' } } });
        }
        tell(e.message, true);
        return false;
      } finally {
        working.current = false;
        setBusy(false);
      }
    }

    return {
      ...view,
      ready,
      live: !!live,
      server: live?.server ?? saved.server,
      today,
      notice,
      busy,
      lang: saved.lang,
      offlineSince: live && offline ? live.at : null,
      t: (name) => translate(saved.lang, name),
      tell,
      refresh,
      photoOf: (photo) => (live && key ? api.photo(live.server, key, photo) : { uri: photo }),
      setLang: (lang) => update({ lang }),
      connect: async (typed, username, password) => {
        try {
          const server = cleanServer(typed, __DEV__);
          const { token } = await api.login(server, username.trim(), password, `${Platform.OS} phone`);
          const snapshot = await api.sync(server, token);
          await keepKey(token);
          holdKey(token);
          setNotice(null);
          latest.current = { ...latest.current, server, live: { server, snapshot, at: '' } };
          receive(snapshot);
        } catch (e) {
          if (e instanceof ApiError) return e.message;
          return 'This phone could not keep the sign-in. Try again.';
        }
      },
      enterDemo: (demoUser) => {
        setNotice(null);
        update({ demoUser });
      },
      signOut: () => {
        if (!live) return void update({ demoUser: null });
        const old = keyRef.current;
        forget();
        // If this does not get through, the key still ends after 60 idle days.
        if (old) api.logout(live.server, old).catch(() => {});
      },
      resetDemo: () => {
        update({ demo: seed(new Date()) });
        tell('Demo data is fresh again');
      },
      act: async (action, done) => {
        if (live) return actLive(action, done);
        if (!demoUser) return false;
        try {
          const now = new Date();
          update({ demo: apply(latest.current.demo, demoUser, action, now, day(now)) });
          if (done) tell(done);
          return true;
        } catch (e) {
          if (!(e instanceof RuleError)) throw e;
          tell(e.message, true);
          return false;
        }
      },
    };
  }, [saved, ready, today, notice, busy, offline, key, update, tell, refresh, receive, forget, holdKey]);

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
