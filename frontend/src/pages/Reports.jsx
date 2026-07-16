import { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import api from '../api/client';
import { PageHeader, Card, Input, Badge, EmptyState } from '../components/UI';
import { formatMoney, formatDate, statusColor, todayISO } from '../lib/format';

const TABS = [
  { key: 'sales', label: 'Sales Report' },
  { key: 'purchases', label: 'Purchase Report' },
  { key: 'stock', label: 'Stock Report' },
];

export default function Reports() {
  const [tab, setTab] = useState('sales');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [salesData, setSalesData] = useState(null);
  const [purchaseData, setPurchaseData] = useState(null);
  const [stockData, setStockData] = useState(null);

  useEffect(() => {
    if (tab === 'sales') api.get('/dashboard/reports/sales', { params: { from: from || undefined, to: to || undefined } }).then(r => setSalesData(r.data));
    if (tab === 'purchases') api.get('/dashboard/reports/purchases', { params: { from: from || undefined, to: to || undefined } }).then(r => setPurchaseData(r.data));
    if (tab === 'stock') api.get('/dashboard/reports/stock').then(r => setStockData(r.data));
  }, [tab, from, to]);

  return (
    <div>
      <PageHeader title="Reports" subtitle="Sales, purchase and stock summaries for your business." />

      <div className="px-4 md:px-8 mb-4 flex items-center justify-between">
        <div className="flex gap-2">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === t.key ? 'bg-navy-800 text-white' : 'bg-white text-navy-600 border border-navy-100 hover:bg-navy-50'}`}>
              {t.label}
            </button>
          ))}
        </div>
        {tab !== 'stock' && (
          <div className="flex gap-2 items-end">
            <Input label="From" type="date" value={from} onChange={e => setFrom(e.target.value)} />
            <Input label="To" type="date" value={to} onChange={e => setTo(e.target.value)} />
          </div>
        )}
      </div>

      <div className="px-4 md:px-8 pb-8">
        <Card className="overflow-hidden">
          {tab === 'sales' && salesData && (
            salesData.rows.length === 0 ? <EmptyState icon={BarChart3} title="No sales in this range" /> : (
              <>
                <div className="flex justify-end gap-8 px-5 pt-4 text-sm">
                  <div>Total: <span className="font-semibold font-tnum">{formatMoney(salesData.totals.total)}</span></div>
                  <div>Collected: <span className="font-semibold font-tnum text-teal-600">{formatMoney(salesData.totals.paid)}</span></div>
                </div>
                <ReportTable rows={salesData.rows} />
              </>
            )
          )}
          {tab === 'purchases' && purchaseData && (
            purchaseData.rows.length === 0 ? <EmptyState icon={BarChart3} title="No purchases in this range" /> : (
              <>
                <div className="flex justify-end gap-8 px-5 pt-4 text-sm">
                  <div>Total: <span className="font-semibold font-tnum">{formatMoney(purchaseData.totals.total)}</span></div>
                  <div>Paid: <span className="font-semibold font-tnum text-teal-600">{formatMoney(purchaseData.totals.paid)}</span></div>
                </div>
                <ReportTable rows={purchaseData.rows} />
              </>
            )
          )}
          {tab === 'stock' && stockData && (
            stockData.length === 0 ? <EmptyState icon={BarChart3} title="No items yet" /> : (
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-navy-400 uppercase tracking-wide bg-navy-50/50">
                    <th className="py-3 px-5 font-semibold">Item</th>
                    <th className="py-3 px-5 font-semibold">Category</th>
                    <th className="py-3 px-5 font-semibold text-right">Stock</th>
                    <th className="py-3 px-5 font-semibold text-right">Purchase value</th>
                    <th className="py-3 px-5 font-semibold text-right">Sale value</th>
                  </tr>
                </thead>
                <tbody>
                  {stockData.map(i => (
                    <tr key={i.id} className="border-t border-navy-50">
                      <td className="py-3 px-5 font-medium text-navy-800">{i.name}</td>
                      <td className="py-3 px-5 text-navy-500">{i.category_name || '—'}</td>
                      <td className="py-3 px-5 text-right font-tnum">
                        <Badge className={i.stock_qty <= i.low_stock_alert ? 'bg-danger-400/15 text-danger-500' : 'bg-teal-50 text-teal-600'}>{i.stock_qty} {i.unit}</Badge>
                      </td>
                      <td className="py-3 px-5 text-right font-tnum">{formatMoney(i.stock_qty * i.purchase_price)}</td>
                      <td className="py-3 px-5 text-right font-tnum">{formatMoney(i.stock_qty * i.sale_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )
          )}
        </Card>
      </div>
    </div>
  );
}

function ReportTable({ rows }) {
  return (
    <div className="overflow-x-auto">
    <table className="w-full text-sm mt-2">
      <thead>
        <tr className="text-left text-xs text-navy-400 uppercase tracking-wide border-b border-navy-50">
          <th className="py-3 px-5 font-semibold">Invoice</th>
          <th className="py-3 px-5 font-semibold">Party</th>
          <th className="py-3 px-5 font-semibold">Date</th>
          <th className="py-3 px-5 font-semibold text-right">Total</th>
          <th className="py-3 px-5 font-semibold text-right">Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(r => (
          <tr key={r.id} className="border-b border-navy-50/70 last:border-0">
            <td className="py-2.5 px-5 font-medium text-navy-800">{r.invoice_no}</td>
            <td className="py-2.5 px-5 text-navy-600">{r.party_name || '—'}</td>
            <td className="py-2.5 px-5 text-navy-400">{formatDate(r.invoice_date)}</td>
            <td className="py-2.5 px-5 text-right font-tnum">{formatMoney(r.total)}</td>
            <td className="py-2.5 px-5 text-right"><Badge className={statusColor(r.status)}>{r.status}</Badge></td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  );
}
