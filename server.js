/**
 * Steny Bake — order API: saves orders locally and returns a WhatsApp deep link
 * (customer sends the pre-filled message to your number from the WhatsApp app).
 *
 * WhatsApp number: set WHATSAPP_PHONE to digits only, country code + national
 * (no +, spaces, or dashes). Default uses +91 9626374509 → 919626374509.
 */
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
/** Full international number for https://wa.me/ — default: India 91 + 9626374509 */
const WHATSAPP_PHONE = (process.env.WHATSAPP_PHONE || "919626374509").replace(/\D/g, "");

app.use(express.json({ limit: "128kb" }));
app.use(express.static(__dirname));

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readOrders() {
  try {
    return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
  } catch {
    return [];
  }
}

function saveOrder(order) {
  ensureDataDir();
  const orders = readOrders();
  if (!Array.isArray(orders)) {
    throw new Error("Invalid orders file");
  }
  orders.push(order);
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), "utf8");
}

function buildWhatsAppText(body) {
  const name = body.name?.trim() || "";
  const email = body.email?.trim() || "";
  const phone = body.phone?.trim() || "—";
  const items = body.items?.trim() || "—";
  const message = body.message?.trim() || "";
  return [
    "*New order — Steny Bake*",
    "",
    `Name: ${name}`,
    `Email: ${email}`,
    `Phone: ${phone}`,
    "",
    `Items: ${items}`,
    "",
    `Note / delivery: ${message}`,
  ].join("\n");
}

app.post("/api/order", (req, res) => {
  const body = req.body || {};
  const name = body.name?.trim();
  const email = body.email?.trim();
  const message = body.message?.trim();

  if (!name || !email || !message) {
    return res.status(400).json({
      ok: false,
      error: "Name, email, and message (order details) are required.",
    });
  }

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailOk) {
    return res.status(400).json({ ok: false, error: "Please enter a valid email address." });
  }

  const orderRecord = {
    name,
    email,
    phone: body.phone?.trim() || "",
    items: body.items?.trim() || "",
    message,
    receivedAt: new Date().toISOString(),
  };

  try {
    saveOrder(orderRecord);
  } catch (err) {
    console.error("saveOrder:", err);
    return res.status(500).json({ ok: false, error: "Could not save your order. Try again." });
  }

  const text = buildWhatsAppText(orderRecord);
  const whatsappUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(text)}`;

  res.json({ ok: true, whatsappUrl });
});

app.listen(PORT, () => {
  console.log(`Steny Bake running at http://localhost:${PORT}`);
  console.log(`Orders saved to ${ORDERS_FILE}`);
  console.log(`WhatsApp (wa.me) target: ${WHATSAPP_PHONE}`);
});
