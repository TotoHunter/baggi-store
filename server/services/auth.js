/* Server-side account sessions.
   Passwords are one-way hashed with scrypt + a random salt. Session tokens are
   random; only their SHA-256 digest is stored, in an HttpOnly cookie. */
const crypto = require("crypto");
const storage = require("./storage");

const COOKIE = "baggi_session";
const SESSION_DAYS = 30;

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(String(password), salt, 64);
  return "scrypt$" + salt.toString("hex") + "$" + derived.toString("hex");
}

function verifyPassword(password, stored) {
  try {
    const parts = String(stored || "").split("$");
    if (parts.length !== 3 || parts[0] !== "scrypt") return false;
    const salt = Buffer.from(parts[1], "hex");
    const expected = Buffer.from(parts[2], "hex");
    if (!expected.length) return false;
    const actual = crypto.scryptSync(String(password), salt, expected.length);
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch (err) {
    return false;
  }
}

function tokenHash(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

function parseCookies(header) {
  const out = {};
  String(header || "").split(";").forEach(function (part) {
    const i = part.indexOf("=");
    if (i < 0) return;
    const key = part.slice(0, i).trim();
    if (!key) return;
    try { out[key] = decodeURIComponent(part.slice(i + 1).trim()); }
    catch (err) { out[key] = part.slice(i + 1).trim(); }
  });
  return out;
}

function readToken(req) {
  return parseCookies(req.headers.cookie)[COOKIE] || "";
}

function secureFlag() {
  return process.env.NODE_ENV === "production" || process.env.FORCE_HTTPS === "1"
    ? " Secure;"
    : "";
}

function setCookie(res, token) {
  res.set(
    "Set-Cookie",
    COOKIE + "=" + token + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
      SESSION_DAYS * 86400 + ";" + secureFlag()
  );
}

function clearCookie(res) {
  res.set(
    "Set-Cookie",
    COOKIE + "=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0;" + secureFlag()
  );
}

async function issueSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  await storage.createSession({
    tokenHash: tokenHash(token),
    userId: userId,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString()
  });
  return token;
}

async function currentUser(req) {
  const token = readToken(req);
  if (!token) return null;
  const digest = tokenHash(token);
  const session = await storage.findSession(digest);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    await storage.deleteSession(digest);
    return null;
  }
  const user = await storage.findUserById(session.userId);
  if (!user) return null;
  return publicUser(user);
}

/* One-time verification and password-reset tokens. Only the digest is stored. */
async function issueAccountToken(userId, kind, hours) {
  const token = crypto.randomBytes(32).toString("hex");
  await storage.createAccountToken({
    tokenHash: tokenHash(token),
    kind: kind,
    userId: userId,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()
  });
  return token;
}

function isVerified(user) {
  // Accounts created before verification existed are treated as verified so
  // existing customers are not locked out.
  return !user || user.emailVerified !== false;
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: isVerified(user)
  };
}

module.exports = {
  COOKIE, hashPassword, verifyPassword, tokenHash, readToken,
  setCookie, clearCookie, issueSession, currentUser,
  issueAccountToken, isVerified, publicUser
};
