import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { dbAll, dbGet, dbRun } from '../db/index.js';

const router = Router();

router.get('/', async (req, res) => {
  res.json(await dbAll('SELECT * FROM categories ORDER BY name ASC'));
});

router.post('/', async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });
  const id = uuid();
  try {
    await dbRun('INSERT INTO categories (id, name) VALUES (?,?)', [id, name]);
  } catch (e) {
    return res.status(400).json({ error: 'Category already exists' });
  }
  res.status(201).json(await dbGet('SELECT * FROM categories WHERE id = ?', [id]));
});

router.delete('/:id', async (req, res) => {
  await dbRun('DELETE FROM categories WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

export default router;
