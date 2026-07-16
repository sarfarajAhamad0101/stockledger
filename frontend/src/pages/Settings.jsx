import { useEffect, useState } from 'react';
import api from '../api/client';
import { PageHeader, Card, Button, Input } from '../components/UI';

export default function Settings() {
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => { api.get('/company').then(r => setForm(r.data)); }, []);

  async function submit(e) {
    e.preventDefault();
    const r = await api.put('/company', form);
    setForm(r.data);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (!form) return <div className="p-8 text-navy-400">Loading…</div>;

  return (
    <div>
      <PageHeader title="Settings" subtitle="Company profile, invoicing preferences and defaults." />
      <div className="px-4 md:px-8 pb-8 max-w-2xl">
        <Card className="p-6">
          <form onSubmit={submit} className="space-y-4">
            <Input label="Business name" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              <Input label="Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <Input label="GSTIN" value={form.gstin} onChange={e => setForm({ ...form, gstin: e.target.value })} />
            <Input label="Address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input label="Sale invoice prefix" value={form.invoice_prefix} onChange={e => setForm({ ...form, invoice_prefix: e.target.value })} />
              <Input label="Purchase bill prefix" value={form.purchase_prefix} onChange={e => setForm({ ...form, purchase_prefix: e.target.value })} />
              <Input label="Currency symbol" value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} />
            </div>
            <Input label="Default low-stock alert quantity" type="number" value={form.low_stock_default} onChange={e => setForm({ ...form, low_stock_default: Number(e.target.value) })} />
            <div className="flex items-center gap-3 pt-2">
              <Button type="submit">Save settings</Button>
              {saved && <span className="text-sm text-teal-600 font-medium">Saved ✓</span>}
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
