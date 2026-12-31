/* ==========================================================================
   DURRAT SUHAIL — SQLITE DATABASE, MIGRATIONS, AUTH & SEED LAYER
   Uses Node.js built-in node:sqlite (zero external dependencies!)
   ========================================================================== */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { DatabaseSync } = require('node:sqlite');

const ROOT = __dirname;
const DB_PATH = path.resolve(process.env.DB_PATH || path.join(ROOT, 'db', 'durrat.sqlite'));
const UPLOAD_DIR = path.join(ROOT, 'uploads');

// Ensure storage directories exist
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// ---------- PASSWORD HASHING (scrypt + timingSafeEqual) ----------
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function generateStrongPassword() {
  return 'DS-' + crypto.randomBytes(9).toString('base64url');
}

// ---------- SCHEMA MIGRATIONS ----------
function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','ksa_manager','aden_manager','developer')),
      branch_scope TEXT DEFAULT 'all',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ref_code TEXT NOT NULL UNIQUE,
      branch TEXT NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      city TEXT DEFAULT '',
      service_id INTEGER,
      service_name TEXT DEFAULT '',
      stage TEXT DEFAULT 'inquiry',
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','reviewing','quoted','closed')),
      notes TEXT DEFAULT '',
      source TEXT DEFAULT 'website',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS branches (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      country_ar TEXT NOT NULL,
      country_en TEXT NOT NULL,
      role_ar TEXT NOT NULL,
      role_en TEXT NOT NULL,
      city_ar TEXT NOT NULL,
      city_en TEXT NOT NULL,
      desc_ar TEXT NOT NULL,
      desc_en TEXT NOT NULL,
      address_ar TEXT DEFAULT '',
      address_en TEXT DEFAULT '',
      hours_ar TEXT DEFAULT '',
      hours_en TEXT DEFAULT '',
      phones_json TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY,
      pillar INTEGER NOT NULL DEFAULT 0,
      code TEXT NOT NULL,
      img TEXT NOT NULL,
      bp_index INTEGER NOT NULL DEFAULT 0,
      ar TEXT NOT NULL,
      en TEXT NOT NULL,
      summary_ar TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      items_ar_json TEXT NOT NULL DEFAULT '[]',
      items_en_json TEXT NOT NULL DEFAULT '[]',
      inclusions_ar_json TEXT NOT NULL DEFAULT '[]',
      inclusions_en_json TEXT NOT NULL DEFAULT '[]',
      exclusions_ar_json TEXT NOT NULL DEFAULT '[]',
      exclusions_en_json TEXT NOT NULL DEFAULT '[]',
      inputs_ar_json TEXT NOT NULL DEFAULT '[]',
      inputs_en_json TEXT NOT NULL DEFAULT '[]',
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS gallery (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      src TEXT NOT NULL,
      title_ar TEXT NOT NULL,
      title_en TEXT NOT NULL,
      cat TEXT DEFAULT '0',
      is_real_photo INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      user_email TEXT DEFAULT 'system',
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id TEXT DEFAULT '',
      details TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_quotes_branch ON quotes(branch);
    CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
  `);
}

// ---------- SEED FROM data.js ----------
function loadSeedData() {
  const dataFile = path.join(ROOT, 'data.js');
  const code = fs.readFileSync(dataFile, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  return sandbox.window.DS_DATA;
}

function logAudit(user, action, entity, entityId = '', details = '') {
  db.prepare(
    'INSERT INTO audit_logs (user_id, user_email, action, entity, entity_id, details) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(user ? user.id : null, user ? user.email : 'system', action, entity, String(entityId || ''), String(details || ''));
}

function seed() {
  const ds = loadSeedData();

  // Seed default site & SEO settings
  const defaultSettings = {
    siteNameAr: ds.brand.ar,
    siteNameEn: ds.brand.en,
    shortAr: ds.brand.shortAr,
    shortEn: ds.brand.shortEn,
    email: ds.brand.email,
    seoTitleAr: 'مؤسسة درة سهيل للمقاولات | مقاولات عامة • بنية تحتية • اتصالات (السعودية وعدن)',
    seoTitleEn: 'Durrat Suhail Contracting | General Contracting, Infrastructure & Telecom (KSA & Aden)',
    seoDescAr: 'مؤسسة درة سهيل للمقاولات: تنفيذ هندسي متكامل في المقاولات العامة، المساحة والمخططات، الأعمال المدنية والخرسانة، الكهرباء والكابلات والتأريض، إدارة المشاريع، وأبراج وشبكات الاتصالات في المملكة العربية السعودية وفرع عدن باليمن.',
    seoKeywordsAr: 'مؤسسة درة سهيل للمقاولات, درة سهيل, مقاولات عامة السعودية, مقاولات عدن اليمن, أبراج اتصالات, أعمال مدنية وخرسانة, رفع مساحي, شبكات تأريض, كهرباء وكابلات, إدارة مشاريع هندسية',
    googleVerify: '',
    publicUrl: process.env.PUBLIC_URL || ''
  };
  const upsertSetting = db.prepare(
    'INSERT OR IGNORE INTO site_settings (key, value_json) VALUES (?, ?)'
  );
  for (const [k, v] of Object.entries(defaultSettings)) {
    upsertSetting.run(k, JSON.stringify(v));
  }

  // Seed branches
  const branchCount = db.prepare('SELECT COUNT(*) AS c FROM branches').get().c;
  if (branchCount === 0) {
    const insBr = db.prepare(`
      INSERT INTO branches (id, code, country_ar, country_en, role_ar, role_en, city_ar, city_en, desc_ar, desc_en, phones_json, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    ds.branches.forEach((b, idx) => {
      insBr.run(
        b.id, b.code, b.countryAr, b.countryEn, b.roleAr, b.roleEn,
        b.cityAr, b.cityEn, b.descAr, b.descEn, JSON.stringify(b.phones), idx
      );
    });
  }

  // Seed services
  const srvCount = db.prepare('SELECT COUNT(*) AS c FROM services').get().c;
  if (srvCount === 0) {
    const insSrv = db.prepare(`
      INSERT INTO services (
        id, pillar, code, img, bp_index, ar, en, summary_ar, summary_en,
        items_ar_json, items_en_json, inclusions_ar_json, inclusions_en_json,
        exclusions_ar_json, exclusions_en_json, inputs_ar_json, inputs_en_json, active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    ds.services.forEach((s, idx) => {
      insSrv.run(
        s.id, s.pillar, s.code, s.img, s.bpIndex, s.ar, s.en, s.summaryAr, s.summaryEn,
        JSON.stringify(s.itemsAr), JSON.stringify(s.itemsEn),
        JSON.stringify(s.inclusionsAr), JSON.stringify(s.inclusionsEn),
        JSON.stringify(s.exclusionsAr), JSON.stringify(s.exclusionsEn),
        JSON.stringify(s.inputsAr), JSON.stringify(s.inputsEn), idx
      );
    });
  }

  // Seed gallery
  const galCount = db.prepare('SELECT COUNT(*) AS c FROM gallery').get().c;
  if (galCount === 0) {
    const insGal = db.prepare(
      'INSERT INTO gallery (src, title_ar, title_en, cat, is_real_photo, sort_order) VALUES (?, ?, ?, ?, 0, ?)'
    );
    ds.galleryPhotos.forEach((g, idx) => {
      insGal.run(g.src, g.ar, g.en, g.cat || '0', idx);
    });
  }

  // Seed initial admin account ONLY if no users exist yet
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  let bootstrapCredentials = null;
  if (userCount === 0) {
    const email = (process.env.ADMIN_EMAIL || ds.brand.email || 'admin@durratsuhail.local').trim().toLowerCase();
    const name = process.env.ADMIN_NAME || 'المدير العام — درة سهيل';
    const envPass = process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim();
    const password = envPass || generateStrongPassword();
    db.prepare(
      'INSERT INTO users (name, email, password_hash, role, branch_scope, active) VALUES (?, ?, ?, ?, ?, 1)'
    ).run(name, email, hashPassword(password), 'admin', 'all');
    logAudit(null, 'bootstrap_admin', 'users', '1', `Created initial admin account: ${email}`);
    if (!envPass) {
      bootstrapCredentials = { email, password };
    }
  }

  return bootstrapCredentials;
}

// ---------- SESSION HELPERS ----------
function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expires);
  return { token, expires };
}

function getSessionUser(token) {
  if (!token) return null;
  const row = db.prepare(`
    SELECT u.id, u.name, u.email, u.role, u.branch_scope, u.active, u.last_login_at, s.expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `).get(token);
  if (!row) return null;
  if (!row.active || new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    branch_scope: row.branch_scope,
    last_login_at: row.last_login_at
  };
}

function deleteSession(token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

function pruneExpiredSessions() {
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(new Date().toISOString());
}

// ---------- DATA READ HELPERS ----------
function safeJson(str, fallback) {
  try { return JSON.parse(str); } catch { return fallback; }
}

function getSettingsMap() {
  const rows = db.prepare('SELECT key, value_json FROM site_settings').all();
  const out = {};
  for (const r of rows) out[r.key] = safeJson(r.value_json, '');
  return out;
}

function getPublicBranches() {
  return db.prepare('SELECT * FROM branches ORDER BY sort_order ASC, id ASC').all().map((b) => ({
    id: b.id,
    code: b.code,
    countryAr: b.country_ar,
    countryEn: b.country_en,
    roleAr: b.role_ar,
    roleEn: b.role_en,
    cityAr: b.city_ar,
    cityEn: b.city_en,
    descAr: b.desc_ar,
    descEn: b.desc_en,
    addressAr: b.address_ar || '',
    addressEn: b.address_en || '',
    hoursAr: b.hours_ar || '',
    hoursEn: b.hours_en || '',
    phones: safeJson(b.phones_json, [])
  }));
}

function getServices(includeInactive = false) {
  const sql = includeInactive
    ? 'SELECT * FROM services ORDER BY sort_order ASC, id ASC'
    : 'SELECT * FROM services WHERE active = 1 ORDER BY sort_order ASC, id ASC';
  return db.prepare(sql).all().map((s) => ({
    id: s.id,
    pillar: s.pillar,
    code: s.code,
    img: s.img,
    bpIndex: s.bp_index,
    ar: s.ar,
    en: s.en,
    summaryAr: s.summary_ar,
    summaryEn: s.summary_en,
    itemsAr: safeJson(s.items_ar_json, []),
    itemsEn: safeJson(s.items_en_json, []),
    inclusionsAr: safeJson(s.inclusions_ar_json, []),
    inclusionsEn: safeJson(s.inclusions_en_json, []),
    exclusionsAr: safeJson(s.exclusions_ar_json, []),
    exclusionsEn: safeJson(s.exclusions_en_json, []),
    inputsAr: safeJson(s.inputs_ar_json, []),
    inputsEn: safeJson(s.inputs_en_json, []),
    active: !!s.active,
    sortOrder: s.sort_order
  }));
}

function getGallery() {
  return db.prepare('SELECT * FROM gallery ORDER BY sort_order ASC, id DESC').all().map((g) => ({
    id: g.id,
    src: g.src,
    ar: g.title_ar,
    en: g.title_en,
    cat: g.cat,
    isRealPhoto: !!g.is_real_photo,
    createdAt: g.created_at
  }));
}

function nextQuoteRef() {
  const year = new Date().getFullYear();
  const row = db.prepare('SELECT MAX(id) AS m FROM quotes').get();
  const num = ((row && row.m) || 0) + 1;
  return `DS-${year}-${String(num).padStart(4, '0')}`;
}

function exportBackup() {
  const tables = ['site_settings', 'branches', 'services', 'gallery', 'quotes', 'audit_logs'];
  const dump = { exportedAt: new Date().toISOString(), app: 'durrat-suhail-platform', version: '1.0.0', tables: {} };
  for (const t of tables) {
    dump.tables[t] = db.prepare(`SELECT * FROM ${t}`).all();
  }
  dump.tables.users = db.prepare('SELECT id, name, email, role, branch_scope, active, created_at, last_login_at FROM users').all();
  return dump;
}

migrate();
const bootstrapCredentials = seed();
pruneExpiredSessions();

module.exports = {
  db,
  DB_PATH,
  UPLOAD_DIR,
  bootstrapCredentials,
  hashPassword,
  verifyPassword,
  createSession,
  getSessionUser,
  deleteSession,
  pruneExpiredSessions,
  logAudit,
  getSettingsMap,
  getPublicBranches,
  getServices,
  getGallery,
  nextQuoteRef,
  exportBackup
};
