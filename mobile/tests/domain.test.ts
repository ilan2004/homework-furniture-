import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apply, RuleError, type Action } from '../src/domain/actions.ts';
import { visibleOrders, visibleQuotes } from '../src/domain/roles.ts';
import { balance, day, daysBetween, jobsAt, mustCollect, progress, stageLabel, status } from '../src/domain/rules.ts';
import { dueText, rupees } from '../src/format.ts';
import { seed, USERS } from '../src/domain/seed.ts';
import type { State } from '../src/domain/types.ts';

const now = new Date(2027, 0, 2, 11);
const today = day(now);
const as = (id: string) => USERS.find((u) => u.id === id)!;
const run = (s: State, who: string, a: Action) => apply(s, as(who), a, now, today);
const id = (n: number) => `SAL-ORD-2027-0000${n}`;
const find = (s: State, n: number) => s.orders.find((o) => o.id === id(n))!;
const refuses = (fn: () => unknown, match: RegExp) =>
  assert.throws(fn, (e: Error) => e instanceof RuleError && match.test(e.message));

test('dates cross month and year ends', () => {
  assert.equal(day(new Date(2026, 11, 31), 1), '2027-01-01');
  assert.equal(daysBetween('2026-12-28', '2027-01-02'), 5);
});

test('statuses match the Late Order Board', () => {
  const s = seed(now);
  assert.deepEqual([2, 3, 4, 5].map((n) => status(find(s, n), today)), ['Late', 'At Risk', 'Ready', 'On Track']);
  assert.equal(progress(find(s, 2)), 60);
  assert.equal(stageLabel(find(s, 3).lines[1]), 'Not planned');
});

test('each role sees only its own orders', () => {
  const s = seed(now);
  const ids = (who: string) => visibleOrders(s, as(who)).map((o) => Number(o.id.slice(-1))).sort();
  assert.deepEqual(ids('owner'), [2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(ids('sales-kochi'), [2, 3]);
  assert.deepEqual(ids('crew-1'), [7, 8]);
});

test('workshop and production never receive money or contact details', () => {
  for (const who of ['production', 'upholstery', 'polishing']) {
    for (const o of visibleOrders(seed(now), as(who))) {
      assert.equal(o.total, undefined);
      assert.equal(o.payments, undefined);
      assert.equal(o.phone + o.address, '');
    }
  }
  assert.equal(visibleQuotes(seed(now), as('production')).length, 0);
});

test('a worker sees and moves only pieces at their own stage', () => {
  let s = seed(now);
  const jobs = jobsAt(visibleOrders(s, as('upholstery')), today, 'Upholstery');
  assert.deepEqual(jobs.map((j) => j.line.id), ['2-1', '6-1']);
  refuses(() => run(s, 'polishing', { type: 'start', orderId: id(2), lineId: '2-1' }), /Upholstery/);
  refuses(() => run(s, 'upholstery', { type: 'finish', orderId: id(2), lineId: '2-1' }), /Start/);
  s = run(s, 'upholstery', { type: 'start', orderId: id(2), lineId: '2-1' });
  s = run(s, 'upholstery', { type: 'finish', orderId: id(2), lineId: '2-1' });
  assert.equal(stageLabel(find(s, 2).lines[0]), 'Quality Check');
});

test('a problem stops work until production clears it', () => {
  let s = seed(now);
  const piece = { orderId: id(2), lineId: '2-1' };
  s = run(s, 'upholstery', { type: 'problem', ...piece, text: 'Fabric short' });
  refuses(() => run(s, 'upholstery', { type: 'start', ...piece }), /problem/);
  refuses(() => run(s, 'upholstery', { type: 'resolve', ...piece }), /role/);
  s = run(s, 'production', { type: 'resolve', ...piece });
  run(s, 'upholstery', { type: 'start', ...piece });
});

test('goods are handed over only with balance, photo, name and signature', () => {
  let s = seed(now);
  const give = { type: 'deliver' as const, orderId: id(7), receivedBy: 'Thomas', photo: 'x', signature: ['M0 0'] };
  refuses(() => run(s, 'crew-1', { ...give }), /balance/);
  const due = balance(find(s, 7));
  refuses(() => run(s, 'crew-1', { type: 'pay', orderId: id(7), amount: due + 1, method: 'Cash' }), /more/);
  s = run(s, 'crew-1', { type: 'pay', orderId: id(7), amount: due, method: 'Cash' });
  refuses(() => run(s, 'crew-1', { ...give, photo: '' }), /photo/);
  refuses(() => run(s, 'crew-1', { ...give, signature: [] }), /sign/);
  s = run(s, 'crew-1', { ...give });
  assert.equal(status(find(s, 7), today), 'Delivered');
  refuses(() => run(s, 'crew-1', { ...give }), /already/);
});

test('a hotel on account is not blocked by its balance', () => {
  const hotel = find(seed(now), 5);
  assert.ok(balance(hotel) > 0);
  assert.equal(mustCollect(hotel), false);
});

test('unfinished orders cannot be put on the truck', () => {
  const s = seed(now);
  refuses(() => run(s, 'production', { type: 'schedule', orderId: id(2), date: today, crewId: 'crew-1' }), /not finished/);
  const next = run(s, 'production', { type: 'schedule', orderId: id(4), date: today, crewId: 'crew-1' });
  assert.equal(visibleOrders(next, as('crew-1')).length, 3);
});

test('quotation becomes one order, then goes to the workshop', () => {
  let s = seed(now);
  const quoteId = s.quotes[0].id;
  const confirm = { type: 'confirm', quoteId, promised: day(now, 45), advance: 50000, method: 'UPI' } as const;
  refuses(() => run(s, 'sales-calicut', { ...confirm }), /another showroom/);
  refuses(() => run(s, 'sales-kochi', { ...confirm, advance: 0 }), /advance/);
  refuses(() => run(s, 'sales-kochi', { ...confirm, address: { line: 'x', city: 'Kochi', pincode: '12', state: 'Kerala' } }), /PIN/);
  s = run(s, 'sales-kochi', { ...confirm });
  const made = find(s, 9);
  assert.equal(balance(made), s.quotes[0].total - 50000);
  refuses(() => run(s, 'sales-kochi', { ...confirm }), /already/);
  refuses(() => run(s, 'sales-kochi', { type: 'release', orderId: made.id, lineId: made.lines[0].id }), /role/);
  s = run(s, 'production', { type: 'release', orderId: made.id, lineId: made.lines[0].id });
  assert.equal(stageLabel(find(s, 9).lines[0]), 'Cutting');
});

test('money and due dates read correctly', () => {
  assert.deepEqual([0, 999, 1000, 154793, 12345678].map(rupees), ['₹0', '₹999', '₹1,000', '₹1,54,793', '₹1,23,45,678']);
  assert.equal(dueText('2027-01-02', '2027-01-01'), '1 day late');
  assert.equal(dueText('2027-01-02', '2027-01-02'), 'Due today');
  assert.equal(dueText('2027-01-02', '2027-01-11'), 'Due in 9 days');
});
