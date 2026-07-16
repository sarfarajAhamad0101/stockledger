import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { dbAll, dbGet, dbRun } from '../db/index.js';

const router = Router();

router.get('/', async (req, res) => {
  const { search, category_id, low_stock } = req.query;
  let query = `SELECT i.*, c.name as category_name FROM items i
               LEFT JOIN categories c ON i.category_id = c.id
               WHERE i.is_active = 1`;
  const params = [];
  if (search) {
    query += ` AND (i.name LIKE ? OR i.hsn_code LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category_id) {
    query += ` AND i.category_id = ?`;
    params.push(category_id);
  }
  if (low_stock === 'true') {
    query += ` AND i.stock_qty <= i.low_stock_alert`;
  }
  query += ` ORDER BY i.name ASC`;
  const items = await dbAll(query, params);
  res.json(items);
});

router.get('/:id', async (req, res) => {
  const item = await dbGet('SELECT * FROM items WHERE id = ?', [req.params.id]);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(item);
});

router.post('/', async (req, res) => {
  const { name, category_id, unit, hsn_code, sale_price, purchase_price, tax_rate, stock_qty, low_stock_alert } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });
  const id = uuid();
  await dbRun(
    `INSERT INTO items (id, name, category_id, unit, hsn_code, sale_price, purchase_price, tax_rate, stock_qty, low_stock_alert)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, name, category_id || null, unit || 'PCS', hsn_code || '', sale_price || 0, purchase_price || 0, tax_rate || 0, stock_qty || 0, low_stock_alert ?? 5]
  );
  const item = await dbGet('SELECT * FROM items WHERE id = ?', [id]);
  res.status(201).json(item);
});

router.put('/:id', async (req, res) => {
  const existing = await dbGet('SELECT * FROM items WHERE id = ?', [req.params.id]);
  if (!existing) return res.status(404).json({ error: 'Item not found' });
  const merged = { ...existing, ...req.body };
  await dbRun(
    `UPDATE items SET name=?, category_id=?, unit=?, hsn_code=?, sale_price=?, purchase_price=?, tax_rate=?, stock_qty=?, low_stock_alert=? WHERE id=?`,
    [merged.name, merged.category_id || null, merged.unit, merged.hsn_code, merged.sale_price, merged.purchase_price, merged.tax_rate, merged.stock_qty, merged.low_stock_alert, req.params.id]
  );
  const item = await dbGet('SELECT * FROM items WHERE id = ?', [req.params.id]);
  res.json(item);
});

router.delete('/:id', async (req, res) => {
  await dbRun('UPDATE items SET is_active = 0 WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

router.post('/:id/adjust', async (req, res) => {
  const { change_qty, reason } = req.body;
  const item = await dbGet('SELECT * FROM items WHERE id = ?', [req.params.id]);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  const newQty = item.stock_qty + Number(change_qty);
  await dbRun('UPDATE items SET stock_qty = ? WHERE id = ?', [newQty, req.params.id]);
  await dbRun('INSERT INTO stock_adjustments (id, item_id, change_qty, reason) VALUES (?,?,?,?)', [uuid(), req.params.id, change_qty, reason || '']);
  const updated = await dbGet('SELECT * FROM items WHERE id = ?', [req.params.id]);
  res.json(updated);
});

export default router;
