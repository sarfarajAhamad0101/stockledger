import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { PageHeader, Card, Button, Input, Select } from '../components/UI';
import { formatMoney, todayISO } from '../lib/format';

function emptyLine() {
  return { key: Math.random().toString(36).slice(2), item_id: '', item_name: '', qty: 1, unit_price: 0, tax_rate: 0 };
}

export default function InvoiceForm({ type }) {
  const isSale = type === 'sale';
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [parties, setParties] = useState([]);
  const [partyId, setPartyId] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentMode, setPaymentMode] = useState('cash');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState([emptyLine()]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/items').then(r => setItems(r.data));
    api.get('/parties', { params: { type: isSale ? 'customer' : 'supplier' } }).then(r => setParties(r.data));
  }, []);

  function updateLine(key, patch) {
    setLines(ls => ls.map(l => l.key === key ? { ...l, ...patch } : l));
  }
  function pickItem(key, itemId) {
    const item = items.find(i => i.id === itemId);
    if (!item) return updateLine(key, { item_id: '', item_name: '' });
    updateLine(key, {
      item_id: item.id,
      item_name: item.name,
      unit_price: isSale ? item.sale_price : item.purchase_price,
      tax_rate: item.tax_rate,
    });
  }
  function addLine() { setLines(ls => [...ls, emptyLine()]); }
  function removeLine(key) { setLines(ls => ls.filter(l => l.key !== key)); }

  const subtotal = lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.unit_price) || 0), 0);
  const taxTotal = lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.unit_price) || 0) * (Number(l.tax_rate) || 0) / 100, 0);
  const total = Math.max(0, subtotal + taxTotal - (Number(discount) || 0));

  async function submit(e) {
    e.preventDefault();
    const validLines = lines.filter(l => l.item_name && Number(l.qty) > 0);
    if (validLines.length === 0) return alert('Add at least one item with a quantity.');
    setSaving(true);
    try {
      const payload = {
        type,
        party_id: partyId || null,
        invoice_date: invoiceDate,
        due_date: dueDate || null,
        discount: Number(discount) || 0,
        paid_amount: Number(paidAmount) || 0,
        payment_mode: paymentMode,
        notes,
        items: validLines.map(l => ({
          item_id: l.item_id || null,
          item_name: l.item_name,
          qty: Number(l.qty),
          unit_price: Number(l.unit_price),
          tax_rate: Number(l.tax_rate) || 0,
        })),
      };
      const r = await api.post('/invoices', payload);
      navigate(`/invoices/${r.data.id}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="px-4 md:px-8 pt-8">
        <Link to={isSale ? '/sales' : '/purchases'} className="inline-flex items-center gap-1 text-sm text-navy-400 hover:text-navy-800"><ArrowLeft size={14} /> Back</Link>
      </div>
      <PageHeader title={isSale ? 'New Sale Invoice' : 'New Purchase Bill'} subtitle={isSale ? 'Bill a customer and update stock automatically.' : 'Record a supplier bill and receive stock.'} />

      <form onSubmit={submit} className="px-4 md:px-8 pb-10 space-y-6">
        <Card className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <Select label={isSale ? 'Customer' : 'Supplier'} value={partyId} onChange={e => setPartyId(e.target.value)}>
              <option value="">Walk-in / one-time</option>
              {parties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
            <Input label="Invoice date" type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} required />
            <Input label="Due date (optional)" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
            <Input label="Notes" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional reference" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="font-display font-700 text-navy-800">Line Items</div>
            <Button type="button" variant="secondary" onClick={addLine}><Plus size={14} /> Add line</Button>
          </div>
          <div className="overflow-x-auto">
          <div className="space-y-3 min-w-[640px]">
            <div className="grid gap-3 text-xs font-semibold text-navy-400 uppercase" style={{ gridTemplateColumns: '2.2fr 0.8fr 1fr 0.7fr 1fr 40px' }}>
              <div>Item</div><div>Qty</div><div>Unit price</div><div>Tax %</div><div className="text-right">Amount</div><div></div>
            </div>
            {lines.map(line => {
              const amount = (Number(line.qty) || 0) * (Number(line.unit_price) || 0) * (1 + (Number(line.tax_rate) || 0) / 100);
              return (
                <div key={line.key} className="grid gap-3 items-center" style={{ gridTemplateColumns: '2.2fr 0.8fr 1fr 0.7fr 1fr 40px' }}>
                  <div className="space-y-1">
                    <select
                      value={line.item_id}
                      onChange={e => pickItem(line.key, e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-navy-100 text-sm bg-white"
                    >
                      <option value="">Custom item (not tracked in stock)</option>
                      {items.map(i => <option key={i.id} value={i.id}>{i.name} ({i.stock_qty} {i.unit} in stock)</option>)}
                    </select>
                    {!line.item_id && (
                      <input
                        placeholder="Type item name"
                        value={line.item_name}
                        onChange={e => updateLine(line.key, { item_name: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-navy-100 text-xs"
                      />
                    )}
                  </div>
                  <input type="number" step="0.01" value={line.qty} onChange={e => updateLine(line.key, { qty: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-navy-100 text-sm" />
                  <input type="number" step="0.01" value={line.unit_price} onChange={e => updateLine(line.key, { unit_price: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-navy-100 text-sm" />
                  <input type="number" step="0.01" value={line.tax_rate} onChange={e => updateLine(line.key, { tax_rate: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-navy-100 text-sm" />
                  <div className="text-right font-tnum text-sm font-medium text-navy-800">{formatMoney(amount)}</div>
                  <button type="button" onClick={() => removeLine(line.key)} className="p-2 rounded-lg hover:bg-danger-400/10 text-danger-500 justify-self-center"><Trash2 size={14} /></button>
                </div>
              );
            })}
            <div className="text-xs text-navy-400 pt-1">Tip: pick an existing item to auto-fill price, tax, and update stock automatically. Custom items skip stock tracking.</div>
          </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6 col-span-2">
            <div className="font-display font-700 text-navy-800 mb-4">Payment</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Amount paid now" type="number" step="0.01" value={paidAmount} onChange={e => setPaidAmount(e.target.value)} />
              <Select label="Payment mode" value={paymentMode} onChange={e => setPaymentMode(e.target.value)}>
                <option value="cash">Cash</option>
                <option value="bank">Bank transfer</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="cheque">Cheque</option>
              </Select>
            </div>
          </Card>
          <Card className="p-6">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-navy-500"><span>Subtotal</span><span className="font-tnum">{formatMoney(subtotal)}</span></div>
              <div className="flex justify-between text-navy-500"><span>Tax</span><span className="font-tnum">{formatMoney(taxTotal)}</span></div>
              <div className="flex justify-between items-center text-navy-500">
                <span>Discount</span>
                <input type="number" step="0.01" value={discount} onChange={e => setDiscount(e.target.value)} className="w-24 px-2 py-1 rounded border border-navy-100 text-right font-tnum" />
              </div>
              <div className="flex justify-between font-display font-800 text-navy-800 text-lg pt-2 border-t border-navy-50"><span>Total</span><span className="font-tnum">{formatMoney(total)}</span></div>
            </div>
          </Card>
        </div>

        <div className="flex justify-end gap-3">
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : `Save ${isSale ? 'Invoice' : 'Bill'}`}</Button>
        </div>
      </form>
    </div>
  );
}
