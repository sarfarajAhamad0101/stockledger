import { Router } from 'express';
import { dbGet, dbRun } from '../db/index.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    res.json(await dbGet('SELECT * FROM company WHERE id = 1'));
  } catch (err) { next(err); }
});

router.put('/', async (req, res, next) => {
  try {
    const existing = await dbGet('SELECT * FROM company WHERE id = 1');
    const m = { ...existing, ...req.body };
    await dbRun(
      `UPDATE company SET name=?, gstin=?, phone=?, email=?, address=?, invoice_prefix=?, purchase_prefix=?, low_stock_default=?, currency=? WHERE id=1`,
      [m.name, m.gstin, m.phone, m.email, m.address, m.invoice_prefix, m.purchase_prefix, m.low_stock_default, m.currency]
    );
    res.json(await dbGet('SELECT * FROM company WHERE id = 1'));
  } catch (err) { next(err); }
});

export default router;
