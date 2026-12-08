const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// كلمات المرور (يفضل ضبطها من متغيرات البيئة في الاستضافة)
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin1234';
const TEAM_ACCESS_CODE = process.env.TEAM_ACCESS_CODE || 'team1234';

app.use(cors());
app.use(express.json());

// تخزين البيانات في ملف محلي
const DATA_FILE = path.join(__dirname, 'database.json');

function readDB() {
  if (!fs.existsSync(DATA_FILE)) {
    const initial = { bookings: [], supportTickets: [] };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { bookings: [], supportTickets: [] };
  }
}

function writeDB(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// إدارة الجلسات في الذاكرة
const adminTokens = new Set();
const teamTokens = new Set();

function authAdmin(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token || !adminTokens.has(token)) {
    return res.status(401).json({ error: 'غير مصرح. يرجى تسجيل دخول الإدارة' });
  }
  next();
}

function authTeam(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token || !teamTokens.has(token)) {
    return res.status(401).json({ error: 'غير مصرح. يرجى تسجيل دخول الفريق' });
  }
  next();
}

// ==========================================
// 1. مسارات العميل (index.html & track.html)
// ==========================================

// استقبال طلب حجز جديد
app.post('/api/orders', (req, res) => {
  const order = req.body;
  if (!order || !order.id) {
    return res.status(400).json({ error: 'بيانات الطلب غير مكتملة' });
  }
  const db = readDB();
  const existsIdx = db.bookings.findIndex(b => b.id === order.id);
  if (existsIdx > -1) {
    db.bookings[existsIdx] = order;
  } else {
    db.bookings.unshift(order);
  }
  writeDB(db);
  res.json({ ok: true, id: order.id });
});

// متابعة حالة الطلب (track.html)
app.get('/api/orders/track/:id', (req, res) => {
  const id = decodeURIComponent(req.params.id || '').trim().toUpperCase();
  const phone = String(req.query.phone || '').trim();
  const db = readDB();

  const order = db.bookings.find(b =>
    String(b.id || '').trim().toUpperCase() === id &&
    String(b.customerPhone || '').trim() === phone
  );

  if (!order) {
    return res.status(404).json({ error: 'لم يتم العثور على طلب مطابق لرقم الطلب والهاتف' });
  }
  res.json(order);
});

// استقبال رسائل الدعم الفني
app.post('/api/support', (req, res) => {
  const ticket = req.body;
  if (!ticket || !ticket.id) {
    return res.status(400).json({ error: 'بيانات الرسالة غير مكتملة' });
  }
  const db = readDB();
  db.supportTickets.unshift(ticket);
  writeDB(db);
  res.json({ ok: true, id: ticket.id });
});

// ==========================================
// 2. مسارات الإدارة (admin.html)
// ==========================================

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'كلمة مرور الإدارة غير صحيحة' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  adminTokens.add(token);
  res.json({ token });
});

app.get('/api/admin/state', authAdmin, (req, res) => {
  const db = readDB();
  res.json(db);
});

app.put('/api/admin/state', authAdmin, (req, res) => {
  const { bookings, supportTickets } = req.body || {};
  const db = readDB();
  if (Array.isArray(bookings)) db.bookings = bookings;
  if (Array.isArray(supportTickets)) db.supportTickets = supportTickets;
  writeDB(db);
  res.json({ ok: true });
});

// ==========================================
// 3. مسارات فريق العمل الميداني (team.html)
// ==========================================

app.post('/api/team/login', (req, res) => {
  const { code } = req.body || {};
  if (code !== TEAM_ACCESS_CODE) {
    return res.status(401).json({ error: 'رمز دخول الفريق غير صحيح' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  teamTokens.add(token);
  res.json({ token });
});

app.get('/api/team/orders', authTeam, (req, res) => {
  const db = readDB();
  // إرجاع الطلبات المؤكدة أو التي في الطريق أو المسندة لفريق
  const activeJobs = db.bookings.filter(b =>
    ['confirmed', 'onway'].includes(b.status) ||
    (b.assignedTeam && b.assignedTeam !== 'لم يتم التعيين بعد' && b.status !== 'cancelled' && b.status !== 'completed')
  );
  res.json(activeJobs);
});

app.patch('/api/team/orders/:id', authTeam, (req, res) => {
  const id = decodeURIComponent(req.params.id || '');
  const { status } = req.body || {};
  const allowed = ['onway', 'completed'];

  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'حالة غير صالحة' });
  }

  const db = readDB();
  const order = db.bookings.find(b => b.id === id);
  if (!order) {
    return res.status(404).json({ error: 'الطلب غير موجود' });
  }

  order.status = status;
  writeDB(db);
  res.json({ ok: true, order });
});

// اختياري: تقديم ملفات الواجهة الأمامية مباشرة من نفس السيرفر
app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Samar Clean API running on port ${PORT}`);
});