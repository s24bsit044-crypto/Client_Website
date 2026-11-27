// Change the currency label here (e.g. '$', 'AED ', 'Rs ').
export const money = (n) => 'Rs ' + Number(n || 0).toLocaleString('en-US');
export const digits = (s) => String(s || '').replace(/\D/g, '');
