export function formatPrice(n) {
  const num = Number(n) || 0;
  return 'Rs ' + num.toLocaleString('en-US');
}

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
