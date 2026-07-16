import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Wallet, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import api from '../api/client';
import { PageHeader, Card, Badge, EmptyState } from '../components/UI';
import { formatMoney, formatDate } from '../lib/format';

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [type, setType] = useState('');

  function load() {
    api.get('/payments', { params: { type: type || undefined } }).then(r => setPayments(r.data));
  }
  useEffect(load, [type]);

  async function remove(id) {
    if (!confirm('Delete this payment record? Invoice balance will be reverted.')) return;
    await api.delete(`/payments/${id}`);
    load();
  }

  const totalIn = payments.filter(p => p.type === 'in').reduce((s, p) => s + p.amount, 0);
  const totalOut = payments.filter(p => p.type === 'out').reduce((s, p) => s + p.amount, 0);

  return (
    <div>
      <PageHeader title="Payments" subtitle="All money received from customers and paid to suppliers." />

      <div className="px-4 md:px-8 grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <Card className="p-5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center"><ArrowDownCircle size={18} /></div>
          <div>
            <div className="text-xs font-semibold text-navy-400 uppercase">Total received</div>
            <div className="text-xl font-display font-800 text-navy-800 font-tnum">{formatMoney(totalIn)}</div>
          </div>
        </Card>
        <Card className="p-5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-danger-400/15 text-danger-500 flex items-center justify-center"><ArrowUpCircle size={18} /></div>
          <div>
            <div className="text-xs font-semibold text-navy-400 uppercase">Total paid out</div>
            <div className="text-xl font-display font-800 text-navy-800 font-tnum">{formatMoney(totalOut)}</div>
          </div>
        </Card>
      </div>

      <div className="px-4 md:px-8 mb-4">
        <select value={type} onChange={e => setType(e.target.value)} className="px-3 py-2 rounded-lg border border-navy-100 bg-white text-sm">
          <option value="">All payments</option>
          <option value="in">Received (in)</option>
          <option value="out">Paid (out)</option>
        </select>
      </div>

      <div className="px-4 md:px-8 pb-8">
        <Card className="overflow-hidden">
          {payments.length === 0 ? (
            <EmptyState icon={Wallet} title="No payments recorded" subtitle="Payments recorded against invoices will show up here." />
          ) : (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-navy-400 uppercase tracking-wide bg-navy-50/50">
                  <th className="py-3 px-5 font-semibold">Date</th>
                  <th className="py-3 px-5 font-semibold">Party</th>
                  <th className="py-3 px-5 font-semibold">Mode</th>
                  <th className="py-3 px-5 font-semibold">Direction</th>
                  <th className="py-3 px-5 font-semibold text-right">Amount</th>
                  <th className="py-3 px-5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map(p => (
                  <tr key={p.id} className="border-t border-navy-50 hover:bg-navy-50/30">
                    <td className="py-3 px-5 text-navy-400">{formatDate(p.payment_date)}</td>
                    <td className="py-3 px-5 text-navy-800 font-medium">{p.party_name || '—'}</td>
                    <td className="py-3 px-5 text-navy-600 capitalize">{p.mode}</td>
                    <td className="py-3 px-5">
                      <Badge className={p.type === 'in' ? 'bg-teal-50 text-teal-600' : 'bg-danger-400/15 text-danger-500'}>
                        {p.type === 'in' ? 'Received' : 'Paid out'}
                      </Badge>
                    </td>
                    <td className="py-3 px-5 text-right font-tnum font-medium">{formatMoney(p.amount)}</td>
                    <td className="py-3 px-5 text-right">
                      <button onClick={() => remove(p.id)} className="p-2 rounded-lg hover:bg-danger-400/10 text-danger-500"><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </Card>
      </div>
    </div>
  );
}
