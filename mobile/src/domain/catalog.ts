import type { Kind } from './types.ts';

/** Names and pre-tax list prices from homeworkliving.in, 22 Dec 2026. */
export const PRODUCTS: { name: string; price: number; kind: Kind }[] = [
  { name: 'Ektha Sofa', price: 154793, kind: 'sofa' },
  { name: 'Eleanor Sofa', price: 113057, kind: 'sofa' },
  { name: 'Dia Bedcot', price: 105207, kind: 'bed' },
  { name: 'Vana Dining Table', price: 78875, kind: 'table' },
  { name: 'Lira Dining Chair', price: 22404, kind: 'chair' },
  { name: 'Paloma Bedside Table', price: 25400, kind: 'small' },
  { name: 'Lento Center Table', price: 13500, kind: 'small' },
];

/** Invented range for the demo. Replace with the real swatch book. */
export const FABRICS: Record<string, string> = {
  'Cream woven': '#DDD3BF',
  'Olive linen': '#7B7F55',
  'Rust contract fabric': '#A4472A',
  'Slate wool': '#5C6770',
  'Ink velvet': '#2F3A4A',
};
export const POLISHES: Record<string, string> = {
  'Natural matt': '#C99B63',
  'Natural bleached matt': '#DCC097',
  'Teak tone satin': '#A86B35',
  'Walnut matt': '#6F4A2F',
  'Dark walnut': '#46301F',
};
export const SIZES: Record<Kind, string[]> = {
  sofa: ['2 seater', '3 seater', '4 seater'],
  bed: ['6.5 x 5 ft', '6.5 x 6 ft'],
  table: ['4 seater', '6 seater', '8 seater'],
  chair: ['Standard'],
  small: ['Standard'],
};
