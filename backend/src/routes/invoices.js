import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { dbAll, dbGet, dbRun, dbTransaction } from '../db/index.js';

const router = Router();

function computeStatus(total, paid) {
  if (paid <= 0) return 'unpaid';
  if (paid >= total) return 'paid';
  return 'partial';
}

router.get('/', async (req, res) => {
  const { type, status, party_id, from, to } = req.query;
  let query = `SELECT inv.*, p.name as party_name FROM invoices inv
               LEFT JOIN parties p ON inv.party_id = p.id WHERE 1=1`;
  const params = [];
  if (type) { query += ' AND inv.type = ?'; params.push(type); }
  if (status) { query += ' AND inv.status = ?'; params.push(status); }
  if (party_id) { query += ' AND inv.party_id = ?'; params.push(party_id); }
  if (from) { query += ' AND inv.invoice_date >= ?'; params.push(from); }
  if (to) { query += ' AND inv.invoice_date <= ?'; params.push(to); }
  query += ' ORDER BY inv.invoice_date DESC, inv.created_at DESC';
  res.json(await dbAll(query, params));
});

router.get('/:id', async (req, res) => {
  const invoice = await dbGet(
    `SELECT inv.*, p.name as party_name, p.phone as party_phone, p.gstin as party_gstin, p.address as party_address
     FROM invoices inv LEFT JOIN parties p ON inv.party_id = p.id WHERE inv.id = ?`,
    [req.params.id]
  );
  if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
  const items = await dbAll('SELECT * FROM invoice_items WHERE invoice_id = ?', [req.params.id]);
  const payments = await dbAll('SELECT * FROM payments WHERE invoice_id = ? ORDER BY payment_date DESC', [req.params.id]);
  res.json({ ...invoice, items, payments });
});

router.post('/', async (req, res) => {
  const { type, party_id, invoice_date, due_date, items, discount, notes, paid_amount, payment_mode } = req.body;
  if (!type || !['sale', 'purchase'].includes(type)) return res.status(400).json({ error: 'Invalid type' });
  if (!items || !items.length) return res.status(400).json({ error: 'At least one item is required' });

  try {
    const invoiceId = await dbTransaction(async (tx) => {
      let subtotal = 0, taxTotal = 0;
      const preparedItems = items.map(it => {
        const lineAmount = it.qty * it.unit_price;
        const lineTax = lineAmount * (it.tax_rate || 0) / 100;
        subtotal += lineAmount;
        taxTotal += lineTax;
        return { ...it, amount: lineAmount + lineTax };
      });
      const total = Math.max(0, subtotal + taxTotal - (discount || 0));
      const paid = Math.min(paid_amount || 0, total);
      const status = computeStatus(total, paid);
      const invoiceId = uuid();

      const company = await tx.get('SELECT * FROM company WHERE id = 1');
      let invoiceNo;
      if (type === 'sale') {
        invoiceNo = `${company.invoice_prefix}${company.next_invoice_no}`;
        await tx.run('UPDATE company SET next_invoice_no = next_invoice_no + 1 WHERE id = 1');
      } else {
        invoiceNo = `${company.purchase_prefix}${company.next_purchase_no}`;
        await tx.run('UPDATE company SET next_purchase_no = next_purchase_no + 1 WHERE id = 1');
      }

      await tx.run(
        `INSERT INTO invoices (id, type, invoice_no, party_id, invoice_date, due_date, subtotal, tax_total, discount, total, paid_amount, status, notes)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [invoiceId, type, invoiceNo, party_id || null, invoice_date, due_date || null, subtotal, taxTotal, discount || 0, total, paid, status, notes || '']
      );

      for (const it of preparedItems) {
        await tx.run(
          `INSERT INTO invoice_items (id, invoice_id, item_id, item_name, qty, unit_price, tax_rate, amount) VALUES (?,?,?,?,?,?,?,?)`,
          [uuid(), invoiceId, it.item_id || null, it.item_name, it.qty, it.unit_price, it.tax_rate || 0, it.amount]
        );
        if (it.item_id) {
          const delta = type === 'sale' ? -it.qty : it.qty;
          await tx.run('UPDATE items SET stock_qty = stock_qty + ? WHERE id = ?', [delta, it.item_id]);
        }
      }

      if (paid > 0) {
        await tx.run(
          `INSERT INTO payments (id, invoice_id, party_id, type, amount, mode, payment_date, notes) VALUES (?,?,?,?,?,?,?,?)`,
          [uuid(), invoiceId, party_id || null, type === 'sale' ? 'in' : 'out', paid, payment_mode || 'cash', invoice_date, 'Payment at invoice creation']
        );
      }

      return invoiceId;
    });

    const invoice = await dbGet('SELECT * FROM invoices WHERE id = ?', [invoiceId]);
    const invItems = await dbAll('SELECT * FROM invoice_items WHERE invoice_id = ?', [invoiceId]);
    res.status(201).json({ ...invoice, items: invItems });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create invoice' });
  }
});

router.delete('/:id', async (req, res) => {
  const invoice = await dbGet('SELECT * FROM invoices WHERE id = ?', [req.params.id]);
  if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

  await dbTransaction(async (tx) => {
    const items = await tx.all('SELECT * FROM invoice_items WHERE invoice_id = ?', [req.params.id]);
    for (const it of items) {
      if (it.item_id) {
        const delta = invoice.type === 'sale' ? it.qty : -it.qty;
        await tx.run('UPDATE items SET stock_qty = stock_qty + ? WHERE id = ?', [delta, it.item_id]);
      }
    }
    await tx.run('DELETE FROM payments WHERE invoice_id = ?', [req.params.id]);
    await tx.run('DELETE FROM invoices WHERE id = ?', [req.params.id]);
  });

  res.json({ success: true });
});

export default router;
