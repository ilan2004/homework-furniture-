import type { Action } from './domain/actions.ts';
import type { Snapshot, User } from './domain/types.ts';

/**
 * Talks to homework_furniture.mobile in ERPNext.
 * offline: no answer, so the action may or may not have been saved.
 * signedOut: this phone's key no longer works.
 * refused: ERPNext said no, and the message says why.
 */
export class ApiError extends Error {
  kind: 'offline' | 'signedOut' | 'refused';
  constructor(kind: ApiError['kind'], message: string) {
    super(message);
    this.kind = kind;
  }
}

const METHOD = '/api/method/homework_furniture.mobile.';
const OFFLINE = 'No connection. Check the internet and try again.';

/** Tidy a typed address. Passwords travel over it, so plain http is only for a developer's own network. */
export function cleanServer(typed: string, dev = false): string {
  const text = typed.trim().replace(/\/+$/, '');
  const match = /^(?:(https?):\/\/)?([a-z0-9.-]+(?::\d+)?)$/i.exec(text);
  if (!match) throw new ApiError('refused', 'Check the ERPNext address.');
  const [, scheme = 'https', host] = match;
  const local = /^(localhost|127\.|10\.|192\.168\.)/.test(host);
  if (scheme.toLowerCase() === 'http' && !(dev && local)) throw new ApiError('refused', 'The ERPNext address must start with https.');
  return `${scheme.toLowerCase()}://${host.toLowerCase()}`;
}

/** The sentence meant for people, out of Frappe's error answer. */
export function messageFrom(body: unknown): string | undefined {
  try {
    const packed = (body as { _server_messages?: string })._server_messages;
    const last = (JSON.parse(packed!) as string[]).pop();
    const { message } = JSON.parse(last!) as { message?: string };
    return message?.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').trim() || undefined;
  } catch {
    return undefined;
  }
}

async function call<T>(server: string, method: string, data: object, key?: string, seconds = 30): Promise<T> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), seconds * 1000);
  let status: number;
  let text: string;
  try {
    const answer = await fetch(server + METHOD + method, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(key && { Authorization: `Homework-Phone ${key}` }) },
      body: JSON.stringify(data),
      credentials: 'omit',
      signal: stop.signal,
    });
    status = answer.status;
    text = await answer.text();
  } catch {
    throw new ApiError('offline', OFFLINE);
  } finally {
    clearTimeout(timer);
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = undefined;
  }
  if (status === 200 && body) return (body as { message: T }).message;
  // A gateway error says nothing about whether ERPNext finished the work.
  if ([502, 503, 504].includes(status)) throw new ApiError('offline', 'ERPNext is not answering. Try again in a minute.');
  if (status === 401 && key) throw new ApiError('signedOut', 'Please sign in again.');
  if (status === 401) {
    const why = messageFrom(body);
    throw new ApiError('refused', why && !/invalid login/i.test(why) ? why : 'Wrong username or password.');
  }
  if (status === 404 || (status === 200 && !body)) throw new ApiError('refused', 'This address has no Homework app. Check it with the office.');
  if (status === 429) throw new ApiError('refused', 'Too many tries. Wait ten minutes.');
  throw new ApiError('refused', messageFrom(body) ?? 'ERPNext could not do this. Tell the office.');
}

export type SyncAnswer = Snapshot & { saved?: boolean };

export const api = {
  login: (server: string, usr: string, pwd: string, device: string) =>
    call<{ token: string; user: User }>(server, 'auth.login', { usr, pwd, device }),
  logout: (server: string, key: string) => call(server, 'auth.logout', {}, key, 8),
  /** `check` asks whether an earlier action, whose answer was lost, was saved after all. */
  sync: (server: string, key: string, check?: string) => call<SyncAnswer>(server, 'snapshot.sync', { check }, key),
  act: (server: string, key: string, id: string, action: Action) =>
    call<Snapshot>(server, 'actions.act', { request_id: id, action }, key, action.type === 'deliver' ? 120 : 45),
  photo: (server: string, key: string, order: string) => ({
    uri: `${server}${METHOD}snapshot.photo?order=${encodeURIComponent(order)}`,
    headers: { Authorization: `Homework-Phone ${key}` },
  }),
};
