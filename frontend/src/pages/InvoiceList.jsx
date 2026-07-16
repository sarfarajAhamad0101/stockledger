import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileText, ShoppingCart, Trash2, Eye } from 'lucide-react';
import api from '../api/client';
import { PageHeader, Card, Button, Badge, EmptyState } from '../components/UI';
import { formatMoney, formatDate, statusColor } from '../lib/format';

export default function InvoiceList({ type }) {
  const [invoices, setInvoices] = useState([]);
  const [status, setStatus] = useState('');
  const isSale = type === 'sale';

  function load() {
    api.get('/invoices', { params: { type, status: status || undefined } }).then(r => setInvoices(r.data));
  }
  useEffect(load, [status]);

  async function remove(id) {
    if (!confirm('Delete this invoice? Stock changes will be reversed.')) return;
    await api.delete(`/invoices/${id}`);
    load();
  }

  const totalAmount = invoices.reduce((s, i) => s + i.total, 0);
  const totalDue = invoices.reduce((s, i) => s + (i.total - i.paid_amount), 0);

  return (
    <div>
      <PageHeader
        title={isSale ? 'Sale Invoices' : 'Purchase Bills'}
        subtitle={isSale ? 'Bill your customers and track receivables.' : 'Record supplier bills and track payables.'}
        action={<Link to={`/${isSale ? 'sales' : 'purchases'}/new`}><Button><Plus size={16} /> {isSale ? 'New Sale' : 'New Purchase'}</Button></Link>}
      />
      <div className="px-4 md:px-8 mb-4 flex items-center gap-4">
        <select value={status} onChange={e => setStatus(e.target.value)} className="px-3 py-2 rounded-lg border border-navy-100 bg-white text-sm">
          <option value="">All statuses</option>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="unpaid">Unpaid</option>
        </select>
        <div className="text-sm text-navy-400">
          Total: <span className="font-semibold text-navy-800 font-tnum">{formatMoney(totalAmount)}</span>
          {'  '}· {isSale ? 'Receivable' : 'Payable'}: <span className="font-semibold text-clay-500 font-tnum">{formatMoney(totalDue)}</span>
        </div>
      </div>

      <div className="px-4 md:px-8 pb-8">
        <Card className="overflow-hidden">
          {invoices.length === 0 ? (
            <EmptyState
              icon={isSale ? FileText : ShoppingCart}
              title={`No ${isSale ? 'sale invoices' : 'purchase bills'} yet`}
              subtitle={`Create your first ${isSale ? 'sale invoice' : 'purchase bill'} to start tracking stock and payments.`}
              action={<Link to={`/${isSale ? 'sales' : 'purchases'}/new`}><Button><Plus size={16}/>{isSale ? 'New Sale' : 'New Purchase'}</Button></Link>}
            />
          ) : (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-navy-400 uppercase tracking-wide bg-navy-50/50">
                  <th className="py-3 px-5 font-semibold">Invoice #</th>
                  <th className="py-3 px-5 font-semibold">Party</th>
                  <th className="py-3 px-5 font-semibold">Date</th>
                  <th className="py-3 px-5 font-semibold text-right">Total</th>
                  <th className="py-3 px-5 font-semibold text-right">Paid</th>
                  <th className="py-3 px-5 font-semibold text-right">Status</th>
                  <th className="py-3 px-5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map(inv => (
                  <tr key={inv.id} className="border-t border-navy-50 hover:bg-navy-50/30">
                    <td className="py-3 px-5 font-medium text-navy-800">{inv.invoice_no}</td>
                    <td className="py-3 px-5 text-navy-600">{inv.party_name || '—'}</td>
                    <td className="py-3 px-5 text-navy-400">{formatDate(inv.invoice_date)}</td>
                    <td className="py-3 px-5 text-right font-tnum">{formatMoney(inv.total)}</td>
                    <td className="py-3 px-5 text-right font-tnum text-navy-400">{formatMoney(inv.paid_amount)}</td>
                    <td className="py-3 px-5 text-right"><Badge className={statusColor(inv.status)}>{inv.status}</Badge></td>
                    <td className="py-3 px-5">
                      <div className="flex items-center justify-end gap-1">
                        <Link to={`/invoices/${inv.id}`} className="p-2 rounded-lg hover:bg-navy-50 text-navy-500"><Eye size={15} /></Link>
                        <button onClick={() => remove(inv.id)} className="p-2 rounded-lg hover:bg-danger-400/10 text-danger-500"><Trash2 size={15} /></button>
                      </div>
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
