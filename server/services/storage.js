/* Order, account and session storage adapter.
   - With DATABASE_URL: orders, fulfilment claims, users and sessions live in
     Postgres, so they survive container restarts and deploys.
   - Without DATABASE_URL: JSON files are used. This is a development fallback
     only; Render's free tier filesystem is ephemeral.
   Fulfilment claims are atomic in both backends so a retried webhook cannot
   place a duplicate supplier order. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATA_DIR = path.join(__dirname, "..", "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const SESSIONS_FILE = path.join(DATA_DIR, "sessions.json");
const ACCOUNT_TOKENS_FILE = path.join(DATA_DIR, "account-tokens.json");
const CUSTOM_DESIGNS_FILE = path.join(DATA_DIR, "custom-designs.json");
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

function readJsonFile(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function writeJsonFile(file, rows) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = file + "." + process.pid + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(rows, null, 2));
  fs.renameSync(tmp, file);
}

function readFileOrders() { return readJsonFile(ORDERS_FILE); }
function writeFileOrders(orders) { writeJsonFile(ORDERS_FILE, orders); }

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
  await pool.query(
    "CREATE TABLE IF NOT EXISTS users (" +
      "id text PRIMARY KEY, data jsonb NOT NULL, email text UNIQUE NOT NULL, " +
      "created_at timestamptz NOT NULL DEFAULT now())"
  );
  await pool.query(
    "CREATE TABLE IF NOT EXISTS sessions (" +
      "token_hash text PRIMARY KEY, user_id text NOT NULL, " +
      "created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL)"
  );
  await pool.query(
    "CREATE TABLE IF NOT EXISTS account_tokens (" +
      "token_hash text PRIMARY KEY, kind text NOT NULL, user_id text NOT NULL, " +
      "created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL, " +
      "used_at timestamptz)"
  );
  await pool.query(
    "CREATE TABLE IF NOT EXISTS custom_designs (" +
      "id text PRIMARY KEY, data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now())"
  );
  const existing = await pool.query("SELECT 1 FROM orders LIMIT 1");
  if (!existing.rowCount) {
    const legacy = readFileOrders();
    for (const order of legacy) await saveOrder(order);
    if (legacy.length) console.log("Migrated " + legacy.length + " file orders into Postgres.");
  }
}

/* ---------- Orders ---------- */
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

/* ---------- Accounts ---------- */
async function findUserByEmail(email) {
  const key = String(email || "").trim().toLowerCase();
  if (!key) return null;
  if (backend === "postgres") {
    const result = await pool.query("SELECT data FROM users WHERE email = $1", [key]);
    return result.rowCount ? result.rows[0].data : null;
  }
  return readJsonFile(USERS_FILE).find(function (u) { return u.email === key; }) || null;
}

async function findUserById(id) {
  if (!id) return null;
  if (backend === "postgres") {
    const result = await pool.query("SELECT data FROM users WHERE id = $1", [id]);
    return result.rowCount ? result.rows[0].data : null;
  }
  return readJsonFile(USERS_FILE).find(function (u) { return u.id === id; }) || null;
}

/* Returns the created user, or null when the email is already registered. */
async function createUser(user) {
  if (!user || !user.id || !user.email) throw new Error("Invalid user record");
  if (backend === "postgres") {
    try {
      await pool.query(
        "INSERT INTO users (id, data, email) VALUES ($1, $2, $3)",
        [user.id, JSON.stringify(user), String(user.email).toLowerCase()]
      );
      return user;
    } catch (err) {
      if (err.code === "23505") return null; // duplicate email
      throw err;
    }
  }
  const users = readJsonFile(USERS_FILE);
  const email = String(user.email).toLowerCase();
  if (users.some(function (u) { return u.email === email; })) return null;
  users.push(user);
  writeJsonFile(USERS_FILE, users);
  return user;
}

async function createSession(session) {
  if (!session || !session.tokenHash) throw new Error("Invalid session record");
  if (backend === "postgres") {
    await pool.query(
      "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
      [session.tokenHash, session.userId, session.expiresAt]
    );
    return;
  }
  const sessions = readJsonFile(SESSIONS_FILE);
  sessions.push(session);
  writeJsonFile(SESSIONS_FILE, sessions);
}

async function findSession(tokenHash) {
  if (!tokenHash) return null;
  if (backend === "postgres") {
    const result = await pool.query(
      "SELECT token_hash, user_id, expires_at FROM sessions WHERE token_hash = $1",
      [tokenHash]
    );
    if (!result.rowCount) return null;
    const row = result.rows[0];
    return {
      tokenHash: row.token_hash,
      userId: row.user_id,
      expiresAt: row.expires_at instanceof Date ? row.expires_at.toISOString() : row.expires_at
    };
  }
  return readJsonFile(SESSIONS_FILE).find(function (s) { return s.tokenHash === tokenHash; }) || null;
}

async function deleteSession(tokenHash) {
  if (!tokenHash) return;
  if (backend === "postgres") {
    await pool.query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
    return;
  }
  const sessions = readJsonFile(SESSIONS_FILE).filter(function (s) { return s.tokenHash !== tokenHash; });
  writeJsonFile(SESSIONS_FILE, sessions);
}

async function deleteSessionsForUser(userId) {
  if (!userId) return;
  if (backend === "postgres") {
    await pool.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
    return;
  }
  writeJsonFile(SESSIONS_FILE, readJsonFile(SESSIONS_FILE).filter(function (s) {
    return s.userId !== userId;
  }));
}

/* ---------- Account lifecycle and one-time tokens ---------- */
function iso(value) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

async function updateUser(user) {
  if (!user || !user.id) throw new Error("Invalid user record");
  if (backend === "postgres") {
    await pool.query("UPDATE users SET data = $1 WHERE id = $2", [JSON.stringify(user), user.id]);
    return;
  }
  const users = readJsonFile(USERS_FILE);
  const index = users.findIndex(function (u) { return u.id === user.id; });
  if (index >= 0) users[index] = user;
  writeJsonFile(USERS_FILE, users);
}

/* Deletes the account and its sessions/tokens. Orders are kept for accounting
   records but their customer details are anonymised first. */
async function deleteUser(userId, email) {
  if (!userId) return;
  if (backend === "postgres") {
    await pool.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
    await pool.query("DELETE FROM account_tokens WHERE user_id = $1", [userId]);
    await pool.query("DELETE FROM users WHERE id = $1", [userId]);
  } else {
    writeJsonFile(SESSIONS_FILE, readJsonFile(SESSIONS_FILE).filter(function (s) {
      return s.userId !== userId;
    }));
    writeJsonFile(ACCOUNT_TOKENS_FILE, readJsonFile(ACCOUNT_TOKENS_FILE).filter(function (t) {
      return t.userId !== userId;
    }));
    writeJsonFile(USERS_FILE, readJsonFile(USERS_FILE).filter(function (u) {
      return u.id !== userId;
    }));
  }
  await anonymizeOrdersForUser(userId, email);
}

async function createAccountToken(record) {
  if (!record || !record.tokenHash || !record.kind || !record.userId) {
    throw new Error("Invalid account token");
  }
  if (backend === "postgres") {
    await pool.query(
      "INSERT INTO account_tokens (token_hash, kind, user_id, expires_at) VALUES ($1, $2, $3, $4)",
      [record.tokenHash, record.kind, record.userId, record.expiresAt]
    );
    return;
  }
  const tokens = readJsonFile(ACCOUNT_TOKENS_FILE);
  tokens.push(record);
  writeJsonFile(ACCOUNT_TOKENS_FILE, tokens);
}

function normalizeToken(row) {
  if (!row) return null;
  return {
    tokenHash: row.token_hash || row.tokenHash,
    kind: row.kind,
    userId: row.user_id || row.userId,
    createdAt: iso(row.created_at || row.createdAt),
    expiresAt: iso(row.expires_at || row.expiresAt),
    usedAt: iso(row.used_at || row.usedAt)
  };
}

async function findAccountToken(tokenHash, kind) {
  if (!tokenHash) return null;
  if (backend === "postgres") {
    const result = await pool.query(
      "SELECT * FROM account_tokens WHERE token_hash = $1 AND kind = $2",
      [tokenHash, kind]
    );
    return result.rowCount ? normalizeToken(result.rows[0]) : null;
  }
  const token = readJsonFile(ACCOUNT_TOKENS_FILE).find(function (t) {
    return t.tokenHash === tokenHash && t.kind === kind;
  });
  return normalizeToken(token);
}

/* Atomically marks a valid, unused, unexpired token as used. */
async function consumeAccountToken(tokenHash, kind) {
  if (!tokenHash) return null;
  if (backend === "postgres") {
    const result = await pool.query(
      "UPDATE account_tokens SET used_at = now() " +
        "WHERE token_hash = $1 AND kind = $2 AND used_at IS NULL AND expires_at > now() " +
        "RETURNING *",
      [tokenHash, kind]
    );
    return result.rowCount ? normalizeToken(result.rows[0]) : null;
  }
  const tokens = readJsonFile(ACCOUNT_TOKENS_FILE);
  const token = tokens.find(function (t) {
    return t.tokenHash === tokenHash && t.kind === kind;
  });
  if (!token || token.usedAt || new Date(token.expiresAt).getTime() <= Date.now()) return null;
  token.usedAt = new Date().toISOString();
  writeJsonFile(ACCOUNT_TOKENS_FILE, tokens);
  return normalizeToken(token);
}

async function deleteAccountTokensForUser(userId, kind) {
  if (!userId) return;
  if (backend === "postgres") {
    if (kind) {
      await pool.query("DELETE FROM account_tokens WHERE user_id = $1 AND kind = $2", [userId, kind]);
    } else {
      await pool.query("DELETE FROM account_tokens WHERE user_id = $1", [userId]);
    }
    return;
  }
  writeJsonFile(ACCOUNT_TOKENS_FILE, readJsonFile(ACCOUNT_TOKENS_FILE).filter(function (t) {
    return t.userId !== userId || (kind && t.kind !== kind);
  }));
}

async function anonymizeOrdersForUser(userId, email) {
  const orders = await readOrders();
  let changed = false;
  const key = String(email || "").toLowerCase();
  for (const order of orders) {
    const matches = (userId && order.userId === userId) ||
      (key && order.customer && String(order.customer.email || "").toLowerCase() === key);
    if (!matches) continue;
    order.customer = {
      name: "Deleted account",
      email: "deleted@example.invalid",
      phone: "",
      address: "",
      city: "",
      state: "",
      postcode: ""
    };
    delete order.userId;
    order.accountDeletedAt = new Date().toISOString();
    changed = true;
  }
  if (changed) writeFileOrders(orders);
}

/* ---------- Custom designs made on BAGGI ---------- */
async function saveCustomDesign(design) {
  if (!design || !design.id) throw new Error("Cannot save a custom design without an id");
  if (backend === "postgres") {
    await pool.query(
      "INSERT INTO custom_designs (id, data, created_at) VALUES ($1, $2, now()) " +
        "ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, created_at = now()",
      [design.id, JSON.stringify(design)]
    );
    return;
  }
  const designs = readJsonFile(CUSTOM_DESIGNS_FILE);
  const index = designs.findIndex(function (item) { return item.id === design.id; });
  if (index >= 0) designs[index] = design;
  else designs.push(design);
  writeJsonFile(CUSTOM_DESIGNS_FILE, designs);
}

async function getCustomDesign(id) {
  if (!id) return null;
  if (backend === "postgres") {
    const result = await pool.query("SELECT data FROM custom_designs WHERE id = $1", [id]);
    return result.rowCount ? result.rows[0].data : null;
  }
  return readJsonFile(CUSTOM_DESIGNS_FILE).find(function (item) { return item.id === id; }) || null;
}

function status() {
  return { backend: backend, durable: backend === "postgres" };
}

module.exports = {
  init, readOrders, saveOrder, claimFulfillment, status,
  saveCustomDesign, getCustomDesign,
  findUserByEmail, findUserById, createUser, updateUser, deleteUser,
  createSession, findSession, deleteSession, deleteSessionsForUser,
  createAccountToken, findAccountToken, consumeAccountToken,
  deleteAccountTokensForUser, anonymizeOrdersForUser
};
