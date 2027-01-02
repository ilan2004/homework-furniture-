/** ₹1,54,793 — Indian grouping, without relying on the phone's locale data. */
export function rupees(n: number): string {
  const s = String(Math.round(n));
  return '₹' + (s.length <= 3 ? s : s.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ',') + ',' + s.slice(-3));
}
