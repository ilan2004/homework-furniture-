import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { api, ApiError, cleanServer, messageFrom } from '../src/api.ts';
import { whatsapp } from '../src/format.ts';

const real = globalThis.fetch;
afterEach(() => void (globalThis.fetch = real));
const answer = (status: number, body: string) => void (globalThis.fetch = async () => new Response(body, { status }));
const fails = (kind: ApiError['kind'], match: RegExp, run: () => Promise<unknown>) =>
  assert.rejects(run, (e: Error) => e instanceof ApiError && e.kind === kind && match.test(e.message));

test('the ERPNext address is tidied, and passwords never go over plain http', () => {
  assert.equal(cleanServer(' ERP.example.com/ '), 'https://erp.example.com');
  assert.equal(cleanServer('http://192.168.1.5:8000', true), 'http://192.168.1.5:8000');
  for (const bad of ['', 'http://erp.example.com', 'http://192.168.1.5', 'https://a.com/path', 'https://a.com@b.com']) {
    assert.throws(() => cleanServer(bad), ApiError, bad);
  }
  assert.throws(() => cleanServer('http://erp.example.com', true), ApiError);
});

test('ERPNext messages are read without their HTML', () => {
  const body = { _server_messages: JSON.stringify([JSON.stringify({ message: 'Not enough <b>Ash wood</b> in stock' })]) };
  assert.equal(messageFrom(body), 'Not enough Ash wood in stock');
  assert.equal(messageFrom('<html>'), undefined);
});

test('each kind of failure is told apart', async () => {
  const sync = () => api.sync('https://x', 'key');
  answer(401, '{}');
  await fails('signedOut', /sign in/, sync);
  await fails('refused', /Wrong username/, () => api.login('https://x', 'a', 'b', 'c'));
  answer(502, '<html>');
  await fails('offline', /not answering/, sync);
  answer(200, '<html>some other site</html>');
  await fails('refused', /no Homework app/, sync);
  globalThis.fetch = async () => { throw new TypeError('network'); };
  await fails('offline', /No connection/, sync);
});

test('WhatsApp numbers get the country code', () => {
  assert.equal(whatsapp('98470 00000'), '919847000000');
  assert.equal(whatsapp('098470-00000'), '919847000000');
  assert.equal(whatsapp('+91 98470 00000'), '919847000000');
});
