import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, Users, ArrowUpRight } from 'lucide-react';
import api from '../api/client';
import { PageHeader, Card, Button, Input, Select, Modal, Badge, EmptyState } from '../components/UI';
import { formatMoney } from '../lib/format';

const emptyForm = { name: '', type: 'customer', phone: '', email: '', gstin: '', address: '', opening_balance: '0' };

export default function Parties() {
  const [parties, setParties] = useState([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  function load() {
    api.get('/parties', { params: { search, type: filterType || undefined } }).then(r => setParties(r.data));
  }
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [search, filterType]);

  function openNew() { setEditing(null); setForm(emptyForm); setModalOpen(true); }
  function openEdit(p) { setEditing(p); setForm({ ...p }); setModalOpen(true); }

  async function submitForm(e) {
    e.preventDefault();
    const payload = { ...form, opening_balance: Number(form.opening_balance) || 0 };
    if (editing) await api.put(`/parties/${editing.id}`, payload);
    else await api.post('/parties', payload);
    setModalOpen(false);
    load();
  }

  async function removeParty(id) {
    if (!confirm('Deactivate this party?')) return;
    await api.delete(`/parties/${id}`);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Parties"
        subtitle="Customers and suppliers, along with their running balances."
        action={<Button onClick={openNew}><Plus size={16} /> Add Party</Button>}
      />
      <div className="px-4 md:px-8 mb-4 flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or phone…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-navy-100 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-400/40" />
        </div>
        <select value={filterType} onChange={e => setFilterType(e.target.value)} className="px-3 py-2 rounded-lg border border-navy-100 bg-white text-sm">
          <option value="">All types</option>
          <option value="customer">Customers</option>
          <option value="supplier">Suppliers</option>
        </select>
      </div>

      <div className="px-4 md:px-8 pb-8">
        <Card className="overflow-hidden">
          {parties.length === 0 ? (
            <EmptyState icon={Users} title="No parties yet" subtitle="Add a customer or supplier to start creating invoices." action={<Button onClick={openNew}><Plus size={16}/>Add Party</Button>} />
          ) : (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-navy-400 uppercase tracking-wide bg-navy-50/50">
                  <th className="py-3 px-5 font-semibold">Name</th>
                  <th className="py-3 px-5 font-semibold">Type</th>
                  <th className="py-3 px-5 font-semibold">Contact</th>
                  <th className="py-3 px-5 font-semibold text-right">Balance</th>
                  <th className="py-3 px-5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {parties.map(p => (
                  <tr key={p.id} className="border-t border-navy-50 hover:bg-navy-50/30">
                    <td className="py-3 px-5">
                      <Link to={`/parties/${p.id}`} className="font-medium text-navy-800 hover:text-teal-600">{p.name}</Link>
                      {p.gstin && <div className="text-xs text-navy-400">GSTIN {p.gstin}</div>}
                    </td>
                    <td className="py-3 px-5"><Badge className="bg-navy-50 text-navy-600 capitalize">{p.type}</Badge></td>
                    <td className="py-3 px-5 text-navy-500">{p.phone || '—'}</td>
                    <td className="py-3 px-5 text-right font-tnum">
                      <span className={p.balance > 0 ? 'text-clay-500 font-semibold' : p.balance < 0 ? 'text-danger-500 font-semibold' : 'text-navy-400'}>
                        {formatMoney(Math.abs(p.balance))} {p.balance > 0 ? 'due' : p.balance < 0 ? 'advance' : ''}
                      </span>
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex items-center justify-end gap-1">
                        <Link to={`/parties/${p.id}`} className="p-2 rounded-lg hover:bg-navy-50 text-navy-500"><ArrowUpRight size={15} /></Link>
                        <button title="Edit" onClick={() => openEdit(p)} className="p-2 rounded-lg hover:bg-navy-50 text-navy-500"><Pencil size={15} /></button>
                        <button title="Delete" onClick={() => removeParty(p.id)} className="p-2 rounded-lg hover:bg-danger-400/10 text-danger-500"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </Card>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Party' : 'Add New Party'}>
        <form onSubmit={submitForm} className="space-y-4">
          <Input label="Name" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <Select label="Type" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
            <option value="customer">Customer</option>
            <option value="supplier">Supplier</option>
            <option value="both">Both</option>
          </Select>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            <Input label="Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          </div>
          <Input label="GSTIN" value={form.gstin} onChange={e => setForm({ ...form, gstin: e.target.value })} />
          <Input label="Address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
          <Input label="Opening balance (+receivable / -advance)" type="number" step="0.01" value={form.opening_balance} onChange={e => setForm({ ...form, opening_balance: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save changes' : 'Add party'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
