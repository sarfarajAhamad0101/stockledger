import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { dbGet, dbAll, dbRun, dbTransaction } from '../db/index.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { party_id, type } = req.query;
    let query = `SELECT pay.*, p.name as party_name FROM payments pay
                 LEFT JOIN parties p ON pay.party_id = p.id WHERE 1=1`;
    const params = [];
    if (party_id) { query += ' AND pay.party_id = ?'; params.push(party_id); }
    if (type) { query += ' AND pay.type = ?'; params.push(type); }
    query += ' ORDER BY pay.payment_date DESC, pay.created_at DESC';
    res.json(await dbAll(query, params));
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { invoice_id, party_id, type, amount, mode, payment_date, notes } = req.body;
    if (!type || !['in', 'out'].includes(type)) return res.status(400).json({ error: 'Invalid type' });
    if (!amount || amount <= 0) return res.status(400).json({ error: 'Amount must be positive' });

    const id = await dbTransaction(async (tx) => {
      const newId = uuid();
      await tx.run(
        `INSERT INTO payments (id, invoice_id, party_id, type, amount, mode, payment_date, notes) VALUES (?,?,?,?,?,?,?,?)`,
        [newId, invoice_id || null, party_id || null, type, amount, mode || 'cash', payment_date || new Date().toISOString().slice(0, 10), notes || '']
      );

      if (invoice_id) {
        const invoice = await tx.get('SELECT * FROM invoices WHERE id = ?', [invoice_id]);
        if (invoice) {
          const newPaid = Math.min(invoice.total, invoice.paid_amount + amount);
          const status = newPaid <= 0 ? 'unpaid' : newPaid >= invoice.total ? 'paid' : 'partial';
          await tx.run('UPDATE invoices SET paid_amount = ?, status = ? WHERE id = ?', [newPaid, status, invoice_id]);
        }
      }
      return newId;
    });

    res.status(201).json(await dbGet('SELECT * FROM payments WHERE id = ?', [id]));
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const payment = await dbGet('SELECT * FROM payments WHERE id = ?', [req.params.id]);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    await dbTransaction(async (tx) => {
      if (payment.invoice_id) {
        const invoice = await tx.get('SELECT * FROM invoices WHERE id = ?', [payment.invoice_id]);
        if (invoice) {
          const newPaid = Math.max(0, invoice.paid_amount - payment.amount);
          const status = newPaid <= 0 ? 'unpaid' : newPaid >= invoice.total ? 'paid' : 'partial';
          await tx.run('UPDATE invoices SET paid_amount = ?, status = ? WHERE id = ?', [newPaid, status, payment.invoice_id]);
        }
      }
      await tx.run('DELETE FROM payments WHERE id = ?', [req.params.id]);
    });

    res.json({ success: true });
  } catch (err) { next(err); }
});

export default router;
