import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, PackagePlus, Package } from 'lucide-react';
import api from '../api/client';
import { PageHeader, Card, Button, Input, Select, Modal, Badge, EmptyState } from '../components/UI';
import { formatMoney } from '../lib/format';

const emptyForm = { name: '', category_id: '', unit: 'PCS', hsn_code: '', sale_price: '', purchase_price: '', tax_rate: '', stock_qty: '', low_stock_alert: '5' };

export default function Items() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [adjustModal, setAdjustModal] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [newCategory, setNewCategory] = useState('');

  function load() {
    api.get('/items', { params: { search } }).then(r => setItems(r.data));
  }
  function loadCategories() {
    api.get('/categories').then(r => setCategories(r.data));
  }

  useEffect(() => { loadCategories(); }, []);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [search]);

  function openNew() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }
  function openEdit(item) {
    setEditing(item);
    setForm({ ...item, category_id: item.category_id || '' });
    setModalOpen(true);
  }

  async function submitForm(e) {
    e.preventDefault();
    const payload = {
      ...form,
      sale_price: Number(form.sale_price) || 0,
      purchase_price: Number(form.purchase_price) || 0,
      tax_rate: Number(form.tax_rate) || 0,
      stock_qty: Number(form.stock_qty) || 0,
      low_stock_alert: Number(form.low_stock_alert) || 0,
    };
    if (editing) {
      await api.put(`/items/${editing.id}`, payload);
    } else {
      await api.post('/items', payload);
    }
    setModalOpen(false);
    load();
  }

  async function addCategory() {
    if (!newCategory.trim()) return;
    const r = await api.post('/categories', { name: newCategory.trim() });
    setNewCategory('');
    loadCategories();
    setForm(f => ({ ...f, category_id: r.data.id }));
  }

  async function removeItem(id) {
    if (!confirm('Deactivate this item?')) return;
    await api.delete(`/items/${id}`);
    load();
  }

  async function submitAdjust(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const change = Number(fd.get('change_qty'));
    await api.post(`/items/${adjustModal.id}/adjust`, { change_qty: change, reason: fd.get('reason') });
    setAdjustModal(null);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Items & Stock"
        subtitle="Manage your product catalog, pricing, tax rates and stock levels."
        action={<Button onClick={openNew}><Plus size={16} /> Add Item</Button>}
      />
      <div className="px-4 md:px-8 mb-4 flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search items or HSN code…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-navy-100 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-400/40"
          />
        </div>
      </div>

      <div className="px-4 md:px-8 pb-8">
        <Card className="overflow-hidden">
          {items.length === 0 ? (
            <EmptyState icon={Package} title="No items yet" subtitle="Add your first product to start tracking stock and billing." action={<Button onClick={openNew}><Plus size={16}/>Add Item</Button>} />
          ) : (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-navy-400 uppercase tracking-wide bg-navy-50/50">
                  <th className="py-3 px-5 font-semibold">Item</th>
                  <th className="py-3 px-5 font-semibold">Category</th>
                  <th className="py-3 px-5 font-semibold text-right">Sale Price</th>
                  <th className="py-3 px-5 font-semibold text-right">Purchase Price</th>
                  <th className="py-3 px-5 font-semibold text-right">Tax</th>
                  <th className="py-3 px-5 font-semibold text-right">Stock</th>
                  <th className="py-3 px-5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id} className="border-t border-navy-50 hover:bg-navy-50/30">
                    <td className="py-3 px-5">
                      <div className="font-medium text-navy-800">{item.name}</div>
                      <div className="text-xs text-navy-400">{item.hsn_code ? `HSN ${item.hsn_code}` : item.unit}</div>
                    </td>
                    <td className="py-3 px-5 text-navy-600">{item.category_name || '—'}</td>
                    <td className="py-3 px-5 text-right font-tnum">{formatMoney(item.sale_price)}</td>
                    <td className="py-3 px-5 text-right font-tnum text-navy-400">{formatMoney(item.purchase_price)}</td>
                    <td className="py-3 px-5 text-right font-tnum">{item.tax_rate}%</td>
                    <td className="py-3 px-5 text-right">
                      <Badge className={item.stock_qty <= item.low_stock_alert ? 'bg-danger-400/15 text-danger-500' : 'bg-teal-50 text-teal-600'}>
                        {item.stock_qty} {item.unit}
                      </Badge>
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex items-center justify-end gap-1">
                        <button title="Adjust stock" onClick={() => setAdjustModal(item)} className="p-2 rounded-lg hover:bg-navy-50 text-navy-500"><PackagePlus size={15} /></button>
                        <button title="Edit" onClick={() => openEdit(item)} className="p-2 rounded-lg hover:bg-navy-50 text-navy-500"><Pencil size={15} /></button>
                        <button title="Delete" onClick={() => removeItem(item.id)} className="p-2 rounded-lg hover:bg-danger-400/10 text-danger-500"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </Card>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Item' : 'Add New Item'}>
        <form onSubmit={submitForm} className="space-y-4">
          <Input label="Item name" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Category" value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })}>
              <option value="">No category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Input label="Unit" placeholder="PCS, KG, BOX…" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} />
          </div>
          <div className="flex gap-2">
            <input value={newCategory} onChange={e => setNewCategory(e.target.value)} placeholder="Quick-add new category" className="flex-1 px-3 py-1.5 rounded-lg border border-navy-100 text-xs" />
            <Button type="button" variant="secondary" className="px-3 py-1.5 text-xs" onClick={addCategory}>Add</Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input label="Sale price" type="number" step="0.01" required value={form.sale_price} onChange={e => setForm({ ...form, sale_price: e.target.value })} />
            <Input label="Purchase price" type="number" step="0.01" value={form.purchase_price} onChange={e => setForm({ ...form, purchase_price: e.target.value })} />
            <Input label="Tax rate %" type="number" step="0.01" value={form.tax_rate} onChange={e => setForm({ ...form, tax_rate: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input label="HSN/SAC code" value={form.hsn_code} onChange={e => setForm({ ...form, hsn_code: e.target.value })} />
            <Input label="Opening stock" type="number" step="0.01" disabled={!!editing} value={form.stock_qty} onChange={e => setForm({ ...form, stock_qty: e.target.value })} />
            <Input label="Low stock alert" type="number" step="0.01" value={form.low_stock_alert} onChange={e => setForm({ ...form, low_stock_alert: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save changes' : 'Add item'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!adjustModal} onClose={() => setAdjustModal(null)} title={`Adjust Stock — ${adjustModal?.name || ''}`} width="max-w-sm">
        <form onSubmit={submitAdjust} className="space-y-4">
          <div className="text-sm text-navy-500">Current stock: <span className="font-semibold text-navy-800">{adjustModal?.stock_qty} {adjustModal?.unit}</span></div>
          <Input label="Change quantity (use negative to reduce)" name="change_qty" type="number" step="0.01" required />
          <Input label="Reason" name="reason" placeholder="e.g. Damaged goods, stock count correction" />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAdjustModal(null)}>Cancel</Button>
            <Button type="submit">Apply adjustment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
