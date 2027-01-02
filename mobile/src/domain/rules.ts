import { rupees } from '../money.ts';
import type { Kind, Line, Order, Stage, Status, Week } from './types.ts';

// Same rules as the Late Order Board report in ERPNext, so phone and desk agree.
export const AT_RISK_DAYS = 7;
export const GST = 0.18;
export const STAGES: readonly Stage[] = ['Cutting', 'Joinery', 'Polishing', 'Upholstery', 'Quality Check'];

export const isPadded = (kind: Kind) => kind === 'sofa' || kind === 'chair';
export const stagesFor = (kind: Kind) => STAGES.filter((s) => s !== 'Upholstery' || isPadded(kind));

/** A calendar day in local time, as YYYY-MM-DD. */
export function day(date: Date, plus = 0): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + plus);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** The day n days after a YYYY-MM-DD day. */
export function plusDays(from: string, n: number): string {
  const [y, m, d] = from.split('-').map(Number);
  return day(new Date(y, m - 1, d), n);
}

export function daysBetween(from: string, to: string): number {
  const utc = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

export const currentStage = (line: Line) => line.stages.find((s) => !s.doneAt);
export const isMade = (line: Line) => line.released && !currentStage(line);
export const allMade = (order: Order) => order.lines.every(isMade);

export function stageLabel(line: Line): string {
  if (!line.released) return 'Not planned';
  return currentStage(line)?.stage ?? 'Ready to deliver';
}

export function progress(order: Order): number {
  const pieces = order.lines.reduce((n, l) => n + l.qty, 0);
  const done = order.lines.reduce(
    (n, l) => n + (l.released && l.stages.length ? (l.qty * l.stages.filter((s) => s.doneAt).length) / l.stages.length : 0),
    0,
  );
  return Math.round((100 * done) / pieces);
}

export function status(order: Order, today: string): Status {
  if (order.delivered) return 'Delivered';
  const left = daysBetween(today, order.promised);
  if (left < 0) return 'Late';
  if (allMade(order)) return 'Ready';
  return left <= AT_RISK_DAYS ? 'At Risk' : 'On Track';
}

const RANK: Record<Status, number> = { Late: 0, 'At Risk': 1, Ready: 2, 'On Track': 3, Delivered: 4 };

export const byUrgency = (today: string) => (a: Order, b: Order) =>
  RANK[status(a, today)] - RANK[status(b, today)] || a.promised.localeCompare(b.promised);

export const paid = (order: Order) => order.paid ?? (order.payments ?? []).reduce((n, p) => n + p.amount, 0);
export const balance = (order: Order) => Math.max(0, (order.total ?? 0) - paid(order));

/** True when the truck must not be unloaded until the balance is taken. */
export const mustCollect = (order: Order) => !order.onAccount && balance(order) > 0;

export type Job = { order: Order; line: Line };

/** Pieces waiting at a stage (or at any stage), most urgent first. */
export function jobsAt(orders: Order[], today: string, stage?: Stage): Job[] {
  return [...orders]
    .filter((o) => !o.delivered)
    .sort(byUrgency(today))
    .flatMap((order) => order.lines.map((line) => ({ order, line })))
    .filter(({ line }) => {
      const now = line.released ? currentStage(line) : undefined;
      return now !== undefined && (!stage || now.stage === stage);
    })
    .sort((a, b) => Number(!!currentStage(b.line)?.startedAt) - Number(!!currentStage(a.line)?.startedAt));
}

const done = (line: Line) => (line.released && line.stages.length ? line.stages.filter((s) => s.doneAt).length / line.stages.length : -1);

/** The piece the whole order is waiting for. */
export const slowest = (order: Order): Line => order.lines.reduce((a, b) => (done(b) < done(a) ? b : a));

export type Step = { at: string; what: string; by?: string; kind: 'order' | 'work' | 'money' | 'problem' | 'truck' | 'done' };

/** Everything that has happened to an order, newest first. */
export function journey(order: Order): Step[] {
  const many = order.lines.length > 1;
  const steps: Step[] = order.lines.flatMap((line) => {
    const name = many ? `${line.item}: ` : '';
    const made: Step[] = line.stages
      .filter((s) => s.doneAt)
      .map((s) => ({ at: s.doneAt!, what: `${name}${s.stage.toLowerCase()} finished`, by: s.by, kind: 'work' }));
    const now = currentStage(line);
    if (line.released && now?.startedAt) made.push({ at: now.startedAt, what: `${name}${now.stage.toLowerCase()} started`, by: now.by, kind: 'work' });
    if (line.problem) made.push({ at: line.problem.at, what: `${name}${line.problem.text}`, by: line.problem.by, kind: 'problem' });
    return made;
  });
  for (const p of order.payments ?? []) steps.push({ at: p.at, what: `${rupees(p.amount)} by ${p.method}`, by: p.by, kind: 'money' });
  if (order.placed) steps.push({ at: order.placed, what: 'Order made', kind: 'order' });
  if (order.delivered) steps.push({ at: order.delivered.at, what: `Delivered to ${order.delivered.receivedBy}`, by: order.delivered.by, kind: 'done' });
  const when = (s: Step) => (s.at.length === 10 ? `${s.at}T00:00` : `${day(new Date(s.at))}T${new Date(s.at).toTimeString().slice(0, 5)}`);
  const upper = (s: string) => s[0].toUpperCase() + s.slice(1);
  return steps
    .filter((s) => s.at)
    .map((s) => ({ ...s, what: upper(s.what) }))
    .sort((a, b) => when(b).localeCompare(when(a)) || Number(a.kind === 'order') - Number(b.kind === 'order'));
}

/** Money received in each of the last weeks, oldest first. ERPNext sends the same shape. */
export function collectedByWeek(orders: Order[], today: string, weeks = 6): Week[] {
  const [y, m, d] = today.split('-').map(Number);
  const monday = plusDays(today, -((new Date(y, m - 1, d).getDay() + 6) % 7));
  const payments = orders.flatMap((o) => o.payments ?? []).map((p) => ({ amount: p.amount, on: day(new Date(p.at)) }));
  return Array.from({ length: weeks }, (_, i) => {
    const week = plusDays(monday, -7 * (weeks - 1 - i));
    const next = plusDays(week, 7);
    return { week, amount: payments.filter((p) => p.on >= week && p.on < next).reduce((n, p) => n + p.amount, 0) };
  });
}
