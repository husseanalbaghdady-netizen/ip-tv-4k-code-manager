require("dotenv").config();
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const STORE = path.join(__dirname, "store.json");
if (!process.env.SESSION_SECRET || !process.env.ADMIN_PASSWORD_HASH) {
  console.error("Set SESSION_SECRET and ADMIN_PASSWORD_HASH in environment secrets.");
  process.exit(1);
}
function readStore() {
  try { return JSON.parse(fs.readFileSync(STORE, "utf8")); }
  catch { return { codes: [], subscribers: [], servers: [], logs: [] }; }
}
function saveStore(data) { fs.writeFileSync(STORE, JSON.stringify(data, null, 2)); }
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));
app.use(express.json({ limit: "20kb" }));
app.use(session({
  name: "ip4k.sid", secret: process.env.SESSION_SECRET,
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 }
}));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }));
app.use(express.static(path.join(__dirname, "public")));

function auth(req, res, next) {
  if (!req.session.admin) return res.status(401).json({ error: "يلزم تسجيل الدخول" });
  next();
}
app.post("/api/login", async (req, res) => {
  const username = String(req.body.username || "");
  const password = String(req.body.password || "");
  const okUser = username === (process.env.ADMIN_USERNAME || "admin");
  const okPass = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);
  if (!okUser || !okPass) return res.status(401).json({ error: "بيانات الدخول غير صحيحة" });
  req.session.admin = true;
  res.json({ ok: true });
});
app.post("/api/logout", auth, (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get("/api/me", (req, res) => res.json({ loggedIn: !!req.session.admin }));
app.get("/api/data", auth, (req, res) => {
  const s = readStore();
  res.json({ codes: s.codes, subscribers: s.subscribers, servers: s.servers, logs: s.logs });
});
app.post("/api/codes", auth, (req, res) => {
  const months = Number(req.body.months);
  if (![1,3,6,12].includes(months)) return res.status(400).json({ error: "المدة غير صالحة" });
  const code = "IP4K-" + Array.from({length:3},()=>Math.random().toString(36).slice(2,6).toUpperCase()).join("-");
  const expires = new Date(); expires.setMonth(expires.getMonth() + months);
  const s = readStore();
  s.codes.unshift({ id: Date.now(), code, months, createdAt: new Date().toISOString(), expiresAt: expires.toISOString(), status: "غير مستخدم" });
  s.logs.unshift({ at: new Date().toISOString(), action: "إنشاء كود اشتراك" });
  saveStore(s);
  res.json({ code });
});
app.post("/api/servers", auth, (req, res) => {
  const name = String(req.body.name || "").trim();
  const url = String(req.body.url || "").trim();
  if (!name || !url) return res.status(400).json({ error: "أدخل اسم السيرفر والرابط" });
  const s = readStore(); s.servers.unshift({ id: Date.now(), name, url }); saveStore(s);
  res.json({ ok: true });
});
app.post("/api/subscribers", auth, (req, res) => {
  const name = String(req.body.name || "").trim();
  const phone = String(req.body.phone || "").trim();
  if (!name) return res.status(400).json({ error: "اسم المشترك مطلوب" });
  const s = readStore();
  s.subscribers.unshift({ id: Date.now(), name, phone, username: String(req.body.username || ""), server: String(req.body.server || ""), startDate: String(req.body.startDate || ""), endDate: String(req.body.endDate || "") });
  saveStore(s); res.json({ ok: true });
});
// Deliberately no IPTV/Xtream activation endpoint: connect only through an official,
// documented API with authorization from the service owner.
app.get("/api/redeem", (_req, res) => res.status(503).json({ error: "التفعيل الآلي غير متاح: يلزم API رسمي موثق ومصرح به." }));
app.listen(PORT, "0.0.0.0", () => console.log(`IP TV 4K CODE MANAGER listening on ${PORT}`));
