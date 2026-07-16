import { createClient } from '@libsql/client';
import dotenv from 'dotenv';
dotenv.config();

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  console.error('\nMissing TURSO_DATABASE_URL environment variable.');
  console.error('Copy backend/.env.example to backend/.env and fill in your Turso database credentials.');
  console.error('See README.md for step-by-step instructions.\n');
  process.exit(1);
}

export const client = createClient({ url, authToken });

// --- thin async helpers so route files stay simple ---

export async function dbAll(sql, params = []) {
  const res = await client.execute({ sql, args: params });
  return res.rows.map(rowToObject(res.columns));
}

export async function dbGet(sql, params = []) {
  const rows = await dbAll(sql, params);
  return rows[0] || null;
}

export async function dbRun(sql, params = []) {
  const res = await client.execute({ sql, args: params });
  return { changes: res.rowsAffected, lastInsertRowid: res.lastInsertRowid };
}

// Run multiple statements as one atomic transaction.
// `fn` receives a `tx` object with the same all/get/run helpers, bound to the transaction.
export async function dbTransaction(fn) {
  const tx = await client.transaction('write');
  try {
    const helpers = {
      all: async (sql, params = []) => {
        const res = await tx.execute({ sql, args: params });
        return res.rows.map(rowToObject(res.columns));
      },
      get: async (sql, params = []) => {
        const res = await tx.execute({ sql, args: params });
        const rows = res.rows.map(rowToObject(res.columns));
        return rows[0] || null;
      },
      run: async (sql, params = []) => {
        const res = await tx.execute({ sql, args: params });
        return { changes: res.rowsAffected, lastInsertRowid: res.lastInsertRowid };
      },
    };
    const result = await fn(helpers);
    await tx.commit();
    return result;
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

function rowToObject(columns) {
  return (row) => {
    const obj = {};
    columns.forEach((col, i) => { obj[col] = row[i]; });
    return obj;
  };
}

// --- schema setup (runs once at boot; safe to run every time) ---
export async function initSchema() {
  const statements = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS company (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL DEFAULT 'My Business',
  gstin TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  address TEXT DEFAULT '',
  invoice_prefix TEXT DEFAULT 'INV-',
  next_invoice_no INTEGER DEFAULT 1,
  purchase_prefix TEXT DEFAULT 'PUR-',
  next_purchase_no INTEGER DEFAULT 1,
  low_stock_default INTEGER DEFAULT 5,
  currency TEXT DEFAULT '₹'
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  unit TEXT DEFAULT 'PCS',
  hsn_code TEXT DEFAULT '',
  sale_price REAL NOT NULL DEFAULT 0,
  purchase_price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 0,
  stock_qty REAL NOT NULL DEFAULT 0,
  low_stock_alert REAL NOT NULL DEFAULT 5,
  created_at TEXT DEFAULT (datetime('now')),
  is_active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS parties (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('customer','supplier','both')),
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  gstin TEXT DEFAULT '',
  address TEXT DEFAULT '',
  opening_balance REAL NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  is_active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('sale','purchase')),
  invoice_no TEXT NOT NULL,
  party_id TEXT REFERENCES parties(id) ON DELETE SET NULL,
  invoice_date TEXT NOT NULL,
  due_date TEXT,
  subtotal REAL NOT NULL DEFAULT 0,
  tax_total REAL NOT NULL DEFAULT 0,
  discount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  paid_amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('paid','partial','unpaid')),
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS invoice_items (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  item_id TEXT REFERENCES items(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  qty REAL NOT NULL,
  unit_price REAL NOT NULL,
  tax_rate REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  invoice_id TEXT REFERENCES invoices(id) ON DELETE CASCADE,
  party_id TEXT REFERENCES parties(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('in','out')),
  amount REAL NOT NULL,
  mode TEXT DEFAULT 'cash',
  payment_date TEXT NOT NULL,
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS stock_adjustments (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  change_qty REAL NOT NULL,
  reason TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);
`.split(';').map(s => s.trim()).filter(Boolean);

  for (const stmt of statements) {
    await client.execute(stmt);
  }

  const companyRow = await dbGet('SELECT * FROM company WHERE id = 1');
  if (!companyRow) {
    await dbRun(`INSERT INTO company (id, name) VALUES (1, 'My Business')`);
  }
}
