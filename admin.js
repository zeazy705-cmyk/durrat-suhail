/* ==========================================================================
   DURRAT SUHAIL — ADMIN & DEVELOPER CONSOLE ENGINE
   Full SQLite CRUD: Quotes CRM, Services CMS, Branches, Uploads, SEO, Users
   ========================================================================== */

(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ROLE_LABELS = {
    admin: 'مدير عام',
    ksa_manager: 'مدير فرع السعودية',
    aden_manager: 'مدير فرع عدن',
    developer: 'مطور النظام'
  };
  const STATUS_LABELS = {
    new: 'جديد',
    reviewing: 'قيد المراجعة',
    quoted: 'تم التسعير',
    closed: 'مغلق / مكتمل'
  };
  const BRANCH_LABELS = { ksa: 'السعودية', aden: 'عدن، اليمن' };

  const state = {
    user: null,
    tab: 'overview',
    quoteFilter: { branch: '', status: '', q: '' }
  };

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      ...opts
    });
    if (res.status === 401 && url !== '/api/auth/login') {
      showLogin();
      throw new Error('UNAUTHORIZED');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'حدث خطأ في الطلب');
    return data;
  }

  function openModal(title, html) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = html;
    $('#admin-modal').showModal();
  }
  function closeModal() { $('#admin-modal').close(); }

  function canEditCMS() { return state.user && ['admin', 'developer'].includes(state.user.role); }
  function isAdmin() { return state.user && state.user.role === 'admin'; }

  function navItems() {
    const all = [
      { id: 'overview', label: 'نظرة عامة', icon: '◈', show: true },
      { id: 'quotes', label: 'طلبات العملاء (CRM)', icon: '▤', show: true },
      { id: 'services', label: 'إدارة الخدمات', icon: '⊞', show: canEditCMS() },
      { id: 'branches', label: 'الفروع والأرقام', icon: '◎', show: canEditCMS() },
      { id: 'gallery', label: 'الصور ورفع الملفات', icon: '◫', show: true },
      { id: 'seo', label: 'الظهور في Google (SEO)', icon: '⌕', show: canEditCMS() },
      { id: 'users', label: 'المستخدمون والصلاحيات', icon: '◉', show: canEditCMS() },
      { id: 'dev', label: 'وحدة المطورين والنظام', icon: '⌘', show: canEditCMS() }
    ];
    return all.filter((x) => x.show);
  }

  function showLogin() {
    state.user = null;
    $('#login-view').hidden = false;
    $('#app-shell').hidden = true;
  }

  function showShell() {
    $('#login-view').hidden = true;
    $('#app-shell').hidden = false;
    $('#user-badge').innerHTML = `<strong>${esc(state.user.name)}</strong><span>${esc(ROLE_LABELS[state.user.role] || state.user.role)}</span>`;
    renderNav();
    loadTab(state.tab);
  }

  function renderNav() {
    $('#side-nav').innerHTML = navItems().map((it) => `
      <button type="button" class="side-btn ${state.tab === it.id ? 'active' : ''}" data-tab="${it.id}">
        <span>${it.icon}</span><span>${it.label}</span>
      </button>
    `).join('');
  }

  async function loadTab(tab) {
    state.tab = tab;
    renderNav();
    $('#sidebar').classList.remove('open');
    const main = $('#admin-main');
    main.innerHTML = '<div class="card muted">جارٍ تحميل البيانات…</div>';

    const meta = {
      overview: ['نظرة عامة', 'إحصائيات حية مباشرة من قاعدة البيانات SQLite'],
      quotes: ['طلبات عروض الأسعار', 'متابعة وتحديث وتصدير جميع طلبات العملاء'],
      services: ['إدارة الخدمات', 'إضافة أو تعديل خدمات الموقع الثلاثة قطاعات'],
      branches: ['الفروع وأرقام التواصل', 'تحديث بيانات فرع السعودية وفرع عدن باليمن'],
      gallery: ['المعرض ورفع الصور', 'رفع صور حقيقية من مشاريعكم وإدارة المعرض'],
      seo: ['الظهور في جوجل (SEO)', 'تحسين الظهور في Google وربط Search Console'],
      users: ['المستخدمون والصلاحيات', 'إنشاء وإدارة حسابات المدراء والمطورين'],
      dev: ['وحدة المطورين والنظام', 'صحة الخادم، سجل التعديلات، والنسخ الاحتياطي']
    }[tab] || ['لوحة الإدارة', ''];
    $('#page-title').textContent = meta[0];
    $('#page-sub').textContent = meta[1];

    try {
      if (tab === 'overview') await renderOverview(main);
      else if (tab === 'quotes') await renderQuotes(main);
      else if (tab === 'services') await renderServices(main);
      else if (tab === 'branches') await renderBranches(main);
      else if (tab === 'gallery') await renderGallery(main);
      else if (tab === 'seo') await renderSeo(main);
      else if (tab === 'users') await renderUsers(main);
      else if (tab === 'dev') await renderDev(main);
    } catch (e) {
      if (e.message !== 'UNAUTHORIZED') main.innerHTML = `<div class="form-error">${esc(e.message)}</div>`;
    }
  }

  // ---------- 1. OVERVIEW ----------
  async function renderOverview(el) {
    const data = await api('/api/admin/overview');
    const k = data.kpis;
    const totalBr = Math.max(1, k.ksaQuotes + k.adenQuotes);
    const ksaPct = Math.round((k.ksaQuotes / totalBr) * 100);
    const adenPct = Math.round((k.adenQuotes / totalBr) * 100);

    el.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><small>إجمالي الطلبات</small><strong>${k.totalQuotes}</strong></div>
        <div class="kpi-card"><small>طلبات جديدة</small><strong style="color:#7dd3fc">${k.newQuotes}</strong></div>
        <div class="kpi-card"><small>طلبات السعودية</small><strong>${k.ksaQuotes}</strong></div>
        <div class="kpi-card"><small>طلبات فرع عدن</small><strong>${k.adenQuotes}</strong></div>
        <div class="kpi-card"><small>الخدمات المفعّلة</small><strong>${k.servicesCount}</strong></div>
        <div class="kpi-card"><small>صور المعرض</small><strong>${k.galleryCount}</strong></div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-head">
            <h3>أحدث طلبات العملاء</h3>
            <button type="button" class="btn btn-outline btn-sm" data-goto="quotes">عرض الكل</button>
          </div>
          ${data.recentQuotes.length ? `
            <div class="table-wrap">
              <table>
                <thead><tr><th>المرجع</th><th>الاسم</th><th>الفرع</th><th>الحالة</th></tr></thead>
                <tbody>
                  ${data.recentQuotes.map((q) => `
                    <tr>
                      <td style="font-family:var(--font-lat)">${esc(q.ref_code)}</td>
                      <td>${esc(q.name)}</td>
                      <td><span class="badge b-branch">${esc(BRANCH_LABELS[q.branch] || q.branch)}</span></td>
                      <td><span class="badge b-${esc(q.status)}">${esc(STATUS_LABELS[q.status] || q.status)}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : '<p class="muted">لا توجد طلبات مسجّلة حتى الآن — أي طلب من الموقع العام سيظهر هنا فوراً.</p>'}
        </div>

        <div class="card">
          <div class="card-head"><h3>توزيع الطلبات حسب الفرع</h3></div>
          <div style="display:flex;flex-direction:column;gap:14px">
            <div>
              <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px">
                <span>المملكة العربية السعودية</span><strong>${k.ksaQuotes} (${ksaPct}%)</strong>
              </div>
              <div style="height:10px;border-radius:99px;background:var(--bg);overflow:hidden">
                <div style="height:100%;width:${ksaPct}%;background:linear-gradient(90deg,#a98143,#ead6af)"></div>
              </div>
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px">
                <span>فرع عدن، اليمن</span><strong>${k.adenQuotes} (${adenPct}%)</strong>
              </div>
              <div style="height:10px;border-radius:99px;background:var(--bg);overflow:hidden">
                <div style="height:100%;width:${adenPct}%;background:linear-gradient(90deg,#38bdf8,#7dd3fc)"></div>
              </div>
            </div>
          </div>
          ${data.recentLogs.length ? `
            <div style="margin-top:22px;padding-top:14px;border-top:1px solid var(--line)">
              <h4 style="margin-bottom:10px;color:var(--gold-soft)">آخر الأنشطة</h4>
              <div style="display:flex;flex-direction:column;gap:6px;font-size:12.5px">
                ${data.recentLogs.slice(0, 5).map((l) => `
                  <div style="display:flex;justify-content:space-between;gap:8px;color:var(--muted)">
                    <span>${esc(l.action)} • ${esc(l.entity)}</span>
                    <span style="font-family:var(--font-lat)">${esc((l.created_at || '').slice(5, 16))}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  // ---------- 2. QUOTES CRM ----------
  async function renderQuotes(el) {
    const params = new URLSearchParams();
    if (state.quoteFilter.branch) params.set('branch', state.quoteFilter.branch);
    if (state.quoteFilter.status) params.set('status', state.quoteFilter.status);
    if (state.quoteFilter.q) params.set('q', state.quoteFilter.q);
    const { quotes } = await api(`/api/admin/quotes?${params.toString()}`);

    el.innerHTML = `
      <div class="card">
        <div class="card-head">
          <div class="toolbar">
            <input id="qf-search" placeholder="بحث بالاسم، الهاتف، المرجع..." value="${esc(state.quoteFilter.q)}">
            ${canEditCMS() ? `
              <select id="qf-branch">
                <option value="">كل الفروع</option>
                <option value="ksa" ${state.quoteFilter.branch === 'ksa' ? 'selected' : ''}>السعودية</option>
                <option value="aden" ${state.quoteFilter.branch === 'aden' ? 'selected' : ''}>عدن، اليمن</option>
              </select>
            ` : ''}
            <select id="qf-status">
              <option value="">كل الحالات</option>
              ${Object.entries(STATUS_LABELS).map(([v, l]) => `<option value="${v}" ${state.quoteFilter.status === v ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-gold btn-sm" id="btn-qf-apply">تطبيق</button>
          </div>
          <a href="/api/admin/quotes/export.csv" class="btn btn-outline btn-sm">تصدير CSV / Excel</a>
        </div>
        ${quotes.length ? `
          <div class="table-wrap">
            <table>
              <thead><tr><th>المرجع</th><th>العميل</th><th>الهاتف</th><th>الفرع</th><th>الخدمة</th><th>الحالة</th><th>التاريخ</th><th>إجراء</th></tr></thead>
              <tbody>
                ${quotes.map((q) => {
                  const waClean = String(q.phone || '').replace(/\D+/g, '');
                  return `
                  <tr>
                    <td style="font-family:var(--font-lat)">${esc(q.ref_code)}</td>
                    <td><strong>${esc(q.name)}</strong><br><small class="muted">${esc(q.city || '-')}</small></td>
                    <td style="font-family:var(--font-lat);direction:ltr">${esc(q.phone)}</td>
                    <td><span class="badge b-branch">${esc(BRANCH_LABELS[q.branch] || q.branch)}</span></td>
                    <td>${esc(q.service_name || 'عام')}</td>
                    <td><span class="badge b-${esc(q.status)}">${esc(STATUS_LABELS[q.status] || q.status)}</span></td>
                    <td style="font-family:var(--font-lat);font-size:12px">${esc((q.created_at || '').slice(0, 16))}</td>
                    <td style="display:flex;gap:6px;flex-wrap:wrap">
                      <button type="button" class="btn btn-outline btn-xs" data-edit-quote='${esc(JSON.stringify(q))}'>عرض/تعديل</button>
                      ${waClean ? `<a class="btn btn-wa btn-xs" target="_blank" rel="noopener" href="https://wa.me/${waClean}">WA</a>` : ''}
                      ${canEditCMS() ? `<button type="button" class="btn btn-danger btn-xs" data-del-quote="${q.id}">حذف</button>` : ''}
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : '<p class="muted">لا توجد نتائج مطابقة.</p>'}
      </div>
    `;

    $('#btn-qf-apply').onclick = () => {
      state.quoteFilter.q = $('#qf-search').value.trim();
      state.quoteFilter.branch = $('#qf-branch') ? $('#qf-branch').value : '';
      state.quoteFilter.status = $('#qf-status').value;
      renderQuotes(el);
    };
  }

  // ---------- 3. SERVICES CMS ----------
  async function renderServices(el) {
    const { services } = await api('/api/admin/services');
    el.innerHTML = `
      <div class="card">
        <div class="card-head">
          <h3>الخدمات الحالية (${services.length})</h3>
          <button type="button" class="btn btn-gold btn-sm" id="btn-add-service">+ إضافة خدمة جديدة</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>الرمز</th><th>الخدمة (عربي)</th><th>Service (EN)</th><th>القطاع</th><th>الحالة</th><th>إجراء</th></tr></thead>
            <tbody>
              ${services.map((s) => `
                <tr>
                  <td style="font-family:var(--font-lat)">${esc(s.code)}</td>
                  <td><strong>${esc(s.ar)}</strong></td>
                  <td>${esc(s.en)}</td>
                  <td>${['المقاولات العامة', 'البنية التحتية والطاقة', 'الاتصالات'][s.pillar] || s.pillar}</td>
                  <td><span class="badge ${s.active ? 'b-closed' : 'b-off'}">${s.active ? 'مفعّلة' : 'مخفية'}</span></td>
                  <td style="display:flex;gap:6px">
                    <button type="button" class="btn btn-outline btn-xs" data-edit-srv='${esc(JSON.stringify(s))}'>تعديل</button>
                    <button type="button" class="btn btn-danger btn-xs" data-del-srv="${s.id}">حذف</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    $('#btn-add-service').onclick = () => openServiceModal(null);
  }

  function openServiceModal(s) {
    const isNew = !s;
    const item = s || { pillar: 0, code: 'DS-SVC-NEW', img: 'assets/srv-contracting.jpg', bpIndex: 1, ar: '', en: '', summaryAr: '', summaryEn: '', itemsAr: [], itemsEn: [], inclusionsAr: [], inclusionsEn: [], exclusionsAr: [], exclusionsEn: [], inputsAr: [], inputsEn: [], active: true };
    openModal(isNew ? 'إضافة خدمة جديدة' : `تعديل: ${item.ar}`, `
      <form id="srv-form" data-id="${isNew ? '' : item.id}">
        <div class="form-grid">
          <div class="field"><label>اسم الخدمة (عربي)</label><input name="ar" required value="${esc(item.ar)}"></div>
          <div class="field"><label>Service Name (EN)</label><input name="en" required value="${esc(item.en)}"></div>
          <div class="field"><label>الرمز</label><input name="code" value="${esc(item.code)}"></div>
          <div class="field"><label>القطاع</label>
            <select name="pillar">
              <option value="0" ${item.pillar == 0 ? 'selected' : ''}>01 - المقاولات العامة والبناء</option>
              <option value="1" ${item.pillar == 1 ? 'selected' : ''}>02 - البنية التحتية والطاقة</option>
              <option value="2" ${item.pillar == 2 ? 'selected' : ''}>03 - أبراج الاتصالات والشبكات</option>
            </select>
          </div>
          <div class="field"><label>مسار الصورة</label><input name="img" value="${esc(item.img)}"></div>
          <div class="field"><label>حالة الظهور</label>
            <select name="active">
              <option value="1" ${item.active ? 'selected' : ''}>مفعّلة بالموقع</option>
              <option value="0" ${!item.active ? 'selected' : ''}>مخفية</option>
            </select>
          </div>
          <div class="field full"><label>الوصف المختصر (عربي)</label><textarea name="summaryAr" rows="2">${esc(item.summaryAr)}</textarea></div>
          <div class="field full"><label>Short Summary (EN)</label><textarea name="summaryEn" rows="2">${esc(item.summaryEn)}</textarea></div>
          <div class="field full"><label>البنود الرئيسية (سطر لكل بند - عربي)</label><textarea name="itemsAr" rows="3">${esc((item.itemsAr || []).join('\n'))}</textarea></div>
          <div class="field full"><label>Key Items (one per line - EN)</label><textarea name="itemsEn" rows="3">${esc((item.itemsEn || []).join('\n'))}</textarea></div>
          <div class="field full"><label>ما يشمله النطاق (سطر لكل نقطة - عربي)</label><textarea name="inclusionsAr" rows="3">${esc((item.inclusionsAr || []).join('\n'))}</textarea></div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px">
          <button type="button" class="btn btn-outline" onclick="document.getElementById('admin-modal').close()">إلغاء</button>
          <button type="submit" class="btn btn-gold">${isNew ? 'إضافة وحفظ' : 'حفظ التعديلات'}</button>
        </div>
      </form>
    `);
  }

  // ---------- 4. BRANCHES CMS ----------
  async function renderBranches(el) {
    const { branches } = await api('/api/admin/branches');
    el.innerHTML = branches.map((b) => `
      <form class="card branch-form" data-id="${esc(b.id)}">
        <div class="card-head">
          <h3>${esc(b.countryAr)} <small class="muted">(${esc(b.code)})</small></h3>
          <button type="submit" class="btn btn-gold btn-sm">حفظ تعديلات الفرع</button>
        </div>
        <div class="form-grid">
          <div class="field"><label>اسم الفرع (عربي)</label><input name="countryAr" value="${esc(b.countryAr)}"></div>
          <div class="field"><label>Branch Name (EN)</label><input name="countryEn" value="${esc(b.countryEn)}"></div>
          <div class="field"><label>الدور (عربي)</label><input name="roleAr" value="${esc(b.roleAr)}"></div>
          <div class="field"><label>Role (EN)</label><input name="roleEn" value="${esc(b.roleEn)}"></div>
          <div class="field"><label>العنوان التفصيلي</label><input name="addressAr" value="${esc(b.addressAr || '')}" placeholder="المدينة / الحي / الشارع"></div>
          <div class="field"><label>أوقات العمل</label><input name="hoursAr" value="${esc(b.hoursAr || '')}" placeholder="مثال: السبت - الخميس 8 ص - 5 م"></div>
          <div class="field full"><label>الوصف (عربي)</label><textarea name="descAr" rows="2">${esc(b.descAr)}</textarea></div>
          <div class="field full">
            <label>أرقام الهواتف (JSON: display, raw, wa, labelAr, labelEn)</label>
            <textarea name="phones" rows="4" style="font-family:var(--font-lat);direction:ltr;font-size:12.5px">${esc(JSON.stringify(b.phones, null, 2))}</textarea>
          </div>
        </div>
      </form>
    `).join('');
  }

  // ---------- 5. GALLERY & UPLOADS ----------
  async function renderGallery(el) {
    const { gallery } = await api('/api/admin/gallery');
    el.innerHTML = `
      <div class="card">
        <div class="card-head"><h3>رفع صورة مشروع جديدة (حقيقية)</h3></div>
        <form id="upload-form" class="form-grid">
          <div class="field"><label>اختر صورة (JPG / PNG / WebP — حتى 5MB)</label><input type="file" name="file" accept="image/png,image/jpeg,image/webp" required></div>
          <div class="field"><label>عنوان الصورة (عربي)</label><input name="ar" required placeholder="مثال: تنفيذ برج اتصالات - عدن"></div>
          <div class="field"><label>Title (EN)</label><input name="en" placeholder="e.g. Telecom tower execution - Aden"></div>
          <div class="field"><label>القطاع</label>
            <select name="cat">
              <option value="0">المقاولات العامة</option>
              <option value="1">البنية التحتية والطاقة</option>
              <option value="2">أبراج الاتصالات</option>
            </select>
          </div>
          <div class="field full">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
              <input type="checkbox" name="isRealPhoto" checked style="width:auto">
              <span>تصنيف كـ <strong>صورة حقيقية موثّقة من مشروع منفّذ</strong></span>
            </label>
          </div>
          <div class="field full"><button type="submit" class="btn btn-gold">رفع الصورة وإضافتها للمعرض</button></div>
        </form>
      </div>

      <div class="card">
        <div class="card-head"><h3>صور المعرض (${gallery.length})</h3></div>
        <div class="media-grid">
          ${gallery.map((g) => `
            <div class="media-item">
              <img src="${esc(g.src)}" alt="${esc(g.ar)}">
              <div class="media-item-body">
                <strong>${esc(g.ar)}</strong>
                <span class="badge ${g.isRealPhoto ? 'b-closed' : 'b-quoted'}">${g.isRealPhoto ? 'صورة حقيقية' : 'صورة توضيحية'}</span>
                ${canEditCMS() ? `<button type="button" class="btn btn-danger btn-xs" data-del-gal="${g.id}">حذف</button>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // ---------- 6. GOOGLE SEO ----------
  async function renderSeo(el) {
    const { settings } = await api('/api/admin/settings');
    el.innerHTML = `
      <div class="two-col">
        <form id="seo-form" class="card">
          <div class="card-head"><h3>إعدادات الظهور في Google (SEO)</h3></div>
          <div class="field"><label>عنوان الموقع في نتائج بحث Google</label><input name="seoTitleAr" id="seo-title" value="${esc(settings.seoTitleAr)}"></div>
          <div class="field"><label>الوصف التعريفي (Meta Description)</label><textarea name="seoDescAr" id="seo-desc" rows="3">${esc(settings.seoDescAr)}</textarea></div>
          <div class="field"><label>الكلمات المفتاحية (مفصولة بفاصلة)</label><textarea name="seoKeywordsAr" rows="2">${esc(settings.seoKeywordsAr)}</textarea></div>
          <div class="field"><label>الرابط الرسمي للموقع (مثال: https://durrat-suhail.onrender.com)</label><input name="publicUrl" id="seo-url" dir="ltr" value="${esc(settings.publicUrl)}"></div>
          <div class="field"><label>رمز التحقق من Google Search Console</label><input name="googleVerify" dir="ltr" value="${esc(settings.googleVerify)}" placeholder="مثال: abc123XYZ..."></div>
          <div class="field"><label>البريد الرسمي للمشاريع</label><input name="email" dir="ltr" value="${esc(settings.email)}"></div>
          <button type="submit" class="btn btn-gold">حفظ إعدادات الـ SEO</button>
        </form>

        <div class="card" style="display:flex;flex-direction:column;gap:16px">
          <h3>معاينة شكل موقعك في نتائج Google</h3>
          <div class="serp-box">
            <div class="serp-url" id="serp-url">${esc(settings.publicUrl || location.origin)}</div>
            <div class="serp-title" id="serp-title">${esc(settings.seoTitleAr)}</div>
            <div class="serp-desc" id="serp-desc">${esc(settings.seoDescAr)}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a href="/sitemap.xml" target="_blank" class="btn btn-outline btn-sm">فحص Sitemap.xml ↗</a>
            <a href="/robots.txt" target="_blank" class="btn btn-outline btn-sm">فحص Robots.txt ↗</a>
          </div>
          <div style="padding:14px;border-radius:12px;background:rgba(208,168,98,0.08);border:1px solid var(--line-gold);font-size:13px">
            <strong style="color:var(--gold-soft);display:block;margin-bottom:6px">معلومة أمانة عن الترتيب الأول في جوجل:</strong>
            النظام يطبّق تلقائياً <strong>Schema.org JSON-LD</strong> و<code>sitemap.xml</code> و<code>robots.txt</code> ووسوم Open Graph للظهور باسم "درة سهيل للمقاولات". أما تصدّر كلمات عامة تنافسية فيعتمد على النطاق، زيارات حقيقية، تسجيل الموقع في <strong>Google Search Console</strong>، وإضافة ملف <strong>Google Business Profile</strong> للفرعين (السعودية وعدن).
          </div>
        </div>
      </div>
    `;
    const sync = () => {
      $('#serp-title').textContent = $('#seo-title').value;
      $('#serp-desc').textContent = $('#seo-desc').value;
      $('#serp-url').textContent = $('#seo-url').value || location.origin;
    };
    $('#seo-title').oninput = sync;
    $('#seo-desc').oninput = sync;
    $('#seo-url').oninput = sync;
  }

  // ---------- 7. USERS & ROLES ----------
  async function renderUsers(el) {
    const { users } = await api('/api/admin/users');
    el.innerHTML = `
      <div class="card">
        <div class="card-head">
          <h3>حسابات الإدارة والمطورين (${users.length})</h3>
          ${isAdmin() ? '<button type="button" class="btn btn-gold btn-sm" id="btn-add-user">+ إنشاء حساب جديد</button>' : ''}
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>الاسم</th><th>البريد الإلكتروني</th><th>الصلاحية</th><th>الحالة</th><th>آخر دخول</th><th>إجراء</th></tr></thead>
            <tbody>
              ${users.map((u) => `
                <tr>
                  <td><strong>${esc(u.name)}</strong></td>
                  <td style="font-family:var(--font-lat)">${esc(u.email)}</td>
                  <td><span class="badge b-quoted">${esc(ROLE_LABELS[u.role] || u.role)}</span></td>
                  <td><span class="badge ${u.active ? 'b-closed' : 'b-off'}">${u.active ? 'نشط' : 'معطّل'}</span></td>
                  <td style="font-family:var(--font-lat);font-size:12px">${esc(u.last_login_at || '-')}</td>
                  <td>
                    ${isAdmin() ? `
                      <button type="button" class="btn btn-outline btn-xs" data-toggle-user="${u.id}" data-active="${u.active ? 0 : 1}">${u.active ? 'تعطيل' : 'تفعيل'}</button>
                      ${u.id !== state.user.id ? `<button type="button" class="btn btn-danger btn-xs" data-del-user="${u.id}">حذف</button>` : ''}
                    ` : '<span class="muted">للمدير فقط</span>'}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    if ($('#btn-add-user')) {
      $('#btn-add-user').onclick = () => openModal('إنشاء حساب جديد', `
        <form id="user-form">
          <div class="field"><label>الاسم الكامل</label><input name="name" required></div>
          <div class="field"><label>البريد الإلكتروني</label><input name="email" type="email" required dir="ltr"></div>
          <div class="field"><label>كلمة المرور (8 خانات فأكثر)</label><input name="password" type="password" minlength="8" required dir="ltr"></div>
          <div class="field"><label>الدور والصلاحية</label>
            <select name="role">
              <option value="ksa_manager">مدير فرع السعودية (طلبات السعودية فقط)</option>
              <option value="aden_manager">مدير فرع عدن (طلبات عدن فقط)</option>
              <option value="developer">مطور النظام (النظام + الـ SEO + النسخ الاحتياطي)</option>
              <option value="admin">مدير عام (كامل الصلاحيات)</option>
            </select>
          </div>
          <button type="submit" class="btn btn-gold w-full">إنشاء الحساب</button>
        </form>
      `);
    }
  }

  // ---------- 8. DEVELOPER CONSOLE ----------
  async function renderDev(el) {
    const [health, audit] = await Promise.all([api('/api/admin/dev/health'), api('/api/admin/dev/audit')]);
    el.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><small>حالة الخادم</small><strong style="color:#4ade80;font-size:22px">HEALTHY</strong></div>
        <div class="kpi-card"><small>إصدار Node.js</small><strong style="font-size:22px">${esc(health.nodeVersion)}</strong></div>
        <div class="kpi-card"><small>الذاكرة المستخدمة</small><strong style="font-size:22px">${health.memoryMB} MB</strong></div>
        <div class="kpi-card"><small>حجم قاعدة SQLite</small><strong style="font-size:22px">${health.dbSizeKB} KB</strong></div>
        <div class="kpi-card"><small>ملفات الرفع</small><strong style="font-size:22px">${health.uploadFiles}</strong></div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-head">
            <h3>أعداد السجلات في SQLite</h3>
            <a href="/api/admin/dev/backup" class="btn btn-gold btn-sm">تنزيل نسخة احتياطية JSON</a>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>الجدول</th><th>عدد السجلات</th></tr></thead>
              <tbody>
                ${Object.entries(health.tableCounts).map(([t, c]) => `<tr><td style="font-family:var(--font-lat)">${esc(t)}</td><td><strong>${c}</strong></td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>سجل العمليات والتدقيق (Audit Log)</h3></div>
          <div style="max-height:360px;overflow-y:auto;display:flex;flex-direction:column;gap:8px">
            ${audit.logs.map((l) => `
              <div style="padding:10px;border-radius:9px;background:var(--bg);border:1px solid var(--line);font-size:12.5px">
                <div style="display:flex;justify-content:space-between;gap:8px">
                  <strong style="color:var(--gold-soft)">${esc(l.action)} • ${esc(l.entity)}</strong>
                  <span style="font-family:var(--font-lat);color:var(--muted)">${esc((l.created_at || '').slice(0, 16))}</span>
                </div>
                <div class="muted">${esc(l.user_email)} — ${esc(l.details || l.entity_id)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // ---------- GLOBAL EVENTS ----------
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('#login-error').hidden = true;
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: $('#login-email').value, password: $('#login-password').value })
      });
      state.user = data.user;
      showShell();
    } catch (err) {
      $('#login-error').textContent = err.message;
      $('#login-error').hidden = false;
    }
  });

  $('#btn-logout').onclick = async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    showLogin();
  };

  $('#btn-side-toggle').onclick = () => $('#sidebar').classList.toggle('open');
  $('#btn-modal-close').onclick = closeModal;

  $('#btn-change-pw').onclick = () => openModal('تغيير كلمة المرور', `
    <form id="pw-form">
      <div class="field"><label>كلمة المرور الحالية</label><input type="password" name="currentPassword" required dir="ltr"></div>
      <div class="field"><label>كلمة المرور الجديدة (8 خانات فأكثر)</label><input type="password" name="newPassword" minlength="8" required dir="ltr"></div>
      <button type="submit" class="btn btn-gold w-full">تحديث كلمة المرور</button>
    </form>
  `);

  document.addEventListener('click', async (e) => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) { loadTab(tabBtn.dataset.tab); return; }

    const goto = e.target.closest('[data-goto]');
    if (goto) { loadTab(goto.dataset.goto); return; }

    const eq = e.target.closest('[data-edit-quote]');
    if (eq) {
      const q = JSON.parse(eq.dataset.editQuote);
      openModal(`طلب ${q.ref_code} — ${q.name}`, `
        <form id="quote-edit-form" data-id="${q.id}">
          <p style="margin-bottom:12px"><strong>الفرع:</strong> ${esc(BRANCH_LABELS[q.branch] || q.branch)} | <strong>الهاتف:</strong> <span dir="ltr">${esc(q.phone)}</span> | <strong>الخدمة:</strong> ${esc(q.service_name || 'عام')}</p>
          <div style="padding:12px;border-radius:10px;background:var(--bg);border:1px solid var(--line);margin-bottom:14px">${esc(q.description)}</div>
          <div class="field"><label>حالة الطلب</label>
            <select name="status">
              ${Object.entries(STATUS_LABELS).map(([v, l]) => `<option value="${v}" ${q.status === v ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>ملاحظات الفريق الداخلية</label><textarea name="notes" rows="3">${esc(q.notes || '')}</textarea></div>
          <button type="submit" class="btn btn-gold w-full">حفظ التحديث</button>
        </form>
      `);
      return;
    }

    const dq = e.target.closest('[data-del-quote]');
    if (dq && confirm('حذف هذا الطلب نهائياً؟')) {
      await api(`/api/admin/quotes/${dq.dataset.delQuote}`, { method: 'DELETE' });
      toast('تم حذف الطلب');
      loadTab('quotes');
      return;
    }

    const es = e.target.closest('[data-edit-srv]');
    if (es) { openServiceModal(JSON.parse(es.dataset.editSrv)); return; }

    const ds = e.target.closest('[data-del-srv]');
    if (ds && confirm('حذف هذه الخدمة نهائياً؟')) {
      await api(`/api/admin/services/${ds.dataset.delSrv}`, { method: 'DELETE' });
      toast('تم حذف الخدمة');
      loadTab('services');
      return;
    }

    const dg = e.target.closest('[data-del-gal]');
    if (dg && confirm('حذف هذه الصورة من المعرض؟')) {
      await api(`/api/admin/gallery/${dg.dataset.delGal}`, { method: 'DELETE' });
      toast('تم حذف الصورة');
      loadTab('gallery');
      return;
    }

    const tu = e.target.closest('[data-toggle-user]');
    if (tu) {
      await api(`/api/admin/users/${tu.dataset.toggleUser}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: tu.dataset.active === '1' })
      });
      toast('تم تحديث حالة المستخدم');
      loadTab('users');
      return;
    }

    const du = e.target.closest('[data-del-user]');
    if (du && confirm('حذف هذا الحساب نهائياً؟')) {
      await api(`/api/admin/users/${du.dataset.delUser}`, { method: 'DELETE' });
      toast('تم حذف الحساب');
      loadTab('users');
    }
  });

  document.addEventListener('submit', async (e) => {
    const f = e.target;
    if (f.id === 'login-form') return;

    if (f.id === 'quote-edit-form') {
      e.preventDefault();
      const fd = new FormData(f);
      await api(`/api/admin/quotes/${f.dataset.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: fd.get('status'), notes: fd.get('notes') })
      });
      closeModal();
      toast('تم تحديث الطلب');
      loadTab('quotes');
    } else if (f.id === 'srv-form') {
      e.preventDefault();
      const fd = new FormData(f);
      const split = (k) => String(fd.get(k) || '').split('\n').map((x) => x.trim()).filter(Boolean);
      const payload = {
        ar: fd.get('ar'), en: fd.get('en'), code: fd.get('code'),
        pillar: Number(fd.get('pillar')), img: fd.get('img'), active: fd.get('active') === '1',
        summaryAr: fd.get('summaryAr'), summaryEn: fd.get('summaryEn'),
        itemsAr: split('itemsAr'), itemsEn: split('itemsEn'),
        inclusionsAr: split('inclusionsAr')
      };
      if (f.dataset.id) {
        await api(`/api/admin/services/${f.dataset.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await api('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) });
      }
      closeModal();
      toast('تم حفظ الخدمة وتحديث الموقع العام');
      loadTab('services');
    } else if (f.classList.contains('branch-form')) {
      e.preventDefault();
      const fd = new FormData(f);
      let phones;
      try { phones = JSON.parse(fd.get('phones')); } catch { toast('صيغة JSON لأرقام الهواتف غير صحيحة'); return; }
      await api(`/api/admin/branches/${f.dataset.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          countryAr: fd.get('countryAr'), countryEn: fd.get('countryEn'),
          roleAr: fd.get('roleAr'), roleEn: fd.get('roleEn'),
          addressAr: fd.get('addressAr'), hoursAr: fd.get('hoursAr'),
          descAr: fd.get('descAr'), phones
        })
      });
      toast('تم حفظ بيانات الفرع وتحديث الموقع العام');
    } else if (f.id === 'upload-form') {
      e.preventDefault();
      const fd = new FormData(f);
      const file = fd.get('file');
      if (!file || !file.size) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const up = await api('/api/admin/upload', { method: 'POST', body: JSON.stringify({ dataUrl: reader.result }) });
          await api('/api/admin/gallery', {
            method: 'POST',
            body: JSON.stringify({
              src: up.src, ar: fd.get('ar'), en: fd.get('en'), cat: fd.get('cat'), isRealPhoto: fd.get('isRealPhoto') === 'on'
            })
          });
          toast('تم رفع الصورة وإضافتها للمعرض');
          loadTab('gallery');
        } catch (err) {
          toast(err.message);
        }
      };
      reader.readAsDataURL(file);
    } else if (f.id === 'seo-form') {
      e.preventDefault();
      const fd = new FormData(f);
      await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(Object.fromEntries(fd.entries())) });
      toast('تم حفظ إعدادات الـ SEO وتحديث الموقع العام');
    } else if (f.id === 'user-form') {
      e.preventDefault();
      const fd = new FormData(f);
      await api('/api/admin/users', { method: 'POST', body: JSON.stringify(Object.fromEntries(fd.entries())) });
      closeModal();
      toast('تم إنشاء الحساب الجديد');
      loadTab('users');
    } else if (f.id === 'pw-form') {
      e.preventDefault();
      const fd = new FormData(f);
      try {
        await api('/api/auth/change-password', { method: 'POST', body: JSON.stringify(Object.fromEntries(fd.entries())) });
        closeModal();
        toast('تم تحديث كلمة المرور بنجاح');
      } catch (err) {
        toast(err.message);
      }
    }
  });

  // Boot: check existing session
  (async () => {
    try {
      const { user } = await api('/api/auth/me');
      state.user = user;
      showShell();
    } catch {
      showLogin();
    }
  })();
})();
