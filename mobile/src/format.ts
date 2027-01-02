import { day, daysBetween } from './domain/rules.ts';
import { dueIn, type Lang } from './i18n.ts';
import { rupees } from './money.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export { rupees };

/** ₹6.15 L for headline figures. */
export const lakhs = (n: number) => (n >= 100000 ? `₹${(n / 100000).toFixed(2)} L` : rupees(n));

export function shortDate(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

export const dueText = (today: string, promised: string, lang: Lang = 'en') => dueIn(lang, daysBetween(today, promised));

export function clock(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

export const where = (o: { address: string; city: string; pincode?: string }) => [o.address, o.city, o.pincode].filter(Boolean).join(', ');

/** Number as WhatsApp wants it: country code and digits only. */
export function whatsapp(phone: string): string {
  const digits = phone.replace(/\D/g, '').replace(/^0+(?=\d{10}$)/, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

/** Where a moment stands from today: "Today, 4:10 pm", "28 Dec". */
export function moment(iso: string, today: string): string {
  if (iso.length === 10) return iso === today ? 'Today' : shortDate(iso);
  const on = day(new Date(iso));
  const time = clock(iso);
  return time === '12:00 am' ? (on === today ? 'Today' : shortDate(on)) : `${on === today ? 'Today' : shortDate(on)}, ${time}`;
}

/** Hours and minutes since a start, as on a stopwatch. */
export function lasted(iso: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

export const pieces = (lines: { qty: number; item: string }[]) => lines.map((l) => (l.qty > 1 ? `${l.qty} × ${l.item}` : l.item)).join(', ');
