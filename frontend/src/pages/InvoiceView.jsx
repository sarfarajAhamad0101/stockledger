import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Printer, Wallet } from 'lucide-react';
import api from '../api/client';
import { PageHeader, Card, Button, Badge, Modal, Input, Select } from '../components/UI';
import { formatMoney, formatDate, statusColor, todayISO } from '../lib/format';

export default function InvoiceView() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [company, setCompany] = useState(null);
  const [payModal, setPayModal] = useState(false);

  function load() {
    api.get(`/invoices/${id}`).then(r => setInvoice(r.data));
    api.get('/company').then(r => setCompany(r.data));
  }
  useEffect(load, [id]);

  async function submitPayment(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    await api.post('/payments', {
      invoice_id: id,
      party_id: invoice.party_id,
      type: invoice.type === 'sale' ? 'in' : 'out',
      amount: Number(fd.get('amount')),
      mode: fd.get('mode'),
      payment_date: fd.get('payment_date'),
      notes: fd.get('notes'),
    });
    setPayModal(false);
    load();
  }

  if (!invoice) return <div className="p-8 text-navy-400">Loading…</div>;
  const isSale = invoice.type === 'sale';
  const balanceDue = invoice.total - invoice.paid_amount;

  return (
    <div>
      <div className="px-4 md:px-8 pt-8 flex items-center justify-between print:hidden">
        <Link to={isSale ? '/sales' : '/purchases'} className="inline-flex items-center gap-1 text-sm text-navy-400 hover:text-navy-800"><ArrowLeft size={14} /> Back</Link>
        <div className="flex gap-2">
          {balanceDue > 0 && <Button variant="secondary" onClick={() => setPayModal(true)}><Wallet size={15} /> Record payment</Button>}
          <Button variant="secondary" onClick={() => window.print()}><Printer size={15} /> Print</Button>
        </div>
      </div>

      <div className="px-4 md:px-8 py-8 max-w-3xl">
        <Card className="p-10 print:shadow-none print:border-0">
          <div className="flex items-start justify-between mb-8">
            <div>
              <div className="font-display font-800 text-xl text-navy-800">{company?.name}</div>
              <div className="text-xs text-navy-400 mt-1 whitespace-pre-line">{company?.address}</div>
              {company?.gstin && <div className="text-xs text-navy-400">GSTIN: {company.gstin}</div>}
            </div>
            <div className="text-right">
              <div className="font-display font-800 text-lg text-teal-600 uppercase">{isSale ? 'Tax Invoice' : 'Purchase Bill'}</div>
              <div className="text-sm text-navy-800 font-semibold mt-1">{invoice.invoice_no}</div>
              <Badge className={`${statusColor(invoice.status)} mt-2`}>{invoice.status}</Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8 text-sm">
            <div>
              <div className="text-xs text-navy-400 uppercase font-semibold mb-1">{isSale ? 'Billed to' : 'Billed from'}</div>
              <div className="font-semibold text-navy-800">{invoice.party_name || 'Walk-in / one-time'}</div>
              {invoice.party_phone && <div className="text-navy-500">{invoice.party_phone}</div>}
              {invoice.party_gstin && <div className="text-navy-500">GSTIN: {invoice.party_gstin}</div>}
              {invoice.party_address && <div className="text-navy-500">{invoice.party_address}</div>}
            </div>
            <div className="text-right">
              <div className="text-xs text-navy-400 uppercase font-semibold mb-1">Invoice date</div>
              <div className="text-navy-800">{formatDate(invoice.invoice_date)}</div>
              {invoice.due_date && <><div className="text-xs text-navy-400 uppercase font-semibold mb-1 mt-2">Due date</div><div className="text-navy-800">{formatDate(invoice.due_date)}</div></>}
            </div>
          </div>

          <table className="w-full text-sm mb-6">
            <thead>
              <tr className="text-left text-xs text-navy-400 uppercase border-b-2 border-navy-100">
                <th className="py-2">Item</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Price</th>
                <th className="py-2 text-right">Tax</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map(it => (
                <tr key={it.id} className="border-b border-navy-50">
                  <td className="py-2.5 text-navy-800">{it.item_name}</td>
                  <td className="py-2.5 text-right font-tnum">{it.qty}</td>
                  <td className="py-2.5 text-right font-tnum">{formatMoney(it.unit_price)}</td>
                  <td className="py-2.5 text-right font-tnum">{it.tax_rate}%</td>
                  <td className="py-2.5 text-right font-tnum">{formatMoney(it.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 space-y-1.5 text-sm">
              <div className="flex justify-between text-navy-500"><span>Subtotal</span><span className="font-tnum">{formatMoney(invoice.subtotal)}</span></div>
              <div className="flex justify-between text-navy-500"><span>Tax</span><span className="font-tnum">{formatMoney(invoice.tax_total)}</span></div>
              {invoice.discount > 0 && <div className="flex justify-between text-navy-500"><span>Discount</span><span className="font-tnum">-{formatMoney(invoice.discount)}</span></div>}
              <div className="flex justify-between font-display font-800 text-navy-800 text-base pt-1.5 border-t border-navy-100"><span>Total</span><span className="font-tnum">{formatMoney(invoice.total)}</span></div>
              <div className="flex justify-between text-teal-600"><span>Paid</span><span className="font-tnum">{formatMoney(invoice.paid_amount)}</span></div>
              <div className="flex justify-between font-semibold text-danger-500"><span>Balance due</span><span className="font-tnum">{formatMoney(balanceDue)}</span></div>
            </div>
          </div>

          {invoice.notes && <div className="mt-8 text-xs text-navy-400 border-t border-navy-50 pt-4">Notes: {invoice.notes}</div>}
        </Card>

        {invoice.payments?.length > 0 && (
          <Card className="p-6 mt-6 print:hidden">
            <div className="font-display font-700 text-navy-800 mb-3">Payment history</div>
            <div className="space-y-2 text-sm">
              {invoice.payments.map(p => (
                <div key={p.id} className="flex justify-between">
                  <span className="text-navy-500">{formatDate(p.payment_date)} · {p.mode}</span>
                  <span className="font-tnum font-medium text-navy-800">{formatMoney(p.amount)}</span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      <Modal open={payModal} onClose={() => setPayModal(false)} title="Record Payment" width="max-w-sm">
        <form onSubmit={submitPayment} className="space-y-4">
          <Input label={`Amount (balance due ${formatMoney(balanceDue)})`} name="amount" type="number" step="0.01" max={balanceDue} defaultValue={balanceDue} required />
          <Select label="Mode" name="mode" defaultValue="cash">
            <option value="cash">Cash</option>
            <option value="bank">Bank transfer</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="cheque">Cheque</option>
          </Select>
          <Input label="Date" name="payment_date" type="date" defaultValue={todayISO()} required />
          <Input label="Notes" name="notes" placeholder="Optional" />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setPayModal(false)}>Cancel</Button>
            <Button type="submit">Record payment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
