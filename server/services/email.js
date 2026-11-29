/* Outbound account email.
   Configure either EMAIL_WEBHOOK_URL (any JSON webhook that accepts
   {to, subject, text, html}) or SMTP_HOST / SMTP_PORT / SMTP_USER /
   SMTP_PASS / SMTP_FROM. Without either, development logs the links and
   production returns false so callers can show a clear message. */
const axios = require("axios");

function siteUrl() {
  const explicit = String(process.env.PUBLIC_SITE_URL || "").trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const configured = String(process.env.FRONTEND_ORIGIN || "").split(",")[0].trim();
  return configured.replace(/\/$/, "");
}

function configured() {
  return Boolean(
    process.env.EMAIL_WEBHOOK_URL ||
    (process.env.SMTP_HOST && process.env.SMTP_FROM)
  );
}

async function send(message) {
  const webhook = String(process.env.EMAIL_WEBHOOK_URL || "").trim();
  if (webhook) {
    const payload = Object.assign({}, message);
    const webhookSecret = String(process.env.EMAIL_WEBHOOK_SECRET || "").trim();
    if (webhookSecret) payload.secret = webhookSecret;
    try {
      await axios.post(webhook, payload, { timeout: 15000 });
      return true;
    } catch (err) {
      console.error("email webhook error", err.message);
      return false;
    }
  }

  const host = String(process.env.SMTP_HOST || "").trim();
  if (host) {
    const nodemailer = require("nodemailer");
    const configuredPort = Number(process.env.SMTP_PORT || 587);
    const auth = process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" }
      : undefined;
    const mail = {
      from: process.env.SMTP_FROM,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html
    };
    const transporter = (port, secure) => nodemailer.createTransport({
      host: host,
      port: port,
      secure: secure,
      auth: auth,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    });
    try {
      await transporter(configuredPort, configuredPort === 465).sendMail(mail);
      return true;
    } catch (err) {
      // Some platforms block outbound 587. Gmail also accepts implicit TLS on 465.
      if (configuredPort === 587) {
        try {
          await transporter(465, true).sendMail(mail);
          return true;
        } catch (fallbackErr) {
          console.error("smtp 465 error", fallbackErr.message);
        }
      }
      console.error("smtp send error", err.message);
      return false;
    }
  }

  if (process.env.NODE_ENV !== "production") {
    console.log("[email:dev] To: " + message.to + "\n" + message.text);
    return true;
  }
  console.warn("[email] Delivery is not configured. Set EMAIL_WEBHOOK_URL or SMTP_HOST.");
  return false;
}

async function sendVerification(user, token) {
  const link = siteUrl() + "/api/auth/verify?token=" + encodeURIComponent(token);
  return send({
    to: user.email,
    subject: "Verify your BAGGI email",
    text:
      "Hi " + user.name + ",\n\n" +
      "Confirm your email for your BAGGI account:\n" + link + "\n\n" +
      "This link expires in 24 hours. If you did not create this account, ignore this message.",
    html:
      "<p>Hi " + user.name + ",</p>" +
      "<p>Confirm your email for your BAGGI account:</p>" +
      '<p><a href="' + link + '">Verify my email</a></p>' +
      "<p>This link expires in 24 hours. If you did not create this account, ignore this message.</p>"
  });
}

async function sendPasswordReset(user, token) {
  const link = siteUrl() + "/reset-password.html?token=" + encodeURIComponent(token);
  return send({
    to: user.email,
    subject: "Reset your BAGGI password",
    text:
      "Hi " + user.name + ",\n\n" +
      "Use this link to choose a new password:\n" + link + "\n\n" +
      "This link expires in 1 hour and can be used once. If you did not request it, ignore this message.",
    html:
      "<p>Hi " + user.name + ",</p>" +
      "<p>Use this link to choose a new password:</p>" +
      '<p><a href="' + link + '">Reset my password</a></p>' +
      "<p>This link expires in 1 hour and can be used once. If you did not request it, ignore this message.</p>"
  });
}

module.exports = { configured, sendVerification, sendPasswordReset };
