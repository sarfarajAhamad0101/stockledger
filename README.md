# StockLedger — Inventory & Billing App

A self-hosted inventory management and billing web app inspired by Vyapar, built with:

- **Frontend:** React (Vite) + Tailwind CSS
- **Backend:** Node.js + Express (REST API), with login authentication
- **Database:** Turso (a free, cloud-hosted SQLite) — accessible from anywhere, data is never lost
- **Hosting:** Render (free tier) — gives you one link that works on any phone, tablet, or computer

## Features

- **Login** — a single shop-owner login protects all your data
- **Dashboard** — sales/purchase totals, receivables & payables, stock value, 7-day sales trend, low-stock alerts
- **Items & Stock** — categories, sale/purchase price, tax rate, HSN code, low-stock alerts, manual stock adjustments
- **Parties** — customers & suppliers with running balances and a per-party ledger
- **Sale Invoices & Purchase Bills** — multi-line items, auto tax calculation, discounts, partial payments, automatic stock updates
- **Payments** — track money in/out, auto-updates invoice status (unpaid/partial/paid)
- **Reports** — sales, purchases, stock valuation
- **Works on mobile** — open the link in any phone browser

---

## 🚀 Deploy it online (so it works on your phone) — step by step

This takes about 15–20 minutes the first time. You only do this once. Two free accounts are needed: **Turso** (database) and **Render** (hosting), plus a free **GitHub** account to hold the code.

### Step 1 — Put the code on GitHub

> ⚠️ Use the **fresh zip file** from this message, not the folder on your computer where you already ran `npm install` — that folder now contains a heavy `node_modules` folder that should **not** be uploaded to GitHub. If you only have the local folder, delete the `node_modules` folder inside both `backend` and `frontend` before continuing.

1. Go to [github.com](https://github.com) and sign up for a free account (if you don't have one).
2. Once logged in, click the **+** icon (top right) → **New repository**.
3. Name it `stockledger` (or anything you like), leave it **Public** or **Private**, and click **Create repository**.
4. On the new repo page, click **uploading an existing file**.
5. Open the `inventory-app` folder you downloaded, select **everything inside it** (the `frontend` folder, `backend` folder, `README.md`, `render.yaml`), and drag them all into the browser upload box.
6. Scroll down and click **Commit changes**.

### Step 2 — Create your free database on Turso

1. Go to [turso.tech](https://turso.tech) and sign up for a free account.
2. In the Turso dashboard, click **Create Database**.
3. Give it a name (e.g. `myshop`) and pick the region closest to you. Click **Create**.
4. Once created, open the database and find the **Connect** section. Note down two things:
   - The **Database URL** (starts with `libsql://...`)
   - An **Auth Token** (click "Create Token" if you don't see one already)
   Keep these two values safe — you'll paste them into Render in Step 3.

### Step 3 — Deploy on Render

1. Go to [render.com](https://render.com) and sign up for a free account (you can sign up directly with your GitHub account — no credit card needed).
2. Click **New +** → **Blueprint**.
3. Connect your GitHub account if asked, then select the `stockledger` repository you created in Step 1.
4. Render will find the `render.yaml` file automatically and show a form asking for these values — fill them in:
   - `TURSO_DATABASE_URL` → paste the Database URL from Step 2
   - `TURSO_AUTH_TOKEN` → paste the Auth Token from Step 2
   - `SHOP_USERNAME` → choose a username you'll use to log in (e.g. `owner`)
   - `SHOP_PASSWORD` → choose a password you'll use to log in
   - `JWT_SECRET` is filled in automatically — leave it as is
5. Click **Apply** / **Deploy**. Render will build and start the app — this takes 3–5 minutes the first time.
6. Once it says **Live**, click the link at the top of the page (something like `https://stockledger-xxxx.onrender.com`). **This is your permanent app link** — bookmark it, and open it on your phone too.

### Step 4 — Log in and set up your shop

1. Open your Render link on any device.
2. Log in with the `SHOP_USERNAME` / `SHOP_PASSWORD` you set in Step 3.
3. Go to **Settings** and fill in your business name, GSTIN, invoice prefixes.
4. Go to **Items & Stock** and add your products.
5. Go to **Parties** and add your customers/suppliers.
6. Start billing from **Sale Invoices → New Sale**.

### A couple of things to know

- **First load can be slow.** Render's free plan "sleeps" the app after 15 minutes of no use, so the very first request after a gap takes 30–60 seconds to wake up. After that, it's fast. If this bothers you later, Render's paid plan (~$7/month) removes this delay — but it's optional.
- **Your data is always safe** — it lives in Turso's cloud, completely separate from Render, so it's never lost even if the app "sleeps" or redeploys.
- **Only you can log in** — anyone without your username/password cannot see your data.
- To change your password later, update `SHOP_PASSWORD` in Render's **Environment** tab for your service and save — the app updates the login automatically on next restart.

---

## 💻 Running it on your own computer instead (optional)

If you ever want to run it locally instead of (or in addition to) the hosted version:

```bash
# backend
cd backend
npm install
cp .env.example .env   # then fill in your Turso URL/token and login details
npm start

# in a second terminal
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Project structure

```
inventory-app/
├── render.yaml        Render one-click deployment config
├── backend/            Express API + Turso (cloud SQLite) + login auth
│   └── src/
│       ├── db/          database schema & connection
│       ├── routes/      items, categories, parties, invoices, payments, dashboard, company, auth
│       └── server.js
└── frontend/           React app (Vite)
    └── src/
        ├── api/          axios client (handles login token automatically)
        ├── components/   shared layout, login guard, UI primitives
        ├── pages/        Dashboard, Items, Parties, Invoices, Payments, Reports, Settings, Login
        └── lib/          formatting helpers
```
