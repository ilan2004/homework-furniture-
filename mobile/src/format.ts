import { daysBetween } from './domain/rules.ts';
import { dueIn, type Lang } from './i18n.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** ₹1,54,793 — Indian grouping, without relying on the phone's locale data. */
export function rupees(n: number): string {
  const s = String(Math.round(n));
  return '₹' + (s.length <= 3 ? s : s.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ',') + ',' + s.slice(-3));
}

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
