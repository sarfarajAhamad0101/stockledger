import { Router } from 'express';
import { dbGet, dbAll } from '../db/index.js';

const router = Router();

router.get('/summary', async (req, res, next) => {
  try {
    const totalSales = (await dbGet(`SELECT COALESCE(SUM(total),0) as v FROM invoices WHERE type='sale'`)).v;
    const totalPurchases = (await dbGet(`SELECT COALESCE(SUM(total),0) as v FROM invoices WHERE type='purchase'`)).v;
    const receivable = (await dbGet(`SELECT COALESCE(SUM(total - paid_amount),0) as v FROM invoices WHERE type='sale' AND status != 'paid'`)).v;
    const payable = (await dbGet(`SELECT COALESCE(SUM(total - paid_amount),0) as v FROM invoices WHERE type='purchase' AND status != 'paid'`)).v;
    const stockValue = (await dbGet(`SELECT COALESCE(SUM(stock_qty * purchase_price),0) as v FROM items WHERE is_active = 1`)).v;
    const lowStockCount = (await dbGet(`SELECT COUNT(*) as v FROM items WHERE is_active = 1 AND stock_qty <= low_stock_alert`)).v;
    const totalItems = (await dbGet(`SELECT COUNT(*) as v FROM items WHERE is_active = 1`)).v;
    const totalParties = (await dbGet(`SELECT COUNT(*) as v FROM parties WHERE is_active = 1`)).v;
    const todaySales = (await dbGet(`SELECT COALESCE(SUM(total),0) as v FROM invoices WHERE type='sale' AND invoice_date = date('now')`)).v;

    const salesLast7Days = await dbAll(`
      SELECT invoice_date as date, COALESCE(SUM(total),0) as total
      FROM invoices WHERE type='sale' AND invoice_date >= date('now','-6 days')
      GROUP BY invoice_date ORDER BY invoice_date ASC
    `);

    const recentInvoices = await dbAll(`
      SELECT inv.*, p.name as party_name FROM invoices inv
      LEFT JOIN parties p ON inv.party_id = p.id
      ORDER BY inv.created_at DESC LIMIT 6
    `);

    const lowStockItems = await dbAll(`SELECT * FROM items WHERE is_active = 1 AND stock_qty <= low_stock_alert ORDER BY stock_qty ASC LIMIT 8`);

    res.json({
      totalSales, totalPurchases, receivable, payable, stockValue,
      lowStockCount, totalItems, totalParties, todaySales,
      salesLast7Days, recentInvoices, lowStockItems
    });
  } catch (err) { next(err); }
});

router.get('/reports/sales', async (req, res, next) => {
  try {
    const { from, to } = req.query;
    let query = `SELECT inv.*, p.name as party_name FROM invoices inv LEFT JOIN parties p ON inv.party_id = p.id WHERE inv.type='sale'`;
    const params = [];
    if (from) { query += ' AND inv.invoice_date >= ?'; params.push(from); }
    if (to) { query += ' AND inv.invoice_date <= ?'; params.push(to); }
    query += ' ORDER BY inv.invoice_date DESC';
    const rows = await dbAll(query, params);
    const totals = rows.reduce((acc, r) => ({ total: acc.total + r.total, paid: acc.paid + r.paid_amount }), { total: 0, paid: 0 });
    res.json({ rows, totals });
  } catch (err) { next(err); }
});

router.get('/reports/purchases', async (req, res, next) => {
  try {
    const { from, to } = req.query;
    let query = `SELECT inv.*, p.name as party_name FROM invoices inv LEFT JOIN parties p ON inv.party_id = p.id WHERE inv.type='purchase'`;
    const params = [];
    if (from) { query += ' AND inv.invoice_date >= ?'; params.push(from); }
    if (to) { query += ' AND inv.invoice_date <= ?'; params.push(to); }
    query += ' ORDER BY inv.invoice_date DESC';
    const rows = await dbAll(query, params);
    const totals = rows.reduce((acc, r) => ({ total: acc.total + r.total, paid: acc.paid + r.paid_amount }), { total: 0, paid: 0 });
    res.json({ rows, totals });
  } catch (err) { next(err); }
});

router.get('/reports/stock', async (req, res, next) => {
  try {
    const items = await dbAll(`SELECT i.*, c.name as category_name FROM items i LEFT JOIN categories c ON i.category_id = c.id WHERE i.is_active = 1 ORDER BY i.name ASC`);
    res.json(items);
  } catch (err) { next(err); }
});

router.get('/reports/party-ledger/:partyId', async (req, res, next) => {
  try {
    const invoices = await dbAll('SELECT * FROM invoices WHERE party_id = ? ORDER BY invoice_date ASC', [req.params.partyId]);
    const payments = await dbAll('SELECT * FROM payments WHERE party_id = ? ORDER BY payment_date ASC', [req.params.partyId]);
    res.json({ invoices, payments });
  } catch (err) { next(err); }
});

export default router;
