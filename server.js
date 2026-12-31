/* ==========================================================================
   DURRAT SUHAIL CONTRACTING — ZERO-DEPENDENCY PRODUCTION SERVER
   Serves public website + /admin dashboard + SQLite REST API + dynamic SEO
   ========================================================================== */

'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;

// Load simple .env BEFORE initializing database (without external dotenv package)
const envPath = path.join(ROOT, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!(k in process.env)) process.env[k] = v;
  }
}

const store = require('./db');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

// Allowed public static files (strict allowlist — never leaks db/ or server code!)
const STATIC_FILES = new Set([
  '/styles.css', '/data.js', '/blueprints.js', '/app.js', '/logo.svg',
  '/admin.css', '/admin.js'
]);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

// Simple in-memory rate limiter
const hits = new Map();
function allowRate(key, max, windowMs) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return false;
  }
  list.push(now);
  hits.set(key, list);
  return true;
}

// Security headers
function applySecurityHeaders(res, isAdmin = false) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (isAdmin) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

function sendJson(res, status, data, headers = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers
  });
  res.end(body);
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function readBody(req, maxBytes = 7 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text) return resolve({});
      try { resolve(JSON.parse(text)); } catch { reject(new Error('INVALID_JSON')); }
    });
    req.on('error', reject);
  });
}

function getBaseUrl(req, settings) {
  if (settings && settings.publicUrl && /^https?:\/\//i.test(settings.publicUrl)) {
    return settings.publicUrl.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || (IS_PROD ? 'https' : 'http');
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function csvCell(v) {
  const s = String(v == null ? '' : v).replace(/\r?\n/g, ' ');
  return `"${s.replace(/"/g, '""')}"`;
}

// Serve static file safely inside allowed directory
function serveFile(res, filePath, cacheControl = 'public, max-age=3600') {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': cacheControl
  });
  fs.createReadStream(filePath).pipe(res);
}

// Inject dynamic SEO & Schema.org JSON-LD into index.html
function servePublicIndex(req, res) {
  const htmlPath = path.join(ROOT, 'index.html');
  let html = fs.readFileSync(htmlPath, 'utf8');
  const settings = store.getSettingsMap();
  const branches = store.getPublicBranches();
  const services = store.getServices(false);
  const baseUrl = getBaseUrl(req, settings);

  const seoTitle = settings.seoTitleAr || 'مؤسسة درة سهيل للمقاولات';
  const seoDesc = settings.seoDescAr || '';
  const seoKeywords = settings.seoKeywordsAr || '';

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'GeneralContractor',
    name: settings.siteNameAr || 'مؤسسة درة سهيل للمقاولات',
    alternateName: settings.siteNameEn || 'Durrat Suhail Contracting',
    url: baseUrl,
    logo: `${baseUrl}/logo.svg`,
    image: `${baseUrl}/assets/hero-construction.jpg`,
    description: seoDesc,
    email: settings.email || 'msaden001@gmail.com',
    areaServed: ['SA', 'YE'],
    telephone: branches.flatMap((b) => b.phones.map((p) => p.raw)),
    contactPoint: branches.flatMap((b) =>
      b.phones.map((p) => ({
        '@type': 'ContactPoint',
        telephone: p.raw,
        contactType: 'sales',
        areaServed: b.id === 'ksa' ? 'SA' : 'YE',
        availableLanguage: ['ar', 'en']
      }))
    ),
    department: branches.map((b) => ({
      '@type': 'LocalBusiness',
      name: `${settings.siteNameAr || 'مؤسسة درة سهيل للمقاولات'} — ${b.countryAr}`,
      telephone: b.phones[0] ? b.phones[0].raw : '',
      email: settings.email || 'msaden001@gmail.com',
      address: {
        '@type': 'PostalAddress',
        addressCountry: b.id === 'ksa' ? 'SA' : 'YE',
        addressLocality: b.id === 'ksa' ? 'Saudi Arabia' : 'Aden',
        streetAddress: b.addressAr || b.cityAr
      }
    })),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'خدمات مؤسسة درة سهيل للمقاولات',
      itemListElement: services.map((s) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: s.ar,
          alternateName: s.en,
          description: s.summaryAr
        }
      }))
    }
  };

  const extraHead = [
    `<meta name="keywords" content="${escapeHtml(seoKeywords)}">`,
    `<meta name="robots" content="index, follow">`,
    `<link rel="canonical" href="${escapeHtml(baseUrl)}/">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:locale" content="ar_SA">`,
    `<meta property="og:title" content="${escapeHtml(seoTitle)}">`,
    `<meta property="og:description" content="${escapeHtml(seoDesc)}">`,
    `<meta property="og:url" content="${escapeHtml(baseUrl)}/">`,
    `<meta property="og:image" content="${escapeHtml(baseUrl)}/assets/hero-construction.jpg">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(seoTitle)}">`,
    `<meta name="twitter:description" content="${escapeHtml(seoDesc)}">`,
    settings.googleVerify
      ? `<meta name="google-site-verification" content="${escapeHtml(settings.googleVerify)}">`
      : '',
    `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`
  ].filter(Boolean).join('\n  ');

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(seoTitle)}</title>`);
  html = html.replace(
    /<meta name="description"[^>]*>/,
    `<meta name="description" content="${escapeHtml(seoDesc)}">`
  );
  html = html.replace(/<!-- DS_STATIC_SEO_START -->[\s\S]*?<!-- DS_STATIC_SEO_END -->/, '');
  html = html.replace('</head>', `  ${extraHead}\n  <script>window.__DS_LIVE_SERVER = true;</script>\n</head>`);

  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache'
  });
  res.end(html);
}

// Auth helper
function requireAuth(req, res, roles = null) {
  const cookies = parseCookies(req);
  const user = store.getSessionUser(cookies.ds_session);
  if (!user) {
    sendJson(res, 401, { error: 'يرجى تسجيل الدخول أولاً', code: 'UNAUTHORIZED' });
    return null;
  }
  if (roles && !roles.includes(user.role)) {
    sendJson(res, 403, { error: 'ليست لديك صلاحية لهذا الإجراء', code: 'FORBIDDEN' });
    return null;
  }
  return user;
}

function getClientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local').split(',')[0].trim();
}

// ---------- ROUTER ----------
const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = reqUrl.pathname;
    const method = req.method || 'GET';
    const isAdminRoute = pathname.startsWith('/admin') || pathname.startsWith('/api/admin');
    applySecurityHeaders(res, isAdminRoute);

    // 1. Dynamic SEO endpoints
    if (pathname === '/robots.txt' && method === 'GET') {
      const settings = store.getSettingsMap();
      const baseUrl = getBaseUrl(req, settings);
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end([
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        `Sitemap: ${baseUrl}/sitemap.xml`
      ].join('\n'));
      return;
    }

    if (pathname === '/sitemap.xml' && method === 'GET') {
      const settings = store.getSettingsMap();
      const baseUrl = getBaseUrl(req, settings);
      const today = new Date().toISOString().slice(0, 10);
      const urls = [
        { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'weekly' },
        ...['about', 'services', 'catalog', 'drawings', 'method', 'contact'].map((h) => ({
          loc: `${baseUrl}/#${h}`, priority: '0.8', changefreq: 'monthly'
        }))
      ];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((u) => `  <url><loc>${escapeHtml(u.loc)}</loc><lastmod>${today}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`)
        .join('\n')}\n</urlset>`;
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
      res.end(xml);
      return;
    }

    // 2. HTML Entry Pages
    if ((pathname === '/' || pathname === '/index.html') && method === 'GET') {
      servePublicIndex(req, res);
      return;
    }
    if ((pathname === '/admin' || pathname === '/admin/' || pathname === '/admin.html') && method === 'GET') {
      serveFile(res, path.join(ROOT, 'admin.html'), 'no-cache');
      return;
    }

    // 3. Static allowlisted assets & uploads
    if (STATIC_FILES.has(pathname) && method === 'GET') {
      serveFile(res, path.join(ROOT, pathname.slice(1)), 'no-cache');
      return;
    }
    if (pathname.startsWith('/assets/') && method === 'GET') {
      const safe = path.resolve(ROOT, pathname.slice(1));
      if (!safe.startsWith(path.join(ROOT, 'assets') + path.sep)) {
        res.writeHead(403); res.end('Forbidden'); return;
      }
      serveFile(res, safe, 'public, max-age=86400');
      return;
    }
    if (pathname.startsWith('/uploads/') && method === 'GET') {
      const safe = path.resolve(ROOT, pathname.slice(1));
      if (!safe.startsWith(store.UPLOAD_DIR + path.sep)) {
        res.writeHead(403); res.end('Forbidden'); return;
      }
      serveFile(res, safe, 'public, max-age=86400');
      return;
    }

    // 4. PUBLIC API
    if (pathname === '/api/public/bootstrap' && method === 'GET') {
      sendJson(res, 200, {
        settings: store.getSettingsMap(),
        branches: store.getPublicBranches(),
        services: store.getServices(false),
        gallery: store.getGallery()
      });
      return;
    }

    if (pathname === '/api/quotes' && method === 'POST') {
      const ip = getClientIp(req);
      if (!allowRate(`quote:${ip}`, 12, 10 * 60 * 1000)) {
        sendJson(res, 429, { error: 'تم إرسال عدة طلبات متتالية، يرجى المحاولة بعد قليل.' });
        return;
      }
      const body = await readBody(req);
      const name = String(body.name || '').trim().slice(0, 120);
      const phone = String(body.phone || '').trim().slice(0, 40);
      const branch = ['ksa', 'aden'].includes(body.branch) ? body.branch : 'ksa';
      const city = String(body.city || '').trim().slice(0, 80);
      const description = String(body.description || body.desc || '').trim().slice(0, 2000);
      const stage = String(body.stage || 'inquiry').trim().slice(0, 40);
      const serviceId = body.serviceId !== undefined && body.serviceId !== '' ? Number(body.serviceId) : null;
      if (!name || !phone || !description) {
        sendJson(res, 400, { error: 'الاسم ورقم الهاتف ووصف المشروع مطلوبة.' });
        return;
      }
      let serviceName = '';
      if (Number.isFinite(serviceId)) {
        const srv = store.db.prepare('SELECT ar FROM services WHERE id = ?').get(serviceId);
        if (srv) serviceName = srv.ar;
      }
      const refCode = store.nextQuoteRef();
      store.db.prepare(`
        INSERT INTO quotes (ref_code, branch, name, phone, city, service_id, service_name, stage, description, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(refCode, branch, name, phone, city, serviceId, serviceName, stage, description, String(body.source || 'website').slice(0, 40));

      store.logAudit(null, 'new_quote', 'quotes', refCode, `${branch.toUpperCase()} — ${name} (${serviceName || 'عام'})`);
      sendJson(res, 201, { ok: true, refCode, message: 'تم استلام وحفظ طلبك في النظام بنجاح.' });
      return;
    }

    // 5. AUTH API
    if (pathname === '/api/auth/login' && method === 'POST') {
      const ip = getClientIp(req);
      if (!allowRate(`login:${ip}`, 10, 15 * 60 * 1000)) {
        sendJson(res, 429, { error: 'محاولات دخول كثيرة، يرجى الانتظار 15 دقيقة.' });
        return;
      }
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const user = store.db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      if (!user || !user.active || !store.verifyPassword(password, user.password_hash)) {
        sendJson(res, 401, { error: 'بيانات الدخول غير صحيحة أو الحساب معطّل.' });
        return;
      }
      const sess = store.createSession(user.id);
      store.db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").run(user.id);
      store.logAudit(user, 'login', 'auth', user.id, `IP: ${ip}`);

      const cookieParts = [
        `ds_session=${encodeURIComponent(sess.token)}`,
        'HttpOnly',
        'SameSite=Lax',
        'Path=/',
        `Max-Age=${7 * 24 * 60 * 60}`
      ];
      if (IS_PROD) cookieParts.push('Secure');

      sendJson(res, 200, {
        ok: true,
        user: { id: user.id, name: user.name, email: user.email, role: user.role, branch_scope: user.branch_scope }
      }, { 'Set-Cookie': cookieParts.join('; ') });
      return;
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      const cookies = parseCookies(req);
      const user = store.getSessionUser(cookies.ds_session);
      if (user) store.logAudit(user, 'logout', 'auth', user.id);
      store.deleteSession(cookies.ds_session);
      sendJson(res, 200, { ok: true }, { 'Set-Cookie': 'ds_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
      return;
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      const user = requireAuth(req, res);
      if (!user) return;
      sendJson(res, 200, { user });
      return;
    }

    if (pathname === '/api/auth/change-password' && method === 'POST') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readBody(req);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 8) {
        sendJson(res, 400, { error: 'كلمة المرور الجديدة يجب أن لا تقل عن 8 خانات.' });
        return;
      }
      const row = store.db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id);
      if (!row || !store.verifyPassword(currentPassword, row.password_hash)) {
        sendJson(res, 401, { error: 'كلمة المرور الحالية غير صحيحة.' });
        return;
      }
      store.db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(store.hashPassword(newPassword), user.id);
      store.logAudit(user, 'change_password', 'users', user.id, 'Self password change');
      sendJson(res, 200, { ok: true });
      return;
    }

    // 6. PROTECTED ADMIN & DEVELOPER API
    if (pathname === '/api/admin/overview' && method === 'GET') {
      const user = requireAuth(req, res);
      if (!user) return;
      const scopeSql = user.role === 'ksa_manager' ? "WHERE branch = 'ksa'" : user.role === 'aden_manager' ? "WHERE branch = 'aden'" : '';
      const totalQuotes = store.db.prepare(`SELECT COUNT(*) AS c FROM quotes ${scopeSql}`).get().c;
      const newQuotes = store.db.prepare(`SELECT COUNT(*) AS c FROM quotes ${scopeSql ? scopeSql + " AND status='new'" : "WHERE status='new'"}`).get().c;
      const ksaQuotes = store.db.prepare("SELECT COUNT(*) AS c FROM quotes WHERE branch='ksa'").get().c;
      const adenQuotes = store.db.prepare("SELECT COUNT(*) AS c FROM quotes WHERE branch='aden'").get().c;
      const servicesCount = store.db.prepare('SELECT COUNT(*) AS c FROM services WHERE active=1').get().c;
      const galleryCount = store.db.prepare('SELECT COUNT(*) AS c FROM gallery').get().c;
      const usersCount = store.db.prepare('SELECT COUNT(*) AS c FROM users WHERE active=1').get().c;
      const recentQuotes = store.db.prepare(`SELECT * FROM quotes ${scopeSql} ORDER BY id DESC LIMIT 6`).all();
      const recentLogs = ['admin', 'developer'].includes(user.role)
        ? store.db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 8').all()
        : [];
      sendJson(res, 200, {
        kpis: { totalQuotes, newQuotes, ksaQuotes, adenQuotes, servicesCount, galleryCount, usersCount },
        recentQuotes,
        recentLogs
      });
      return;
    }

    // Quotes CRUD + CSV Export
    if (pathname === '/api/admin/quotes' && method === 'GET') {
      const user = requireAuth(req, res);
      if (!user) return;
      const clauses = [];
      const params = [];
      const reqBranch = reqUrl.searchParams.get('branch');
      const reqStatus = reqUrl.searchParams.get('status');
      const reqQ = (reqUrl.searchParams.get('q') || '').trim();

      if (user.role === 'ksa_manager') { clauses.push('branch = ?'); params.push('ksa'); }
      else if (user.role === 'aden_manager') { clauses.push('branch = ?'); params.push('aden'); }
      else if (reqBranch && ['ksa', 'aden'].includes(reqBranch)) { clauses.push('branch = ?'); params.push(reqBranch); }

      if (reqStatus && ['new', 'reviewing', 'quoted', 'closed'].includes(reqStatus)) { clauses.push('status = ?'); params.push(reqStatus); }
      if (reqQ) {
        clauses.push('(name LIKE ? OR phone LIKE ? OR city LIKE ? OR ref_code LIKE ? OR description LIKE ?)');
        const like = `%${reqQ}%`;
        params.push(like, like, like, like, like);
      }
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      const rows = store.db.prepare(`SELECT * FROM quotes ${where} ORDER BY id DESC LIMIT 500`).all(...params);
      sendJson(res, 200, { quotes: rows });
      return;
    }

    if (pathname === '/api/admin/quotes/export.csv' && method === 'GET') {
      const user = requireAuth(req, res);
      if (!user) return;
      const where = user.role === 'ksa_manager' ? "WHERE branch='ksa'" : user.role === 'aden_manager' ? "WHERE branch='aden'" : '';
      const rows = store.db.prepare(`SELECT * FROM quotes ${where} ORDER BY id DESC`).all();
      const header = ['Ref', 'Branch', 'Name', 'Phone', 'City', 'Service', 'Status', 'Description', 'Notes', 'CreatedAt'];
      const lines = [
        header.map(csvCell).join(','),
        ...rows.map((r) => [r.ref_code, r.branch, r.name, r.phone, r.city, r.service_name, r.status, r.description, r.notes, r.created_at].map(csvCell).join(','))
      ];
      store.logAudit(user, 'export_csv', 'quotes', '', `Exported ${rows.length} rows`);
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="durrat-quotes.csv"'
      });
      res.end('\uFEFF' + lines.join('\n'));
      return;
    }

    const qMatch = pathname.match(/^\/api\/admin\/quotes\/(\d+)$/);
    if (qMatch && method === 'PATCH') {
      const user = requireAuth(req, res);
      if (!user) return;
      const id = Number(qMatch[1]);
      const existing = store.db.prepare('SELECT * FROM quotes WHERE id = ?').get(id);
      if (!existing) { sendJson(res, 404, { error: 'الطلب غير موجود' }); return; }
      if (user.role === 'ksa_manager' && existing.branch !== 'ksa') { sendJson(res, 403, { error: 'غير مصرح' }); return; }
      if (user.role === 'aden_manager' && existing.branch !== 'aden') { sendJson(res, 403, { error: 'غير مصرح' }); return; }

      const body = await readBody(req);
      const status = ['new', 'reviewing', 'quoted', 'closed'].includes(body.status) ? body.status : existing.status;
      const notes = body.notes !== undefined ? String(body.notes).slice(0, 2000) : existing.notes;
      store.db.prepare("UPDATE quotes SET status = ?, notes = ?, updated_at = datetime('now') WHERE id = ?").run(status, notes, id);
      store.logAudit(user, 'update_quote', 'quotes', existing.ref_code, `status=${status}`);
      sendJson(res, 200, { ok: true });
      return;
    }
    if (qMatch && method === 'DELETE') {
      const user = requireAuth(req, res, ['admin', 'developer']);
      if (!user) return;
      const id = Number(qMatch[1]);
      const existing = store.db.prepare('SELECT ref_code FROM quotes WHERE id = ?').get(id);
      store.db.prepare('DELETE FROM quotes WHERE id = ?').run(id);
      store.logAudit(user, 'delete_quote', 'quotes', existing ? existing.ref_code : id);
      sendJson(res, 200, { ok: true });
      return;
    }

    // Services CMS
    if (pathname === '/api/admin/services' && method === 'GET') {
      const user = requireAuth(req, res);
      if (!user) return;
      sendJson(res, 200, { services: store.getServices(true) });
      return;
    }
    if (pathname === '/api/admin/services' && method === 'POST') {
      const user = requireAuth(req, res, ['admin', 'developer']);
      if (!user) return;
      const b = await readBody(req);
      const nextId = (store.db.prepare('SELECT MAX(id) AS m FROM services').get().m ?? -1) + 1;
      store.db.prepare(`
        INSERT INTO services (
          id, pillar, code, img, bp_index, ar, en, summary_ar, summary_en,
          items_ar_json, items_en_json, inclusions_ar_json, inclusions_en_json,
          exclusions_ar_json, exclusions_en_json, inputs_ar_json, inputs_en_json, active, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        nextId, Number(b.pillar || 0), String(b.code || `DS-SVC-0${nextId + 1}`),
        String(b.img || 'assets/srv-contracting.jpg'), Number(b.bpIndex || 0),
        String(b.ar || 'خدمة جديدة'), String(b.en || 'New Service'),
        String(b.summaryAr || ''), String(b.summaryEn || ''),
        JSON.stringify(b.itemsAr || []), JSON.stringify(b.itemsEn || []),
        JSON.stringify(b.inclusionsAr || []), JSON.stringify(b.inclusionsEn || []),
        JSON.stringify(b.exclusionsAr || []), JSON.stringify(b.exclusionsEn || []),
        JSON.stringify(b.inputsAr || []), JSON.stringify(b.inputsEn || []),
        b.active === false ? 0 : 1, nextId
      );
      store.logAudit(user, 'create_service', 'services', nextId, b.ar || '');
      sendJson(res, 201, { ok: true, id: nextId });
      return;
    }
    const srvMatch = pathname.match(/^\/api\/admin\/services\/(\d+)$/);
    if (srvMatch && method === 'PUT') {
      const user = requireAuth(req, res, ['admin', 'developer']);
      if (!user) return;
      const id = Number(srvMatch[1]);
      const b = await readBody(req);
      store.db.prepare(`
        UPDATE services SET
          pillar=?, code=?, img=?, bp_index=?, ar=?, en=?, summary_ar=?, summary_en=?,
          items_ar_json=?, items_en_json=?, inclusions_ar_json=?, inclusions_en_json=?,
          exclusions_ar_json=?, exclusions_en_json=?, inputs_ar_json=?, inputs_en_json=?,
          active=?, updated_at=datetime('now')
        WHERE id=?
      `).run(
        Number(b.pillar || 0), String(b.code || ''), String(b.img || ''), Number(b.bpIndex || 0),
        String(b.ar || ''), String(b.en || ''), String(b.summaryAr || ''), String(b.summaryEn || ''),
        JSON.stringify(b.itemsAr || []), JSON.stringify(b.itemsEn || []),
        JSON.stringify(b.inclusionsAr || []), JSON.stringify(b.inclusionsEn || []),
        JSON.stringify(b.exclusionsAr || []), JSON.stringify(b.exclusionsEn || []),
        JSON.stringify(b.inputsAr || []), JSON.stringify(b.inputsEn || []),
        b.active === false ? 0 : 1, id
      );
      store.logAudit(user, 'update_service', 'services', id, b.ar || '');
      sendJson(res, 200, { ok: true });
      return;
    }
    if (srvMatch && method === 'DELETE') {
      const user = requireAuth(req, res, ['admin', 'developer']);
      if (!user) return;
      const id = Number(srvMatch[1]);
      store.db.prepare('DELETE FROM services WHERE id = ?').run(id);
      store.logAudit(user, 'delete_service', 'services', id);
      sendJson(res, 200, { ok: true });
      return;
    }

    // Branches CMS
    if (pathname === '/api/admin/branches' && method === 'GET') {
      const user = requireAuth(req, res);
      if (!user) return;
      sendJson(res, 200, { branches: store.getPublicBranches() });
      return;
    }
    const brMatch = pathname.match(/^\/api\/admin\/branches\/([a-z0-9_-]+)$/i);
    if (brMatch && method === 'PUT') {
      const user = requireAuth(req, res, ['admin', 'developer']);
      if (!user) return;
      const id = brMatch[1];
      const b = await readBody(req);
      store.db.prepare(`
        UPDATE branches SET
          country_ar=?, country_en=?, role_ar=?, role_en=?, city_ar=?, city_en=?,
          desc_ar=?, desc_en=?, address_ar=?, address_en=?, hours_ar=?, hours_en=?,
          phones_json=?, updated_at=datetime('now')
        WHERE id=?
      `).run(
        String(b.countryAr || ''), String(b.countryEn || ''), String(b.roleAr || ''), String(b.roleEn || ''),
        String(b.cityAr || ''), String(b.cityEn || ''), String(b.descAr || ''), String(b.descEn || ''),
        String(b.addressAr || ''), String(b.addressEn || ''), String(b.hoursAr || ''), String(b.hoursEn || ''),
        JSON.stringify(Array.isArray(b.phones) ? b.phones : []), id
      );
      store.logAudit(user, 'update_branch', 'branches', id, b.countryAr || '');
      sendJson(res, 200, { ok: true });
      return;
    }

    // File Upload (validated image dataUrl -> uploads/)
    if (pathname === '/api/admin/upload' && method === 'POST') {
      const user = requireAuth(req, res, ['admin', 'developer', 'ksa_manager', 'aden_manager']);
      if (!user) return;
      const b = await readBody(req, 8 * 1024 * 1024);
      const dataUrl = String(b.dataUrl || '');
      const m = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!m) {
        sendJson(res, 400, { error: 'صيغة الصورة غير مدعومة (المسموح: JPG, PNG, WebP).' });
        return;
      }
      const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > 5 * 1024 * 1024) {
        sendJson(res, 400, { error: 'حجم الصورة يتجاوز الحد المسموح (5MB).' });
        return;
      }
      const filename = `img-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(store.UPLOAD_DIR, filename), buf);
      store.logAudit(user, 'upload_image', 'uploads', filename, `${Math.round(buf.length / 1024)} KB`);
      sendJson(res, 201, { ok: true, src: `uploads/${filename}` });
      return;
    }

    // Gallery CRUD
    if (pathname === '/api/admin/gallery' && method === 'GET') {
      const user = requireAuth(req, res);
      if (!user) return;
      sendJson(res, 200, { gallery: store.getGallery() });
      return;
    }
    if (pathname === '/api/admin/gallery' && method === 'POST') {
      const user = requireAuth(req, res, ['admin', 'developer', 'ksa_manager', 'aden_manager']);
      if (!user) return;
      const b = await readBody(req);
      if (!b.src || !b.ar) { sendJson(res, 400, { error: 'الصورة والعنوان مطلوبان.' }); return; }
      const info = store.db.prepare(
        'INSERT INTO gallery (src, title_ar, title_en, cat, is_real_photo, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(String(b.src), String(b.ar), String(b.en || b.ar), String(b.cat || '0'), b.isRealPhoto ? 1 : 0, 0);
      store.logAudit(user, 'add_gallery', 'gallery', info.lastInsertRowid, b.ar);
      sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid) });
      return;
    }
    const galMatch = pathname.match(/^\/api\/admin\/gallery\/(\d+)$/);
    if (galMatch && method === 'DELETE') {
      const user = requireAuth(req, res, ['admin', 'developer']);
      if (!user) return;
      const id = Number(galMatch[1]);
      store.db.prepare('DELETE FROM gallery WHERE id = ?').run(id);
      store.logAudit(user, 'delete_gallery', 'gallery', id);
      sendJson(res, 200, { ok: true });
      return;
    }

    // Site & SEO Settings
    if (pathname === '/api/admin/settings' && method === 'GET') {
      const user = requireAuth(req, res, ['admin', 'developer']);
      if (!user) return;
      sendJson(res, 200, { settings: store.getSettingsMap() });
      return;
    }
    if (pathname === '/api/admin/settings' && method === 'PUT') {
      const user = requireAuth(req, res, ['admin', 'developer']);
      if (!user) return;
      const b = await readBody(req);
      const allowed = ['siteNameAr', 'siteNameEn', 'shortAr', 'shortEn', 'email', 'seoTitleAr', 'seoTitleEn', 'seoDescAr', 'seoKeywordsAr', 'googleVerify', 'publicUrl'];
      const stmt = store.db.prepare("INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json, updated_at=datetime('now')");
      for (const k of allowed) {
        if (k in b) stmt.run(k, JSON.stringify(String(b[k] ?? '').slice(0, 1000)));
      }
      store.logAudit(user, 'update_settings', 'site_settings', 'global', 'SEO & site settings updated');
      sendJson(res, 200, { ok: true });
      return;
    }

    // Users & Roles Management (admin & developer only)
    if (pathname === '/api/admin/users' && method === 'GET') {
      const user = requireAuth(req, res, ['admin', 'developer']);
      if (!user) return;
      const rows = store.db.prepare('SELECT id, name, email, role, branch_scope, active, created_at, last_login_at FROM users ORDER BY id ASC').all();
      sendJson(res, 200, { users: rows });
      return;
    }
    if (pathname === '/api/admin/users' && method === 'POST') {
      const user = requireAuth(req, res, ['admin']);
      if (!user) return;
      const b = await readBody(req);
      const name = String(b.name || '').trim();
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      const role = ['admin', 'ksa_manager', 'aden_manager', 'developer'].includes(b.role) ? b.role : 'ksa_manager';
      if (!name || !email || password.length < 8) {
        sendJson(res, 400, { error: 'الاسم والبريد وكلمة مرور (8 خانات فأكثر) مطلوبة.' });
        return;
      }
      const scope = role === 'ksa_manager' ? 'ksa' : role === 'aden_manager' ? 'aden' : 'all';
      try {
        const info = store.db.prepare(
          'INSERT INTO users (name, email, password_hash, role, branch_scope, active) VALUES (?, ?, ?, ?, ?, 1)'
        ).run(name, email, store.hashPassword(password), role, scope);
        store.logAudit(user, 'create_user', 'users', info.lastInsertRowid, `${email} (${role})`);
        sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid) });
      } catch {
        sendJson(res, 409, { error: 'هذا البريد الإلكتروني مسجل مسبقاً.' });
      }
      return;
    }
    const usrMatch = pathname.match(/^\/api\/admin\/users\/(\d+)$/);
    if (usrMatch && method === 'PATCH') {
      const user = requireAuth(req, res, ['admin']);
      if (!user) return;
      const id = Number(usrMatch[1]);
      const b = await readBody(req);
      const existing = store.db.prepare('SELECT * FROM users WHERE id = ?').get(id);
      if (!existing) { sendJson(res, 404, { error: 'المستخدم غير موجود' }); return; }
      const role = ['admin', 'ksa_manager', 'aden_manager', 'developer'].includes(b.role) ? b.role : existing.role;
      const active = b.active !== undefined ? (b.active ? 1 : 0) : existing.active;
      const scope = role === 'ksa_manager' ? 'ksa' : role === 'aden_manager' ? 'aden' : 'all';
      store.db.prepare('UPDATE users SET name=?, role=?, branch_scope=?, active=? WHERE id=?').run(
        String(b.name || existing.name), role, scope, active, id
      );
      if (b.newPassword && String(b.newPassword).length >= 8) {
        store.db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(store.hashPassword(b.newPassword), id);
      }
      store.logAudit(user, 'update_user', 'users', id, `role=${role} active=${active}`);
      sendJson(res, 200, { ok: true });
      return;
    }
    if (usrMatch && method === 'DELETE') {
      const user = requireAuth(req, res, ['admin']);
      if (!user) return;
      const id = Number(usrMatch[1]);
      if (id === user.id) { sendJson(res, 400, { error: 'لا يمكنك حذف حسابك الحالي.' }); return; }
      store.db.prepare('DELETE FROM users WHERE id = ?').run(id);
      store.logAudit(user, 'delete_user', 'users', id);
      sendJson(res, 200, { ok: true });
      return;
    }

    // Developer Console endpoints
    if (pathname === '/api/admin/dev/health' && method === 'GET') {
      const user = requireAuth(req, res, ['admin', 'developer']);
      if (!user) return;
      const dbSize = fs.existsSync(store.DB_PATH) ? fs.statSync(store.DB_PATH).size : 0;
      const uploadCount = fs.existsSync(store.UPLOAD_DIR) ? fs.readdirSync(store.UPLOAD_DIR).length : 0;
      const tables = ['users', 'sessions', 'quotes', 'branches', 'services', 'gallery', 'site_settings', 'audit_logs'];
      const counts = {};
      for (const tb of tables) counts[tb] = store.db.prepare(`SELECT COUNT(*) AS c FROM ${tb}`).get().c;
      sendJson(res, 200, {
        status: 'healthy',
        nodeVersion: process.version,
        uptimeSeconds: Math.round(process.uptime()),
        memoryMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
        dbPath: path.basename(store.DB_PATH),
        dbSizeKB: Math.round(dbSize / 1024),
        uploadFiles: uploadCount,
        tableCounts: counts,
        env: process.env.NODE_ENV || 'development'
      });
      return;
    }

    if (pathname === '/api/admin/dev/audit' && method === 'GET') {
      const user = requireAuth(req, res, ['admin', 'developer']);
      if (!user) return;
      const logs = store.db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 120').all();
      sendJson(res, 200, { logs });
      return;
    }

    if (pathname === '/api/admin/dev/backup' && method === 'GET') {
      const user = requireAuth(req, res, ['admin', 'developer']);
      if (!user) return;
      store.logAudit(user, 'backup_download', 'database', 'durrat.sqlite', 'Exported JSON snapshot');
      const dump = store.exportBackup();
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="durrat-backup-${new Date().toISOString().slice(0, 10)}.json"`
      });
      res.end(JSON.stringify(dump, null, 2));
      return;
    }

    // 404 fallback
    sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    if (err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { error: 'حجم البيانات المرسلة كبير جداً.' });
      return;
    }
    if (err.message === 'INVALID_JSON') {
      sendJson(res, 400, { error: 'صيغة JSON غير صالحة.' });
      return;
    }
    console.error('[SERVER ERROR]', err);
    sendJson(res, 500, { error: 'حدث خطأ داخلي في الخادم.' });
  }
});

// Prune expired sessions every hour
setInterval(() => store.pruneExpiredSessions(), 60 * 60 * 1000).unref();

server.listen(PORT, HOST, () => {
  console.log('\n============================================================');
  console.log('  Durrat Suhail Platform — Server Running');
  console.log(`  Public Website : http://localhost:${PORT}/`);
  console.log(`  Admin Panel    : http://localhost:${PORT}/admin`);
  console.log(`  Sitemap (SEO)  : http://localhost:${PORT}/sitemap.xml`);
  console.log(`  SQLite DB      : ${store.DB_PATH}`);
  if (store.bootstrapCredentials) {
    console.log('------------------------------------------------------------');
    console.log('  INITIAL ADMIN ACCOUNT CREATED (save & change password!):');
    console.log(`  Email    : ${store.bootstrapCredentials.email}`);
    console.log(`  Password : ${store.bootstrapCredentials.password}`);
  }
  console.log('============================================================\n');
});
