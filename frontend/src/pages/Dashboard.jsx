import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from 'recharts';
import { TrendingUp, TrendingDown, Wallet, PackageX, ArrowUpRight } from 'lucide-react';
import api from '../api/client';
import { PageHeader, Card, Badge, EmptyState } from '../components/UI';
import { formatMoney, formatDate, statusColor } from '../lib/format';

function StatCard({ label, value, icon: Icon, tone, sub }) {
  const tones = {
    teal: 'bg-teal-50 text-teal-600',
    clay: 'bg-clay-400/15 text-clay-500',
    danger: 'bg-danger-400/15 text-danger-500',
    navy: 'bg-navy-50 text-navy-600',
  };
  return (
    <Card className="p-5 flex items-start justify-between">
      <div>
        <div className="text-xs font-semibold text-navy-400 uppercase tracking-wide">{label}</div>
        <div className="text-2xl font-display font-800 text-navy-800 mt-2 font-tnum">{value}</div>
        {sub && <div className="text-xs text-navy-400 mt-1">{sub}</div>}
      </div>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tones[tone]}`}>
        <Icon size={18} />
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [company, setCompany] = useState(null);

  useEffect(() => {
    api.get('/dashboard/summary').then(r => setData(r.data));
    api.get('/company').then(r => setCompany(r.data));
  }, []);

  if (!data) return <div className="p-8 text-navy-400">Loading dashboard…</div>;

  const currency = company?.currency || '₹';
  const chartData = data.salesLast7Days.map(d => ({ ...d, label: formatDate(d.date).split(' ').slice(0,2).join(' ') }));

  return (
    <div>
      <PageHeader
        title={`Welcome back${company?.name ? ', ' + company.name : ''}`}
        subtitle="Here's how your business is doing today."
      />
      <div className="px-4 md:px-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Sales" value={formatMoney(data.totalSales, currency)} icon={TrendingUp} tone="teal" sub={`Today: ${formatMoney(data.todaySales, currency)}`} />
        <StatCard label="Total Purchases" value={formatMoney(data.totalPurchases, currency)} icon={TrendingDown} tone="navy" />
        <StatCard label="Receivable" value={formatMoney(data.receivable, currency)} icon={Wallet} tone="clay" sub="From customers" />
        <StatCard label="Payable" value={formatMoney(data.payable, currency)} icon={Wallet} tone="danger" sub="To suppliers" />
      </div>

      <div className="px-4 md:px-8 mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="col-span-2 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="font-display font-700 text-navy-800">Sales — last 7 days</div>
              <div className="text-xs text-navy-400">Revenue trend from sale invoices</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-navy-400">Stock value on hand</div>
              <div className="font-display font-700 text-navy-800 font-tnum">{formatMoney(data.stockValue, currency)}</div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0f9d8c" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#0f9d8c" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#3a4a76' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => formatMoney(v, currency)} contentStyle={{ borderRadius: 8, border: '1px solid #eef1f8', fontSize: 12 }} />
              <Area type="monotone" dataKey="total" stroke="#0f9d8c" strokeWidth={2.5} fill="url(#salesGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="font-display font-700 text-navy-800 flex items-center gap-2">
              <PackageX size={16} className="text-danger-500" /> Low Stock Alerts
            </div>
            <Badge className="bg-danger-400/15 text-danger-500">{data.lowStockCount}</Badge>
          </div>
          {data.lowStockItems.length === 0 ? (
            <div className="text-sm text-navy-400 py-6 text-center">All items are well stocked.</div>
          ) : (
            <div className="space-y-3">
              {data.lowStockItems.map(item => (
                <div key={item.id} className="flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium text-navy-800">{item.name}</div>
                    <div className="text-xs text-navy-400">Alert at {item.low_stock_alert} {item.unit}</div>
                  </div>
                  <Badge className="bg-danger-400/15 text-danger-500 font-tnum">{item.stock_qty} {item.unit}</Badge>
                </div>
              ))}
            </div>
          )}
          <Link to="/items" className="mt-4 flex items-center gap-1 text-teal-600 text-sm font-semibold hover:gap-2 transition-all">
            Manage inventory <ArrowUpRight size={14} />
          </Link>
        </Card>
      </div>

      <div className="px-4 md:px-8 mt-6 pb-8">
        <Card className="p-6">
          <div className="font-display font-700 text-navy-800 mb-4">Recent Invoices</div>
          {data.recentInvoices.length === 0 ? (
            <EmptyState title="No invoices yet" subtitle="Create your first sale invoice or purchase bill to see activity here." />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-navy-400 uppercase tracking-wide border-b border-navy-50">
                  <th className="py-2 font-semibold">Invoice</th>
                  <th className="py-2 font-semibold">Party</th>
                  <th className="py-2 font-semibold">Date</th>
                  <th className="py-2 font-semibold">Type</th>
                  <th className="py-2 font-semibold text-right">Amount</th>
                  <th className="py-2 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentInvoices.map(inv => (
                  <tr key={inv.id} className="border-b border-navy-50/70 last:border-0">
                    <td className="py-2.5 font-medium text-navy-800">{inv.invoice_no}</td>
                    <td className="py-2.5 text-navy-600">{inv.party_name || '—'}</td>
                    <td className="py-2.5 text-navy-400">{formatDate(inv.invoice_date)}</td>
                    <td className="py-2.5 capitalize text-navy-600">{inv.type}</td>
                    <td className="py-2.5 text-right font-tnum text-navy-800">{formatMoney(inv.total, currency)}</td>
                    <td className="py-2.5 text-right"><Badge className={statusColor(inv.status)}>{inv.status}</Badge></td>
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
