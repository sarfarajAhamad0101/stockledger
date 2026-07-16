import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { dbAll, dbGet, dbRun } from '../db/index.js';

const router = Router();

router.get('/', async (req, res) => {
  const { search, type } = req.query;
  let query = 'SELECT * FROM parties WHERE is_active = 1';
  const params = [];
  if (search) {
    query += ' AND (name LIKE ? OR phone LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (type) {
    query += ' AND (type = ? OR type = "both")';
    params.push(type);
  }
  query += ' ORDER BY name ASC';
  const parties = await dbAll(query, params);

  const withBalance = [];
  for (const p of parties) {
    const invoiced = (await dbGet(`SELECT COALESCE(SUM(CASE WHEN type='sale' THEN total ELSE -total END),0) as v FROM invoices WHERE party_id = ?`, [p.id])).v;
    const paid = (await dbGet(`SELECT COALESCE(SUM(CASE WHEN type='in' THEN amount ELSE -amount END),0) as v FROM payments WHERE party_id = ?`, [p.id])).v;
    withBalance.push({ ...p, balance: p.opening_balance + invoiced - paid });
  }
  res.json(withBalance);
});

router.get('/:id', async (req, res) => {
  const party = await dbGet('SELECT * FROM parties WHERE id = ?', [req.params.id]);
  if (!party) return res.status(404).json({ error: 'Party not found' });
  res.json(party);
});

router.get('/:id/ledger', async (req, res) => {
  const invoices = await dbAll('SELECT * FROM invoices WHERE party_id = ? ORDER BY invoice_date DESC', [req.params.id]);
  const payments = await dbAll('SELECT * FROM payments WHERE party_id = ? ORDER BY payment_date DESC', [req.params.id]);
  res.json({ invoices, payments });
});

router.post('/', async (req, res) => {
  const { name, type, phone, email, gstin, address, opening_balance } = req.body;
  if (!name || !type) return res.status(400).json({ error: 'Name and type are required' });
  const id = uuid();
  await dbRun(
    `INSERT INTO parties (id, name, type, phone, email, gstin, address, opening_balance) VALUES (?,?,?,?,?,?,?,?)`,
    [id, name, type, phone || '', email || '', gstin || '', address || '', opening_balance || 0]
  );
  res.status(201).json(await dbGet('SELECT * FROM parties WHERE id = ?', [id]));
});

router.put('/:id', async (req, res) => {
  const existing = await dbGet('SELECT * FROM parties WHERE id = ?', [req.params.id]);
  if (!existing) return res.status(404).json({ error: 'Party not found' });
  const m = { ...existing, ...req.body };
  await dbRun(
    `UPDATE parties SET name=?, type=?, phone=?, email=?, gstin=?, address=?, opening_balance=? WHERE id=?`,
    [m.name, m.type, m.phone, m.email, m.gstin, m.address, m.opening_balance, req.params.id]
  );
  res.json(await dbGet('SELECT * FROM parties WHERE id = ?', [req.params.id]));
});

router.delete('/:id', async (req, res) => {
  await dbRun('UPDATE parties SET is_active = 0 WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

export default router;
