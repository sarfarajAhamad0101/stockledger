import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
dotenv.config();

import { initSchema } from './db/index.js';
import authRouter, { requireAuth, ensureAdminUser } from './routes/auth.js';
import itemsRouter from './routes/items.js';
import categoriesRouter from './routes/categories.js';
import partiesRouter from './routes/parties.js';
import invoicesRouter from './routes/invoices.js';
import paymentsRouter from './routes/payments.js';
import dashboardRouter from './routes/dashboard.js';
import companyRouter from './routes/company.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Login is public; everything else under /api requires a valid token
app.use('/api/auth', authRouter);
app.use('/api', requireAuth);

app.use('/api/items', itemsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/parties', partiesRouter);
app.use('/api/invoices', invoicesRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/company', companyRouter);

// Serve the built React frontend (single-service deploy) if present
const frontendDist = path.join(__dirname, '..', '..', 'frontend', 'dist');
app.use(express.static(frontendDist));
app.get(/^(?!\/api).*/, (req, res, next) => {
  res.sendFile(path.join(frontendDist, 'index.html'), (err) => { if (err) next(); });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

async function start() {
  await initSchema();
  await ensureAdminUser();
  app.listen(PORT, () => {
    console.log(`Inventory backend running on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
