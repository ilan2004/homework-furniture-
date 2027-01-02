import type { Order, Quote, Role, State, User } from './types.ts';

/**
 * What each role may do. Screens read this to decide what to show, and
 * actions.ts checks it again before changing anything.
 *
 * The phone is not a security boundary. ERPNext enforces the same table in
 * homework_furniture/mobile/roles.py; change both together.
 */
export type Permission =
  | 'seeMoney'
  | 'seeContact'
  | 'seeAllOrders'
  | 'quote'
  | 'takePayment'
  | 'planWork'
  | 'doWork'
  | 'scheduleDelivery'
  | 'deliver';

const PERMISSIONS: Record<Role, readonly Permission[]> = {
  owner: ['seeMoney', 'seeContact', 'seeAllOrders', 'quote', 'takePayment', 'planWork', 'scheduleDelivery'],
  sales: ['seeMoney', 'seeContact', 'quote', 'takePayment'],
  production: ['seeAllOrders', 'planWork', 'doWork', 'scheduleDelivery'],
  worker: ['doWork'],
  delivery: ['seeMoney', 'seeContact', 'takePayment', 'deliver'],
};

export const ROLE_INFO: Record<Role, { title: string; job: string }> = {
  owner: { title: 'Owner', job: 'Late orders, dues and every showroom' },
  sales: { title: 'Showroom sales', job: 'Quotations, orders and collections' },
  production: { title: 'Production manager', job: 'Plan the floor, clear problems, book trucks' },
  worker: { title: 'Workshop', job: 'The next piece at your own stage' },
  delivery: { title: 'Delivery crew', job: "Today's drops, balance, photo and signature" },
};

export type TabName = 'index' | 'orders' | 'quotes' | 'floor' | 'me';

const TABS: Record<Role, readonly TabName[]> = {
  owner: ['index', 'orders', 'floor', 'me'],
  sales: ['index', 'orders', 'quotes', 'me'],
  production: ['index', 'orders', 'floor', 'me'],
  worker: ['index', 'me'],
  delivery: ['index', 'me'],
};

export const can = (user: User, permission: Permission) => PERMISSIONS[user.role].includes(permission);
export const tabsFor = (user: User) => TABS[user.role];

export function canSeeOrder(user: User, order: Order): boolean {
  if (can(user, 'seeAllOrders')) return true;
  if (user.role === 'sales') return order.showroom === user.showroom;
  if (user.role === 'worker') return order.lines.some((l) => l.released && l.stages.some((s) => s.stage === user.stage));
  return order.delivery?.crewId === user.id;
}

/** Orders this person may see, with the fields they may not see taken out. */
export function visibleOrders(state: State, user: User): Order[] {
  return state.orders
    .filter((o) => canSeeOrder(user, o))
    .map((o) => {
      const copy = { ...o };
      if (!can(user, 'seeMoney')) {
        delete copy.total;
        delete copy.payments;
        delete copy.paid;
      }
      if (!can(user, 'seeContact')) {
        copy.phone = '';
        copy.address = '';
      }
      return copy;
    });
}

export function visibleQuotes(state: State, user: User): Quote[] {
  if (!can(user, 'quote')) return [];
  return state.quotes.filter((q) => can(user, 'seeAllOrders') || q.showroom === user.showroom);
}
