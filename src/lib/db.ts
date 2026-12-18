// Database access (server only).
//
// - DATABASE_URL set (production): a hosted PostgreSQL database, e.g. Neon or Supabase.
// - Not set (local development): PGlite, a real PostgreSQL that runs inside the
//   project and stores its data in ./.data/pglite (git-ignored).
//
// Both speak the same SQL, so the code below works unchanged on either.
import { mkdir } from "node:fs/promises";
import path from "node:path";

export type Query = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

type Db = {
  query: Query;
  transaction: <T>(fn: (query: Query) => Promise<T>) => Promise<T>;
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS bookings (
  id              SERIAL PRIMARY KEY,
  reference       TEXT UNIQUE NOT NULL,
  stay_slug       TEXT NOT NULL,
  check_in        DATE NOT NULL,
  check_out       DATE NOT NULL,
  adults          INT NOT NULL,
  children        INT NOT NULL DEFAULT 0,
  guest_name      TEXT NOT NULL,
  guest_email     TEXT NOT NULL,
  guest_phone     TEXT NOT NULL,
  guest_country   TEXT NOT NULL DEFAULT '',
  arrival_time    TEXT NOT NULL DEFAULT '',
  requests        TEXT NOT NULL DEFAULT '',
  extras          JSONB NOT NULL DEFAULT '[]',
  experiences     JSONB NOT NULL DEFAULT '[]',
  offer           TEXT,
  payment_method  TEXT NOT NULL,
  total_cents     INT NOT NULL,
  advance_cents   INT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending',
  payment_status  TEXT NOT NULL DEFAULT 'unpaid',
  transaction_id  TEXT,
  admin_notes     TEXT NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bookings_dates_idx ON bookings (check_in, check_out);
-- kind: 'booking', or 'block' for dates closed by staff (maintenance, private use)
-- source: where the booking came from (website, phone, whatsapp, walk-in, ...)
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS meal_plan TEXT NOT NULL DEFAULT 'BB';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'booking';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'website';
-- language: the website language the guest booked in (their emails, receipt and bill use it)
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'en';

-- Guest reviews (published after approval) and private feedback (team only)
CREATE TABLE IF NOT EXISTS reviews (
  id                SERIAL PRIMARY KEY,
  kind              TEXT NOT NULL,
  rating            INT NOT NULL,
  categories        JSONB NOT NULL DEFAULT '{}',
  title             TEXT NOT NULL DEFAULT '',
  text              TEXT NOT NULL,
  name              TEXT NOT NULL,
  email             TEXT NOT NULL,
  origin            TEXT NOT NULL DEFAULT '',
  stayed_on         TEXT NOT NULL DEFAULT '',
  trip_type         TEXT NOT NULL DEFAULT '',
  stay_slug         TEXT NOT NULL DEFAULT '',
  booking_reference TEXT NOT NULL DEFAULT '',
  status            TEXT NOT NULL DEFAULT 'pending',
  reply             TEXT NOT NULL DEFAULT '',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Staff accounts for /admin. role: 'owner' (can manage staff) or 'staff'.
-- session_version goes up on a password reset, which signs that person out everywhere.
CREATE TABLE IF NOT EXISTS staff (
  id              SERIAL PRIMARY KEY,
  name            TEXT NOT NULL,
  email           TEXT UNIQUE NOT NULL,
  password_hash   TEXT NOT NULL,
  role            TEXT NOT NULL DEFAULT 'staff',
  active          BOOLEAN NOT NULL DEFAULT true,
  session_version INT NOT NULL DEFAULT 1,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Two-step verification (authenticator app). totp_last_step stops a code being used twice.
ALTER TABLE staff ADD COLUMN IF NOT EXISTS totp_secret TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS totp_last_step BIGINT NOT NULL DEFAULT 0;

-- One row per admin sign-in, so signing out ends that session on the server too.
CREATE TABLE IF NOT EXISTS admin_sessions (
  id          TEXT PRIMARY KEY,
  staff_id    INT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ
);

-- Who did what in /admin. target: a booking reference, "review:<id>" or a staff email.
CREATE TABLE IF NOT EXISTS activity_log (
  id          SERIAL PRIMARY KEY,
  staff_name  TEXT NOT NULL,
  action      TEXT NOT NULL,
  target      TEXT NOT NULL DEFAULT '',
  details     TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS activity_log_target_idx ON activity_log (target);

-- Photos staff uploaded in /admin (stored on Cloudinary; this is the list of them).
CREATE TABLE IF NOT EXISTS uploaded_photos (
  id           SERIAL PRIMARY KEY,
  url          TEXT UNIQUE NOT NULL,
  public_id    TEXT NOT NULL,
  width        INT NOT NULL DEFAULT 0,
  height       INT NOT NULL DEFAULT 0,
  uploaded_by  TEXT NOT NULL DEFAULT '',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Guest check-in forms filled at Reception (/admin/check-in). form: the fields of the
-- printed form, including both signatures as small PNG images.
CREATE TABLE IF NOT EXISTS guest_checkins (
  id                 SERIAL PRIMARY KEY,
  booking_reference  TEXT NOT NULL DEFAULT '',
  guest_name         TEXT NOT NULL DEFAULT '',
  arrival_date       TEXT NOT NULL DEFAULT '',
  form               JSONB NOT NULL,
  created_by         TEXT NOT NULL DEFAULT '',
  updated_by         TEXT NOT NULL DEFAULT '',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS guest_checkins_booking_idx ON guest_checkins (booking_reference);
-- A walk-in guest can fill their part on their own phone through a secret link (QR code).
ALTER TABLE guest_checkins ADD COLUMN IF NOT EXISTS guest_token TEXT;
ALTER TABLE guest_checkins ADD COLUMN IF NOT EXISTS guest_token_expires TIMESTAMPTZ;
ALTER TABLE guest_checkins ADD COLUMN IF NOT EXISTS guest_submitted_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS guest_checkins_token_idx ON guest_checkins (guest_token);

-- A guest's room bill (folio) while they stay: the QR code they order with, and the
-- payment taken at check-out. One per booking.
CREATE TABLE IF NOT EXISTS guest_folios (
  booking_reference  TEXT PRIMARY KEY,
  token              TEXT UNIQUE NOT NULL,
  created_by         TEXT NOT NULL DEFAULT '',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at          TIMESTAMPTZ,
  closed_by          TEXT NOT NULL DEFAULT '',
  paid_cents         INT NOT NULL DEFAULT 0,
  paid_method        TEXT NOT NULL DEFAULT '',
  paid_currency      TEXT NOT NULL DEFAULT 'USD',
  paid_rate          NUMERIC
);

-- Food, drinks, activities and services ordered during the stay. Only accepted (or done)
-- orders are on the bill. source: 'guest' (QR code) or 'staff' (cashier).
-- status: new -> accepted -> done, or cancelled.
CREATE TABLE IF NOT EXISTS folio_orders (
  id                 SERIAL PRIMARY KEY,
  booking_reference  TEXT NOT NULL,
  source             TEXT NOT NULL,
  status             TEXT NOT NULL DEFAULT 'new',
  lines              JSONB NOT NULL,
  total_cents        INT NOT NULL,
  note               TEXT NOT NULL DEFAULT '',
  created_by         TEXT NOT NULL DEFAULT '',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_by        TEXT NOT NULL DEFAULT '',
  accepted_at        TIMESTAMPTZ,
  done_at            TIMESTAMPTZ,
  cancelled_at       TIMESTAMPTZ,
  cancel_reason      TEXT NOT NULL DEFAULT '',
  guest_notified     TEXT NOT NULL DEFAULT ''
);
-- The service charge % used on the bill at check-out (NULL = none), so later changes to the
-- setting don't change bills already paid.
ALTER TABLE guest_folios ADD COLUMN IF NOT EXISTS service_rate NUMERIC;
CREATE INDEX IF NOT EXISTS folio_orders_booking_idx ON folio_orders (booking_reference);
CREATE INDEX IF NOT EXISTS folio_orders_status_idx ON folio_orders (status, created_at);

-- Activities booked for a day and time (kayaking, ATV, pool table...). From the booking form
-- (source 'booking'), the guest's QR code ('guest') or the cashier ('staff'); order_id links
-- the ones ordered during the stay. day / start_time are empty until a time is chosen.
-- A row stops holding its time when its booking or order is cancelled, or state = 'cancelled'.
CREATE TABLE IF NOT EXISTS activity_bookings (
  id                 SERIAL PRIMARY KEY,
  booking_reference  TEXT NOT NULL,
  experience_slug    TEXT NOT NULL,
  title              TEXT NOT NULL,
  units              INT NOT NULL DEFAULT 1,
  minutes            INT NOT NULL,
  day                DATE,
  start_time         TEXT,
  state              TEXT NOT NULL DEFAULT 'booked',
  source             TEXT NOT NULL,
  order_id           INT,
  updated_by         TEXT NOT NULL DEFAULT '',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS activity_bookings_day_idx ON activity_bookings (day, experience_slug);
CREATE INDEX IF NOT EXISTS activity_bookings_booking_idx ON activity_bookings (booking_reference);

-- Prices and offers changed in /admin/prices. key: 'stays', 'offers', 'extras' or 'experiences'.
-- A missing row means the defaults in src/data/placeholder.ts are used.
CREATE TABLE IF NOT EXISTS site_content (
  key         TEXT PRIMARY KEY,
  value       JSONB NOT NULL,
  updated_by  TEXT NOT NULL DEFAULT '',
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The website's other languages for text staff typed in the admin (src/lib/content-translations.ts).
-- source: the English text exactly as saved; lang: a website language such as 'si' or 'ja'.
-- by_staff: corrected by hand in /admin/translations, so automatic translation leaves it alone.
CREATE TABLE IF NOT EXISTS content_translations (
  source      TEXT NOT NULL,
  lang        TEXT NOT NULL,
  text        TEXT NOT NULL,
  by_staff    BOOLEAN NOT NULL DEFAULT false,
  updated_by  TEXT NOT NULL DEFAULT '',
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (source, lang)
);
`;

async function createDb(): Promise<Db> {
  if (process.env.DATABASE_URL) {
    const { default: postgres } = await import("postgres");
    const sql = postgres(process.env.DATABASE_URL, { max: 5, prepare: false });
    const wrap = (runner: { unsafe: (t: string, p?: never[]) => Promise<unknown> }): Query =>
      (async (text: string, params: unknown[] = []) => (await runner.unsafe(text, params as never[])) as never) as Query;
    const db: Db = {
      query: wrap(sql),
      transaction: (fn) => sql.begin((tx) => fn(wrap(tx))) as never,
    };
    await sql.unsafe(SCHEMA);
    return db;
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const dataDir = path.join(process.cwd(), ".data", "pglite");
  await mkdir(dataDir, { recursive: true });
  const pg = new PGlite(dataDir);
  const db: Db = {
    query: (async (text: string, params: unknown[] = []) => (await pg.query(text, params)).rows) as Query,
    transaction: (fn) => pg.transaction((tx) => fn((async (text: string, params: unknown[] = []) => (await tx.query(text, params)).rows) as Query)),
  };
  await pg.exec(SCHEMA);
  return db;
}

// One shared connection (kept across hot reloads in development).
const globalForDb = globalThis as unknown as { __kvDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  globalForDb.__kvDb ??= createDb().catch((error) => {
    globalForDb.__kvDb = undefined;
    throw error;
  });
  return globalForDb.__kvDb;
}
