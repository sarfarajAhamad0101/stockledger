export function formatMoney(value, currency = '₹') {
  const n = Number(value || 0);
  return `${currency}${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function statusColor(status) {
  switch (status) {
    case 'paid': return 'bg-teal-50 text-teal-600';
    case 'partial': return 'bg-clay-400/15 text-clay-500';
    default: return 'bg-danger-400/15 text-danger-500';
  }
}
