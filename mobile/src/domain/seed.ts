import type { Kind, Line, Order, Spec, State, User } from './types.ts';
import { day, GST, stagesFor } from './rules.ts';
import { DEMO_CATALOG } from './catalog.ts';

/** Invented people, one or two per role. Real people sign in with their ERPNext login. */
export const USERS: User[] = [
  { id: 'owner', name: 'Haris', role: 'owner' },
  { id: 'sales-kochi', name: 'Faisal', role: 'sales', showroom: 'Kochi' },
  { id: 'sales-calicut', name: 'Anjali', role: 'sales', showroom: 'Calicut' },
  { id: 'production', name: 'Meera', role: 'production' },
  { id: 'upholstery', name: 'Biju', role: 'worker', stage: 'Upholstery' },
  { id: 'polishing', name: 'Ramesh', role: 'worker', stage: 'Polishing' },
  { id: 'crew-1', name: 'Salim', role: 'delivery' },
];

const withGst = (n: number) => Math.round(n * (1 + GST));
const product = (name: string) => DEMO_CATALOG.products.find((p) => p.name === name)!;
// 00000 numbers cannot be dialled, so a demo tap never rings a real person.
const phone = (n: number) => `+91 00000 0000${n}`;

/** Demo orders follow homework_furniture/demo.py, with three more so every role has work today. */
export function seed(now: Date): State {
  const at = (ago: number, hour = 10) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago, hour).toISOString();

  const line = (id: string, item: string, done: number | null, spec: Omit<Spec, 'wood'>, qty = 1): Line => {
    const kind: Kind = product(item).kind;
    return {
      id,
      item,
      kind,
      qty,
      spec: { wood: 'Solid ash wood', ...spec },
      released: done !== null,
      stages: stagesFor(kind).map((stage, i) =>
        done !== null && i < done
          ? { stage, startedAt: at(done - i + 1, 9), doneAt: at(done - i + 1, 15), by: 'Workshop' }
          : { stage },
      ),
    };
  };
  const order = (
    o: Omit<Order, 'id' | 'placed' | 'promised' | 'total' | 'payments' | 'lines'>,
    n: number,
    dueIn: number,
    paidPercent: number,
    lines: Line[],
    discount = 0,
  ): Order => {
    const net = lines.reduce((sum, l) => sum + product(l.item).price * l.qty, 0) * (1 - discount / 100);
    const total = withGst(net);
    return {
      ...o,
      id: `SAL-ORD-${now.getFullYear()}-0000${n}`,
      placed: day(now, n * 4 - 40),
      promised: day(now, dueIn),
      total,
      payments: [{ amount: Math.round((total * paidPercent) / 100), method: 'UPI', by: 'Showroom', at: at(40 - n * 4) }],
      lines,
    };
  };

  return {
    orders: [
      order(
        { customer: 'Rahul Nair', phone: phone(2), address: 'Flat 7B, demo address, Kadavanthra', city: 'Kochi', showroom: 'Kochi' },
        2, -5, 50,
        [line('2-1', 'Eleanor Sofa', 3, { polish: 'Walnut matt', fabric: 'Olive linen', size: '3 seater', note: 'Lift is narrow. Legs to be fitted at site.' })],
      ),
      order(
        { customer: 'Joseph Family', phone: phone(3), address: 'Demo address, Punkunnam', city: 'Thrissur', showroom: 'Kochi' },
        3, 4, 40,
        [
          line('3-1', 'Dia Bedcot', 2, { polish: 'Natural matt', size: '6.5 x 6 ft' }),
          line('3-2', 'Paloma Bedside Table', null, { polish: 'Natural matt', size: 'Standard' }, 2),
        ],
      ),
      order(
        { customer: 'Kavya Rao', phone: phone(4), address: 'Demo address, Indiranagar', city: 'Bengaluru', showroom: 'Bangalore' },
        4, 3, 50,
        [line('4-1', 'Vana Dining Table', 4, { polish: 'Teak tone satin', size: '6 seater' })],
      ),
      order(
        { customer: 'Lakeview Resort', phone: phone(5), address: 'Demo address, Vythiri', city: 'Wayanad', showroom: 'Calicut', onAccount: true },
        5, 25, 30,
        [line('5-1', 'Lira Dining Chair', 1, { polish: 'Dark walnut', fabric: 'Rust contract fabric', size: 'Standard' }, 24)],
        12,
      ),
      order(
        { customer: 'Fathima Salam', phone: phone(6), address: 'Demo address, Mavoor Road', city: 'Kozhikode', showroom: 'Calicut' },
        6, 9, 50,
        [line('6-1', 'Ektha Sofa', 3, { polish: 'Natural bleached matt', fabric: 'Cream woven', size: '3 seater', note: 'Use one fabric lot for the whole sofa.' })],
      ),
      order(
        { customer: 'Thomas Kurian', phone: phone(7), address: 'Demo address, 2nd floor, no lift, Beypore Road', city: 'Kozhikode', showroom: 'Calicut', delivery: { date: day(now), crewId: 'crew-1' } },
        7, 1, 60,
        [line('7-1', 'Lira Dining Chair', 5, { polish: 'Natural matt', fabric: 'Slate wool', size: 'Standard' }, 4)],
      ),
      order(
        { customer: 'Nisha Varghese', phone: phone(8), address: 'Demo address, Ramanattukara', city: 'Kozhikode', showroom: 'Calicut', delivery: { date: day(now), crewId: 'crew-1' } },
        8, 2, 100,
        [line('8-1', 'Lento Center Table', 4, { polish: 'Dark walnut', size: 'Standard' })],
      ),
    ],
    quotes: [
      {
        id: `SAL-QTN-${now.getFullYear()}-00006`,
        customer: 'Arun Thomas',
        phone: phone(9),
        address: 'Demo address, Edappally',
        city: 'Kochi',
        showroom: 'Kochi',
        date: day(now, -2),
        lines: [
          { item: 'Eleanor Sofa', kind: 'sofa', qty: 1, spec: { wood: 'Solid ash wood', polish: 'Natural matt', fabric: 'Slate wool', size: '4 seater' } },
          { item: 'Lento Center Table', kind: 'small', qty: 1, spec: { wood: 'Solid ash wood', polish: 'Natural matt', size: 'Standard' } },
        ],
        total: withGst(product('Eleanor Sofa').price + product('Lento Center Table').price),
      },
    ],
  };
}
