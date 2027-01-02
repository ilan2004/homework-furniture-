import { DEMO_CATALOG } from './catalog.ts';
import type { Method, NewQuote, Order, Place, State, User } from './types.ts';
import { can, canSeeOrder, type Permission } from './roles.ts';
import { allMade, balance, currentStage, daysBetween, GST, mustCollect, stagesFor } from './rules.ts';

export type Action =
  | { type: 'start' | 'finish' | 'resolve' | 'release'; orderId: string; lineId: string }
  | { type: 'problem'; orderId: string; lineId: string; text: string }
  | { type: 'schedule'; orderId: string; date: string; crewId: string }
  | { type: 'pay'; orderId: string; amount: number; method: Method }
  | { type: 'deliver'; orderId: string; receivedBy: string; photo: string; signature: string[] }
  | { type: 'quote'; quote: NewQuote }
  | { type: 'confirm'; quoteId: string; promised: string; advance: number; method: Method; address?: Place };

/** A rule said no. The message is written for the person using the app. */
export class RuleError extends Error {}

const need = (ok: unknown, message: string): void => {
  if (!ok) throw new RuleError(message);
};

const REQUIRED: Record<Action['type'], Permission> = {
  start: 'doWork',
  finish: 'doWork',
  problem: 'doWork',
  resolve: 'planWork',
  release: 'planWork',
  schedule: 'scheduleDelivery',
  pay: 'takePayment',
  deliver: 'deliver',
  quote: 'quote',
  confirm: 'quote',
};

function nextId(prefix: string, ids: string[], year: number) {
  const top = Math.max(0, ...ids.map((id) => Number(id.split('-').pop())));
  return `${prefix}-${year}-${String(top + 1).padStart(5, '0')}`;
}

function needPlace(a: Place) {
  need(a.line.trim() && a.city.trim() && a.state.trim(), 'Fill in the street, town and state.');
  need(/^[1-9]\d{5}$/.test(a.pincode), 'The PIN code has six digits.');
  return { address: a.line.trim(), city: a.city.trim(), pincode: a.pincode };
}

/**
 * Plays the part of ERPNext in the demo. The real app sends the same actions to
 * homework_furniture/mobile/actions.py, which applies the same rules.
 * Checks the role first, then the business rule.
 */
export function apply(state: State, user: User, action: Action, now: Date, today: string): State {
  need(can(user, REQUIRED[action.type]), 'Your role cannot do this.');
  const at = now.toISOString();

  if (action.type === 'quote') {
    const q = action.quote;
    need(q.customer.trim() && q.phone.trim(), 'Add the customer name and phone number.');
    need(q.lines.length > 0, 'Add at least one piece.');
    need(q.lines.every((l) => Number.isInteger(l.qty) && l.qty > 0), 'Quantity must be at least 1.');
    need(can(user, 'seeAllOrders') || q.showroom === user.showroom, 'This belongs to another showroom.');
    const id = nextId('SAL-QTN', state.quotes.map((x) => x.id), now.getFullYear());
    let net = 0;
    const lines = q.lines.map(({ code, qty, spec }) => {
      const product = DEMO_CATALOG.products.find((p) => p.code === code);
      if (!product) throw new RuleError('This product has no price. Ask the office.');
      net += product.price * qty;
      return { item: product.name, kind: product.kind, qty, spec };
    });
    const { customer, phone, showroom } = q;
    const place = q.address ? needPlace(q.address) : { address: '', city: '' };
    const total = Math.round(net * (1 + GST));
    const made = { id, customer: customer.trim(), phone: phone.trim(), showroom, lines, ...place, date: today, total };
    return { ...state, quotes: [made, ...state.quotes] };
  }

  if (action.type === 'confirm') {
    const q = state.quotes.find((x) => x.id === action.quoteId);
    if (!q) throw new RuleError('Quotation not found.');
    need(can(user, 'seeAllOrders') || q.showroom === user.showroom, 'This belongs to another showroom.');
    need(!q.orderId, 'This quotation is already an order.');
    need(action.advance > 0 && action.advance <= q.total, 'Enter an advance between ₹1 and the full amount.');
    need(daysBetween(today, action.promised) >= 0, 'The promised date has passed.');
    const place = action.address ? needPlace(action.address) : { address: q.address, city: q.city, pincode: q.pincode };
    need(place.address, 'Add the delivery address.');
    const id = nextId('SAL-ORD', state.orders.map((x) => x.id), now.getFullYear());
    const order: Order = {
      id,
      customer: q.customer,
      phone: q.phone,
      ...place,
      showroom: q.showroom,
      placed: today,
      promised: action.promised,
      total: q.total,
      payments: [{ amount: action.advance, method: action.method, by: user.name, at }],
      lines: q.lines.map((line, i) => ({
        ...line,
        id: `${id}-${i + 1}`,
        released: false,
        stages: stagesFor(line.kind).map((stage) => ({ stage })),
      })),
    };
    return {
      orders: [order, ...state.orders],
      quotes: state.quotes.map((x) => (x.id === q.id ? { ...x, orderId: id } : x)),
    };
  }

  const order = state.orders.find((o) => o.id === action.orderId);
  if (!order || !canSeeOrder(user, order)) throw new RuleError('Order not found.');
  need(!order.delivered, 'This order is already delivered.');
  const save = (next: Order): State => ({ ...state, orders: state.orders.map((o) => (o.id === next.id ? next : o)) });

  switch (action.type) {
    case 'pay':
      need(action.amount > 0, 'Enter the amount received.');
      need(action.amount <= balance(order), 'That is more than the balance.');
      return save({
        ...order,
        payments: [...(order.payments ?? []), { amount: action.amount, method: action.method, by: user.name, at }],
      });

    case 'schedule':
      need(allMade(order), 'Some pieces are not finished yet.');
      need(daysBetween(today, action.date) >= 0, 'That date has passed.');
      return save({ ...order, delivery: { date: action.date, crewId: action.crewId } });

    case 'deliver':
      need(allMade(order), 'Some pieces are not finished yet.');
      need(!mustCollect(order), 'Collect the balance first.');
      need(action.photo, 'Take a photo of the furniture in place.');
      need(action.receivedBy.trim(), 'Write who received it.');
      need(action.signature.length > 0, 'Ask the customer to sign.');
      return save({
        ...order,
        delivered: {
          at,
          by: user.name,
          receivedBy: action.receivedBy.trim(),
          photo: action.photo,
          signature: action.signature,
        },
      });
  }

  const line = order.lines.find((l) => l.id === action.lineId);
  if (!line) throw new RuleError('Piece not found.');
  const saveLine = (change: Partial<typeof line>) =>
    save({ ...order, lines: order.lines.map((l) => (l.id === line.id ? { ...line, ...change } : l)) });

  if (action.type === 'release') {
    need(!line.released, 'This piece is already in the workshop.');
    return saveLine({ released: true });
  }

  const stage = line.released ? currentStage(line) : undefined;
  if (!stage) throw new RuleError('There is no work waiting on this piece.');
  need(user.role !== 'worker' || stage.stage === user.stage, `This piece is at ${stage.stage} now.`);
  const saveStage = (change: Partial<typeof stage>) =>
    saveLine({ stages: line.stages.map((s) => (s === stage ? { ...s, ...change } : s)) });

  switch (action.type) {
    case 'resolve':
      need(line.problem, 'There is no problem on this piece.');
      return saveLine({ problem: undefined });
    case 'problem':
      need(action.text.trim(), 'Say what is wrong.');
      return saveLine({ problem: { text: action.text.trim(), stage: stage.stage, by: user.name, at } });
    case 'start':
      need(!line.problem, 'The problem on this piece must be cleared first.');
      need(!stage.startedAt, 'This job has already started.');
      return saveStage({ startedAt: at, by: user.name });
    case 'finish':
      need(!line.problem, 'The problem on this piece must be cleared first.');
      need(stage.startedAt, 'Start the job first.');
      return saveStage({ doneAt: at, by: user.name });
  }
}
