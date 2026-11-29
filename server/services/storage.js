/* Order storage adapter.
   - With DATABASE_URL: orders and fulfilment claims live in Postgres, so they
     survive container restarts and deploys.
   - Without DATABASE_URL: the legacy JSON file is used. This is a development
     fallback only; Render's free tier filesystem is ephemeral.
   Fulfilment claims are atomic in both backends so a retried webhook cannot
   place a duplicate supplier order. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATA_DIR = path.join(__dirname, "..", "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const CLAIMS_DIR = path.join(DATA_DIR, "claims");

let pool = null;
let backend = "file";

(function selectBackend() {
  const url = String(process.env.DATABASE_URL || "").trim();
  if (!url) return;
  try {
    const { Pool } = require("pg");
    const ssl = process.env.PGSSLMODE === "disable" ? false : { rejectUnauthorized: false };
    pool = new Pool({
      connectionString: url,
      ssl,
      max: 3,
      connectionTimeoutMillis: 10000
    });
    backend = "postgres";
  } catch (err) {
    console.error("DATABASE_URL is set but the pg driver could not load:", err.message);
    pool = null;
    backend = "file";
  }
})();

function readFileOrders() {
  try {
    const parsed = JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function writeFileOrders(orders) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = ORDERS_FILE + "." + process.pid + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(orders, null, 2));
  fs.renameSync(tmp, ORDERS_FILE);
}

async function init() {
  if (backend === "file") {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(CLAIMS_DIR, { recursive: true });
    return;
  }
  await pool.query(
    "CREATE TABLE IF NOT EXISTS orders (" +
      "id text PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())"
  );
  await pool.query(
    "CREATE TABLE IF NOT EXISTS fulfillment_claims (" +
      "reference text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now())"
  );
  const existing = await pool.query("SELECT 1 FROM orders LIMIT 1");
  if (!existing.rowCount) {
    const legacy = readFileOrders();
    for (const order of legacy) await saveOrder(order);
    if (legacy.length) console.log("Migrated " + legacy.length + " file orders into Postgres.");
  }
}

async function readOrders() {
  if (backend === "postgres") {
    const result = await pool.query("SELECT data FROM orders ORDER BY updated_at DESC");
    return result.rows.map(function (row) { return row.data; });
  }
  return readFileOrders();
}

async function saveOrder(order) {
  if (!order || !order.id) throw new Error("Cannot save an order without an id");
  if (backend === "postgres") {
    await pool.query(
      "INSERT INTO orders (id, data, updated_at) VALUES ($1, $2, now()) " +
        "ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()",
      [order.id, JSON.stringify(order)]
    );
    return;
  }
  const orders = readFileOrders();
  const index = orders.findIndex(function (item) { return item.id === order.id; });
  if (index >= 0) orders[index] = order;
  else orders.push(order);
  writeFileOrders(orders);
}

async function claimFulfillment(reference) {
  if (!reference) return false;
  const key = crypto.createHash("sha256").update(String(reference)).digest("hex");
  if (backend === "postgres") {
    const result = await pool.query(
      "INSERT INTO fulfillment_claims (reference) VALUES ($1) ON CONFLICT DO NOTHING",
      [key]
    );
    return result.rowCount === 1;
  }
  fs.mkdirSync(CLAIMS_DIR, { recursive: true });
  try {
    const fd = fs.openSync(path.join(CLAIMS_DIR, key + ".claim"), "wx");
    try { fs.writeSync(fd, new Date().toISOString()); } finally { fs.closeSync(fd); }
    return true;
  } catch (err) {
    if (err.code === "EEXIST") return false;
    throw err;
  }
}

function status() {
  return { backend: backend, durable: backend === "postgres" };
}

module.exports = { init, readOrders, saveOrder, claimFulfillment, status };
