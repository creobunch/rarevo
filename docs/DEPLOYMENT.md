# 🚀 Production Deployment Guide

The store runs in one of two shapes, chosen by `DB_PROVIDER`:

| | **A. Self-contained (MySQL)** | **B. Vercel + Supabase** |
|---|---|---|
| Hosting | Any Node.js host with MySQL, e.g. Hostinger | Vercel |
| Database | MySQL 8 / MariaDB 10.11 (`db/migrations/`) | Supabase Postgres (`supabase/migrations/`) |
| Accounts | Own `users` / `sessions` tables | Supabase Auth |
| Uploads | Server disk (`STORAGE_DIR`), served from `/media` | Supabase Storage |
| Email | SMTP (e.g. the host's mailbox) or Resend | Resend or SMTP |

---

# A. Self-contained on Hostinger (MySQL)

Everything (app, database, uploads, email, domain) lives on one Hostinger
plan with Node.js web app support. Nothing else to pay for.

### A1. Create the database
hPanel → **Databases → MySQL Databases**: create a database and user. Note the
full names Hostinger gives them (`u123456789_store`, etc.) and the password.

### A2. Create the tables
Either:
- hPanel → **phpMyAdmin** → select the database → **Import**
  `db/migrations/001_init.sql`, then `002_email_change_tokens.sql`, in order; or
- from a machine allowed to connect (hPanel → **Remote MySQL**, or over SSH):

  ```bash
  DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/DBNAME npm run db:migrate:mysql
  ```

  The runner records each file in `schema_migrations` and applies only new
  ones, so re-running it after a pull is safe. (A phpMyAdmin import is not
  recorded; run later migrations the same way you ran the first.)

### A3. Make a folder for uploads
Uploads must live **outside** the app folder, because each deploy replaces the
app folder. Create the Node.js website first (A5), then open its **File Manager**
and create `store-media` next to `public_html` (beside the `DO_NOT_UPLOAD_HERE`
file). The File Manager is rooted at the site's domain folder, not the home
folder, so the absolute path — the value of `STORAGE_DIR` — is
`/home/u123456789/domains/<domain>/store-media`.

### A4. Create the mailbox
hPanel → **Emails**: create e.g. `orders@yourdomain.com`. SMTP host is
`smtp.hostinger.com`, port `465`.

### A5. Deploy the app
hPanel → **Websites → Add website → Web app (Node.js)**, connect the GitHub repo
and branch. Build command `npm run build`, start command `npm start`, Node 22.
A plain PHP website with Git deployment does **not** work: it only copies the
repository into `public_html` (serving its files publicly) and shows 403.

Set the environment variables there (never commit them). The build prerenders
pages from the database, so the `DB_*` variables must be correct before the
first build. hPanel writes them to a `.env` file, so keep `#`, `$`, quotes and
spaces out of `DB_PASSWORD`: `#` starts a comment and `$` is expanded as a
variable, which silently empties the value ("using password: NO").

| Variable | Value |
|---|---|
| `DB_PROVIDER` | `mysql` |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | from A1 |
| `STORAGE_DIR` | from A3 |
| `EMAIL_PROVIDER` | `smtp` |
| `SMTP_HOST` / `SMTP_PORT` | `smtp.hostinger.com` / `465` |
| `SMTP_USER` / `SMTP_PASSWORD` | the mailbox from A4 |
| `EMAIL_FROM` | e.g. `Store Name <orders@yourdomain.com>` |
| `NEXT_PUBLIC_SITE_URL` | `https://yourdomain.com` |
| `APP_MODE` / `NEXT_PUBLIC_APP_MODE` | `production` (or `demo` before payments are set up) |

Plus the store identity and payment variables from `.env.example`. No
`SUPABASE_*` variable is needed.

### A6. Load the catalog
`npm run catalog:import:mysql` reads a product CSV, creates missing
categories, and copies photos into `STORAGE_DIR` (the script header lists the
columns and options). Re-running updates products by SKU and never resets stock.

- **With SSH:** run it on the server with the production `DB_*` and `STORAGE_DIR`.
- **Without SSH:** run it on your computer against the database (Remote MySQL)
  with `STORAGE_DIR` set to a local folder, then zip that folder, upload it to
  the server's `STORAGE_DIR` with File Manager and extract it there.
- **Without SSH or Remote MySQL:** run it against a fresh, migrated local
  database, export the catalog with
  `mysqldump --no-create-info --complete-insert --skip-triggers DB categories products product_images`,
  import that file in phpMyAdmin, and upload the photos as above.

### A7. Create the first admin
Register an account on the live site, then, with database access:

```bash
npm run user:role:mysql -- you@yourdomain.com admin
```

The role applies on the next request; `/admin` is then available.

### A8. Backups
hPanel backs up the database and the home folder. Keep `STORAGE_DIR` inside
the home folder so uploads are included, and download both before large changes.

---

# B. Vercel + Supabase

## 1. Prerequisites
- A GitHub repository with this codebase
- A [Vercel](https://vercel.com) account
- A [Supabase](https://supabase.com) account
- A [Razorpay](https://razorpay.com) Live/Test Merchant Account

---

## 2. Step-by-Step Deployment

### Step 1: Provision Supabase Database
1. Go to [database.new](https://database.new) and create a new project.
2. Under **Project Settings > API**, copy the following values:
   - `Project URL`
   - `anon public key`
   - `service_role secret key`
3. Apply **every** migration in `supabase/migrations/`, in filename order.
   Filename order is the dependency order — later files alter tables the
   earlier ones create, so a run out of order fails.

   | # | File | What it adds |
   |---|---|---|
   | 1 | `20260101000000_init_schema.sql` | Tables, enums, base RLS |
   | 2 | `20260102000000_rls_hardening.sql` | Tightened row-level policies |
   | 3 | `20260103000000_currency_aed.sql` | Currency default and backfill |
   | 4 | `20260104000000_admin_change_log.sql` | Admin audit trail |
   | 5 | `20260105000000_privilege_escalation_fix.sql` | Role-escalation fix |
   | 6 | `20260106000000_merchandising_and_growth.sql` | Merchandising tables |
   | 7 | `20260107000000_product_badges_and_swatches.sql` | Badges and swatches |

   Either paste each file into the Supabase **SQL Editor** in this order, or,
   with `DATABASE_URL` set, run them from a shell:

   ```bash
   for f in supabase/migrations/*.sql; do npm run db:migrate "$f" || break; done
   ```

   > Applying only the first file leaves a store with no RLS hardening, an
   > unpatched privilege-escalation path, the wrong currency default and no
   > merchandising tables. The storefront will still boot, which is what makes
   > this worth stating: the failure is silent.

   Verify before continuing — this should report 25:

   ```bash
   npm run db:query "select count(*) from information_schema.tables where table_schema='public' and table_type='BASE TABLE'"
   ```

4. Create a public storage bucket named `ecommerce-assets` under **Storage**.

### Step 2: Configure Vercel Project
1. Go to [Vercel Dashboard](https://vercel.com/dashboard) and click **Add New > Project**.
2. Select your GitHub repository.
3. Configure Environment Variables:
   - `NEXT_PUBLIC_SITE_URL`: `https://your-custom-domain.com`
   - `NEXT_PUBLIC_SUPABASE_URL`: `https://your-project.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: `your-anon-key`
   - `SUPABASE_SERVICE_ROLE_KEY`: `your-service-role-key`
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID`: `rzp_live_your_key`
   - `RAZORPAY_KEY_SECRET`: `your_live_secret`
   - `RAZORPAY_WEBHOOK_SECRET`: `your_webhook_secret`
   - `DEFAULT_PAYMENT_PROVIDER`: `razorpay`
4. Click **Deploy**.

### Step 3: Setup Razorpay Webhooks
1. In Razorpay Dashboard > **Settings > Webhooks > Add New Webhook**.
2. Set Webhook URL: `https://your-custom-domain.com/api/payments/webhook`.
3. Set Secret: (matches `RAZORPAY_WEBHOOK_SECRET`).
4. Select active events:
   - `payment.captured`
   - `payment.failed`
   - `refund.processed`
