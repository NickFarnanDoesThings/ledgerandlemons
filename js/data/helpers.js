// Small helpers used by chapter content files.
export const dr = (a, v) => ({ a, s: 'dr', v: Math.round(v) });
export const cr = (a, v) => ({ a, s: 'cr', v: Math.round(v) });
export const money = (n) => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString();
