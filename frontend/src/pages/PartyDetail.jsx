import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../api/client';
import { PageHeader, Card, Badge, EmptyState } from '../components/UI';
import { formatMoney, formatDate, statusColor } from '../lib/format';

export default function PartyDetail() {
  const { id } = useParams();
  const [party, setParty] = useState(null);
  const [ledger, setLedger] = useState({ invoices: [], payments: [] });

  useEffect(() => {
    api.get(`/parties/${id}`).then(r => setParty(r.data));
    api.get(`/parties/${id}/ledger`).then(r => setLedger(r.data));
  }, [id]);

  if (!party) return <div className="p-8 text-navy-400">Loading…</div>;

  const timeline = [
    ...ledger.invoices.map(i => ({ kind: 'invoice', date: i.invoice_date, ...i })),
    ...ledger.payments.map(p => ({ kind: 'payment', date: p.payment_date, ...p })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div>
      <div className="px-4 md:px-8 pt-8">
        <Link to="/parties" className="inline-flex items-center gap-1 text-sm text-navy-400 hover:text-navy-800"><ArrowLeft size={14} /> Back to parties</Link>
      </div>
      <PageHeader title={party.name} subtitle={`${party.phone || 'No phone'} ${party.gstin ? '· GSTIN ' + party.gstin : ''}`} />

      <div className="px-4 md:px-8 pb-8">
        <Card className="p-6 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 text-sm">
            <div><div className="text-navy-400 text-xs">Type</div><div className="font-semibold text-navy-800 capitalize mt-1">{party.type}</div></div>
            <div><div className="text-navy-400 text-xs">Address</div><div className="font-semibold text-navy-800 mt-1">{party.address || '—'}</div></div>
            <div><div className="text-navy-400 text-xs">Opening balance</div><div className="font-semibold text-navy-800 mt-1 font-tnum">{formatMoney(party.opening_balance)}</div></div>
            <div><div className="text-navy-400 text-xs">Email</div><div className="font-semibold text-navy-800 mt-1">{party.email || '—'}</div></div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="font-display font-700 text-navy-800 mb-4">Transaction Ledger</div>
          {timeline.length === 0 ? (
            <EmptyState title="No transactions yet" subtitle="Invoices and payments for this party will appear here." />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-navy-400 uppercase tracking-wide border-b border-navy-50">
                  <th className="py-2 font-semibold">Date</th>
                  <th className="py-2 font-semibold">Description</th>
                  <th className="py-2 font-semibold text-right">Amount</th>
                  <th className="py-2 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {timeline.map(t => (
                  <tr key={t.kind + t.id} className="border-b border-navy-50/70 last:border-0">
                    <td className="py-2.5 text-navy-400">{formatDate(t.date)}</td>
                    <td className="py-2.5 text-navy-800">
                      {t.kind === 'invoice' ? (
                        <>
                          <span className="font-medium capitalize">{t.type} invoice</span> — {t.invoice_no}
                        </>
                      ) : (
                        <span className="font-medium">{t.type === 'in' ? 'Payment received' : 'Payment made'} ({t.mode})</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-tnum">{formatMoney(t.kind === 'invoice' ? t.total : t.amount)}</td>
                    <td className="py-2.5 text-right">
                      {t.kind === 'invoice' ? <Badge className={statusColor(t.status)}>{t.status}</Badge> : <Badge className="bg-navy-50 text-navy-600">{t.type === 'in' ? 'received' : 'paid'}</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
