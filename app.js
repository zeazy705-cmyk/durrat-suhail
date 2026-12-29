/* ==========================================================================
   DURRAT SUHAIL CONTRACTING — ENTERPRISE SPA ENGINE
   STC-level visual choreography, interactive CAD studio, scope configurator,
   executive 9-slide presentation deck, dual-branch KSA & Aden contact hub.
   ========================================================================== */

(function () {
  const D = window.DS_DATA;
  const BP = window.DS_BLUEPRINTS;

  const state = {
    lang: 0, // 0 = AR, 1 = EN
    heroIdx: 0,
    heroTimer: null,
    serviceFilter: 'all',
    catalogView: 'grid',
    drawingTab: 'blueprints',
    homeBpIdx: 0,
    bpOpts: { grid: true, detail: true, dims: true, labels: true, light: false },
    modalBpIdx: 0,
    slideIdx: 0,
    config: { branch: 'ksa', services: [0], stage: 'idea' },
    prefillService: 0,
    prefillBranch: 'ksa'
  };

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const t = (ar, en) => (state.lang ? en : ar);
  const arrow = () => (state.lang ? '→' : '←');

  // Toast feedback
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
  }

  // Copy text helper
  function copyText(val) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(() => {
        toast(t(`تم نسخ: ${val}`, `Copied: ${val}`));
      }).catch(() => fallbackCopy(val));
    } else {
      fallbackCopy(val);
    }
  }
  function fallbackCopy(val) {
    const ta = document.createElement('textarea');
    ta.value = val;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    toast(t(`تم نسخ: ${val}`, `Copied: ${val}`));
  }

  // Safe image fallback (shows architectural schematic if file missing)
  window.__dsImgFallback = function (img, bpIdx) {
    const wrap = img.parentElement;
    if (!wrap || wrap.dataset.fallbackDone) return;
    wrap.dataset.fallbackDone = '1';
    img.style.display = 'none';
    const holder = document.createElement('div');
    holder.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;background:#0c1622;';
    holder.innerHTML = BP.render(bpIdx || 0, state.lang, { light: false, labels: false, dims: false });
    const svg = holder.querySelector('svg');
    if (svg) svg.style.cssText = 'width:100%;height:100%;object-fit:cover;';
    wrap.prepend(holder);
  };

  // Helper: branch phone rows
  function renderPhoneRows(branch) {
    return branch.phones.map((ph) => `
      <div class="phone-row">
        <div>
          <small style="color:var(--gold-soft);display:block;font-size:11.5px">${t(ph.labelAr, ph.labelEn)}</small>
          <span class="phone-num">${ph.display}</span>
        </div>
        <div class="phone-actions">
          <a class="mini-btn" href="tel:${ph.raw}">${t('اتصال', 'Call')}</a>
          <a class="mini-btn wa" target="_blank" rel="noopener" href="https://wa.me/${ph.wa}?text=${encodeURIComponent(t('مرحباً مؤسسة درة سهيل، أرغب بالاستفسار عن مشروع.', 'Hello Durrat Suhail, I would like to inquire about a project.'))}">${t('واتساب', 'WhatsApp')}</a>
          <button type="button" class="mini-btn" data-copy="${ph.raw}" title="${t('نسخ الرقم', 'Copy number')}">${t('نسخ', 'Copy')}</button>
        </div>
      </div>
    `).join('');
  }

  // Interactive vector map of Arabian Peninsula (Saudi Arabia <-> Aden, Yemen)
  function renderRegionMapSVG() {
    return `
    <svg viewBox="0 0 760 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${t('خريطة التواجد في السعودية وعدن', 'Operational presence map: Saudi Arabia and Aden')}">
      <defs>
        <radialGradient id="glowGold" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#d0a862" stop-opacity="0.7"/>
          <stop offset="100%" stop-color="#d0a862" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="routeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e8d09f"/>
          <stop offset="100%" stop-color="#a98143"/>
        </linearGradient>
      </defs>
      <!-- Technical Grid -->
      <g stroke="rgba(255,255,255,0.05)" stroke-width="1">
        ${Array.from({ length: 15 }, (_, i) => `<line x1="${i * 54}" y1="0" x2="${i * 54}" y2="560"/>`).join('')}
        ${Array.from({ length: 11 }, (_, i) => `<line x1="0" y1="${i * 54}" x2="760" y2="${i * 54}"/>`).join('')}
      </g>
      <!-- Abstract Arabian Peninsula silhouette -->
      <path d="M128 84 L298 62 L398 112 L520 148 L578 212 L640 248 L646 312 L592 380 L478 446 L354 494 L276 462 L236 392 L180 302 L124 218 Z"
            fill="rgba(24,33,44,0.88)" stroke="rgba(208,168,98,0.42)" stroke-width="2"/>
      <!-- Topographic contour rings -->
      <path d="M190 140 Q320 120 450 185 T540 315 Q450 400 320 410 Q230 330 190 140 Z"
            fill="none" stroke="rgba(208,168,98,0.14)" stroke-width="1.2" stroke-dasharray="6 6"/>
      <path d="M245 190 Q340 175 425 225 T465 320 Q395 360 305 350 Q260 285 245 190 Z"
            fill="none" stroke="rgba(208,168,98,0.11)" stroke-width="1"/>
      <!-- Sea Label Hints -->
      <text x="128" y="395" fill="rgba(255,255,255,0.28)" font-size="14" font-family="IBM Plex Sans Arabic,sans-serif">${t('البحر الأحمر', 'Red Sea')}</text>
      <text x="455" y="510" fill="rgba(255,255,255,0.28)" font-size="14" font-family="IBM Plex Sans Arabic,sans-serif">${t('خليج عدن', 'Gulf of Aden')}</text>
      <text x="580" y="138" fill="rgba(255,255,255,0.28)" font-size="14" font-family="IBM Plex Sans Arabic,sans-serif">${t('الخليج العربي', 'Arabian Gulf')}</text>

      <!-- Active Connection Arc (KSA <-> Aden) -->
      <path d="M356 226 Q290 340 340 462" fill="none" stroke="url(#routeGrad)" stroke-width="2.5" stroke-dasharray="8 6">
        <animate attributeName="stroke-dashoffset" from="28" to="0" dur="2s" repeatCount="indefinite"/>
      </path>

      <!-- KSA Hub Beacon -->
      <circle cx="356" cy="226" r="56" fill="url(#glowGold)"/>
      <circle cx="356" cy="226" r="18" fill="none" stroke="#d0a862" stroke-width="1.5" opacity="0.7">
        <animate attributeName="r" values="10;26;10" dur="3s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.9;0;0.9" dur="3s" repeatCount="indefinite"/>
      </circle>
      <circle cx="356" cy="226" r="8" fill="#ead6af" stroke="#0f1115" stroke-width="2.5"/>
      <g>
        <rect x="380" y="192" width="218" height="62" rx="10" fill="rgba(12,17,24,0.94)" stroke="rgba(208,168,98,0.55)"/>
        <text x="489" y="217" text-anchor="middle" fill="#ead6af" font-size="15" font-weight="700" font-family="IBM Plex Sans Arabic,sans-serif">${t('المملكة العربية السعودية', 'Saudi Arabia HQ')}</text>
        <text x="489" y="240" text-anchor="middle" fill="#ffffff" font-size="13.5" font-family="Space Grotesk,sans-serif" direction="ltr">+966 55 800 9829</text>
      </g>

      <!-- Aden, Yemen Hub Beacon -->
      <circle cx="340" cy="462" r="52" fill="url(#glowGold)"/>
      <circle cx="340" cy="462" r="18" fill="none" stroke="#d0a862" stroke-width="1.5" opacity="0.7">
        <animate attributeName="r" values="10;26;10" dur="3s" begin="1s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.9;0;0.9" dur="3s" begin="1s" repeatCount="indefinite"/>
      </circle>
      <circle cx="340" cy="462" r="8" fill="#ead6af" stroke="#0f1115" stroke-width="2.5"/>
      <g>
        <rect x="64" y="424" width="250" height="78" rx="10" fill="rgba(12,17,24,0.94)" stroke="rgba(208,168,98,0.55)"/>
        <text x="189" y="449" text-anchor="middle" fill="#ead6af" font-size="15" font-weight="700" font-family="IBM Plex Sans Arabic,sans-serif">${t('فرع عدن — اليمن', 'Aden Branch — Yemen')}</text>
        <text x="189" y="470" text-anchor="middle" fill="#ffffff" font-size="13" font-family="Space Grotesk,sans-serif" direction="ltr">+967 777 212 611</text>
        <text x="189" y="490" text-anchor="middle" fill="#ffffff" font-size="13" font-family="Space Grotesk,sans-serif" direction="ltr">+967 771 422 622</text>
      </g>

      <!-- Dual Operation Label -->
      <rect x="24" y="22" width="220" height="34" rx="17" fill="rgba(169,129,67,0.16)" stroke="rgba(208,168,98,0.45)"/>
      <text x="134" y="44" text-anchor="middle" fill="#ead6af" font-size="12.5" font-weight="600" font-family="Space Grotesk,IBM Plex Sans Arabic,sans-serif">KSA ↔ ADEN OPERATIONS</text>
    </svg>`;
  }

  // Service card component
  function renderServiceCard(s) {
    const p = D.pillars[s.pillar];
    return `
      <article class="srv-card reveal">
        <div class="srv-media">
          <img src="${s.img}" alt="${t(s.ar, s.en)}" loading="lazy" onerror="window.__dsImgFallback(this, ${s.bpIndex})">
          <div class="srv-media-overlay"></div>
          <div class="srv-badges">
            <span class="srv-pillar-tag">${t(p.ar, p.en)}</span>
            <span class="srv-code">${s.code}</span>
          </div>
        </div>
        <div class="srv-body">
          <h3>${t(s.ar, s.en)}</h3>
          <p>${t(s.summaryAr, s.summaryEn)}</p>
          <div class="srv-tags">
            ${t(s.itemsAr, s.itemsEn).map(item => `<span class="srv-tag">${item}</span>`).join('')}
          </div>
          <div class="srv-foot">
            <a class="btn-link" href="#service/${s.id}">${t('التفاصيل والمخطط', 'Details & drawing')} <span>${arrow()}</span></a>
            <a class="btn btn-dark btn-sm np" href="#contact" data-prefill-service="${s.id}">${t('اطلب عرض سعر', 'Quote')}</a>
          </div>
        </div>
      </article>
    `;
  }

  // Interactive Blueprint Layer Pills
  function renderLayerPills() {
    const defs = [
      ['grid', t('الشبكة', 'Grid')],
      ['detail', t('التفاصيل والتسليح', 'Detail / Steel')],
      ['dims', t('الأبعاد', 'Dimensions')],
      ['labels', t('التسميات', 'Labels')]
    ];
    return defs.map(([k, lbl]) => `
      <button type="button" class="layer-pill ${state.bpOpts[k] ? 'active' : ''}" data-bp-layer="${k}">${lbl}</button>
    `).join('');
  }

  // Interactive Scope Configurator summary calculator
  function getConfigSummary() {
    const br = D.branches.find(b => b.id === state.config.branch) || D.branches[0];
    const selectedSvcs = state.config.services.length
      ? state.config.services.map(id => D.services[id]).filter(Boolean)
      : [D.services[0]];
    const stageLabels = {
      idea: t('دراسة فكرة أولية / استفسار مبدئي', 'Early concept / initial inquiry'),
      drawings: t('توجد مخططات أولية جاهزة للمراجعة', 'Preliminary drawings ready for review'),
      ready: t('موقع جاهز للتنفيذ الفوري', 'Site ready for immediate execution')
    };
    const waTarget = br.phones[0];
    const msgLines = [
      t('مرحباً مؤسسة درة سهيل للمقاولات،', 'Hello Durrat Suhail Contracting,'),
      `${t('الفرع المطلوب:', 'Preferred branch:')} ${t(br.countryAr, br.countryEn)}`,
      `${t('الخدمات:', 'Services:')} ${selectedSvcs.map(s => t(s.ar, s.en)).join('، ')}`,
      `${t('حالة المشروع:', 'Project stage:')} ${stageLabels[state.config.stage]}`
    ];
    const waUrl = `https://wa.me/${waTarget.wa}?text=${encodeURIComponent(msgLines.join('\n'))}`;
    const mailUrl = `mailto:${D.brand.email}?subject=${encodeURIComponent(t('طلب دراسة مشروع - درة سهيل', 'Project Brief - Durrat Suhail'))}&body=${encodeURIComponent(msgLines.join('\n'))}`;
    return { br, selectedSvcs, stageLabel: stageLabels[state.config.stage], waUrl, mailUrl, waTarget };
  }

  function renderConfiguratorOutput() {
    const sum = getConfigSummary();
    return `
      <div class="code-chip">LIVE BRIEF BUILDER</div>
      <h3>${t('ملخص جاهزية مشروعك', 'Your Project Readiness Brief')}</h3>
      <p style="color:rgba(255,255,255,0.72);font-size:14.5px">
        ${t('الفرع الموصى به للتواصل المباشر:', 'Recommended direct branch:')} <strong style="color:var(--gold-soft)">${t(sum.br.countryAr, sum.br.countryEn)}</strong>
      </p>
      <ul class="config-output-list">
        <li><strong>${t('الخدمات المحددة:', 'Selected services:')}</strong> ${sum.selectedSvcs.map(s => t(s.ar, s.en)).join(' • ')}</li>
        <li><strong>${t('المرحلة الحالية:', 'Current stage:')}</strong> ${sum.stageLabel}</li>
        <li><strong>${t('خطوتنا الأولى:', 'Our first step:')}</strong> ${t('مراجعة الموقع والمخططات وتثبيت نطاق مكتوب واضح قبل التسعير النهائي.', 'Review site & drawings and lock a clear written scope before execution.')}</li>
        <li><strong>${t('المستندات المقترحة:', 'Suggested inputs:')}</strong> ${t('المدينة، وصف موجز، صور أو مخطط إن توفر.', 'City, brief description, photos or drawings if available.')}</li>
      </ul>
      <div class="config-output-actions">
        <a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${sum.waUrl}">${t(`إرسال الملخص عبر واتساب (${t(sum.br.roleAr, sum.br.roleEn)})`, `Send brief on WhatsApp (${sum.br.roleEn})`)}</a>
        ${sum.br.id === 'aden' && sum.br.phones[1] ? `
          <a class="btn btn-outline-light btn-sm" target="_blank" rel="noopener" href="https://wa.me/${sum.br.phones[1].wa}?text=${encodeURIComponent(t('مرحباً فرع عدن، أود مناقشة مشروع معكم.', 'Hello Aden branch, I would like to discuss a project.'))}">${t('واتساب خط عدن الثاني', 'WhatsApp Aden Line 2')} (<bdi>${sum.br.phones[1].display}</bdi>)</a>
        ` : ''}
        <a class="btn btn-outline-light btn-sm" href="${sum.mailUrl}">${t('فتح مسودة البريد الإلكتروني', 'Open email draft')}</a>
      </div>
    `;
  }

  function renderPresenceSection() {
    return `
      <section class="section section-dark presence-section">
        <div class="presence-bg" aria-hidden="true"></div>
        <div class="container">
          <div class="section-head">
            <div class="section-head-copy">
              <span class="eyebrow">${t('حضور إقليمي مباشر', 'Direct Regional Presence')}</span>
              <h2>${t('من المملكة العربية السعودية إلى فرع عدن، اليمن', 'From Saudi Arabia to our Aden, Yemen branch')}</h2>
              <p class="lead">${t('خطوط تواصل مباشرة ومفتوحة دون وسيط — اختر الفرع الأقرب لمشروعك وتواصل اتصالاً أو عبر واتساب فوراً.', 'Direct, unfiltered contact lines — choose the branch closest to your project and reach us via Call or WhatsApp right away.')}</p>
            </div>
            <a class="btn btn-gold" href="#contact">${t('صفحة الفروع وطلب عرض السعر', 'Full branches & quote form')}</a>
          </div>
          <div class="presence-grid">
            <div class="branch-cards reveal">
              ${D.branches.map(br => `
                <div class="branch-card">
                  <div class="branch-head">
                    <div>
                      <span class="branch-tag">${t(br.roleAr, br.roleEn)}</span>
                      <h3 style="margin-top:8px;color:#fff">${t(br.countryAr, br.countryEn)}</h3>
                    </div>
                    <span class="code-chip">${br.code}</span>
                  </div>
                  <p style="color:rgba(255,255,255,0.72);font-size:14.5px">${t(br.descAr, br.descEn)}</p>
                  ${renderPhoneRows(br)}
                </div>
              `).join('')}
              <div class="branch-card" style="padding:18px 26px">
                <div class="phone-row" style="padding:0;border:0;background:none">
                  <div>
                    <small style="color:var(--gold-soft);display:block;font-size:11.5px">${t('البريد الرسمي للمشاريع', 'Official Projects Email')}</small>
                    <a class="phone-num" href="mailto:${D.brand.email}" style="font-size:16px">${D.brand.email}</a>
                  </div>
                  <div class="phone-actions">
                    <button type="button" class="mini-btn" data-copy="${D.brand.email}">${t('نسخ البريد', 'Copy')}</button>
                  </div>
                </div>
              </div>
            </div>
            <div class="region-map-card reveal">
              ${renderRegionMapSVG()}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderMethodSection() {
    return `
      <section class="section section-paper">
        <div class="container">
          <div class="section-head">
            <div class="section-head-copy">
              <span class="eyebrow">${t('منهجية الدقة والوضوح', 'Precision & Clarity Protocol')}</span>
              <h2>${t('لا ننفذ ما لم نقسه ونوثّقه بوضوح', 'We never build what we have not measured and documented')}</h2>
              <p class="lead">${t('أربع بوابات هندسية واضحة تضمن أن يبدأ مشروعك على أرضية صلبة وينتهي بملف تسليم مرتب.', 'Four transparent engineering gates ensuring every project starts on solid ground and ends with a clean handover dossier.')}</p>
            </div>
            <a class="btn btn-outline" href="#method">${t('استعرض معايير الجودة والسلامة', 'View QA & HSE standards')}</a>
          </div>
          <div class="method-grid">
            ${D.methodSteps.map(st => `
              <div class="method-card reveal">
                <span class="method-num">${st.num}</span>
                <h3>${t(st.ar, st.en)}</h3>
                <p style="color:var(--muted);font-size:14.5px">${t(st.descAr, st.descEn)}</p>
                <div class="method-artifact">${t(st.artifactAr, st.artifactEn)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderCtaBanner() {
    return `
      <section class="section">
        <div class="container">
          <div class="cta-banner reveal">
            <div class="cta-banner-copy">
              <span class="eyebrow" style="color:var(--gold-bright)">${t('جاهزون للخطوة الأولى', 'Ready for Step One')}</span>
              <h2>${t('لديك أرض، منشأة، أو موقع ينتظر التنفيذ؟', 'Have a site, facility or project waiting to start?')}</h2>
              <p>${t('أرسل المدينة ووصفاً مختصراً لمشروعك — وسنوضح لك الخطوة الهندسية الأولى بوضوح تام، سواء عبر مكتب السعودية أو فرع عدن.', 'Share the city and a brief scope — we will define the exact first engineering step through Saudi Arabia HQ or our Aden branch.')}</p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:12px">
              <a class="btn btn-gold btn-lg" href="#contact">${t('اطلب عرض سعر الآن', 'Request a Quote')}</a>
              <button type="button" class="btn btn-outline-light btn-lg" data-open-deck>${t('شاهد العرض التقديمي', 'Play Presentation')}</button>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // ---------- PAGE VIEWS ----------
  const views = {
    home() {
      const p = D.pillars[state.heroIdx];
      const tickerItems = [
        t('المقاولات العامة', 'General Contracting'),
        t('المساحة والمخططات الهندسية', 'Surveys & Layouts'),
        t('الأعمال المدنية والخرسانة', 'Civil & Concrete'),
        t('الكهرباء وحوامل الكابلات', 'Power & Cable Trays'),
        t('شبكات التأريض والحماية', 'Earthing Networks'),
        t('إدارة المشاريع والإشراف QA/QC', 'Project Management & QA/QC'),
        t('أبراج وشبكات الاتصالات', 'Telecom Towers & Networks'),
        t('المملكة العربية السعودية', 'Saudi Arabia'),
        t('فرع عدن — اليمن', 'Aden Branch — Yemen')
      ];
      const filteredSvcs = state.serviceFilter === 'all'
        ? D.services
        : D.services.filter(s => String(s.pillar) === String(state.serviceFilter));

      return `
        <!-- 1. STC-INSPIRED FULL-BLEED CINEMATIC HERO -->
        <section class="hero" aria-label="${t('الواجهة الرئيسية', 'Hero showcase')}">
          <div class="hero-slides" aria-hidden="true">
            ${D.pillars.map((pl, idx) => `
              <div class="hero-slide-bg ${idx === state.heroIdx ? 'active' : ''}" data-hero-bg="${idx}">
                <img src="${pl.heroImg}" alt="" onerror="window.__dsImgFallback(this, ${idx === 2 ? 0 : idx === 1 ? 4 : 1})">
              </div>
            `).join('')}
          </div>
          <div class="hero-overlay" aria-hidden="true"></div>
          <div class="hero-grid-fx" aria-hidden="true"></div>

          <div class="container hero-body">
            <div class="hero-content" id="hero-copy">
              <div class="hero-status-bar">
                <span class="dot" aria-hidden="true"></span>
                <span>${p.coord}</span>
                <span style="opacity:.45">|</span>
                <span>${t('3 قطاعات متكاملة • فرعان مباشران', '3 Integrated Pillars • 2 Direct Branches')}</span>
              </div>
              <h1>${t(p.heroTitleAr, p.heroTitleEn)}</h1>
              <p class="hero-lead">${t(p.heroLeadAr, p.heroLeadEn)}</p>
              <div class="hero-cta-row">
                <a class="btn btn-gold btn-lg" href="#services">${t('استكشف جميع الخدمات', 'Explore All Services')} ${arrow()}</a>
                <button type="button" class="btn btn-outline-light btn-lg" data-open-deck>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                  ${t('العرض التقديمي (9 شرائح)', 'Executive Deck (9 slides)')}
                </button>
                <a class="btn btn-outline-light btn-lg" href="#catalog">${t('الكتالوج الرقمي', 'Digital Catalog')}</a>
              </div>
              <div class="hero-branches-inline">
                <a href="tel:+966558009829"><strong>${t('السعودية:', 'KSA:')}</strong> <bdi>+966 55 800 9829</bdi></a>
                <a href="tel:+967777212611"><strong>${t('عدن 1:', 'Aden 1:')}</strong> <bdi>+967 777 212 611</bdi></a>
                <a href="tel:+967771422622"><strong>${t('عدن 2:', 'Aden 2:')}</strong> <bdi>+967 771 422 622</bdi></a>
              </div>
            </div>
          </div>

          <div class="hero-dock">
            <div class="container" style="padding-inline:0">
              <div class="hero-pillars" role="tablist" aria-label="${t('قطاعات الأعمال الرئيسية', 'Core business pillars')}">
                ${D.pillars.map((pl, idx) => `
                  <button type="button" class="hero-pillar-btn" role="tab" aria-selected="${idx === state.heroIdx}" data-hero-idx="${idx}">
                    <div class="hero-pillar-top">
                      <span class="hero-pillar-num">${pl.num} / ${pl.code}</span>
                      <span>${idx === state.heroIdx ? '●' : '○'}</span>
                    </div>
                    <strong>${t(pl.ar, pl.en)}</strong>
                    <small>${t(pl.shortAr, pl.shortEn)}</small>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        </section>

        <!-- 2. INFINITE CAPABILITY TICKER -->
        <div class="ticker-strip" aria-hidden="true">
          <div class="ticker-track">
            ${[...tickerItems, ...tickerItems].map(item => `<span class="ticker-item"><i></i>${item}</span>`).join('')}
          </div>
        </div>

        <!-- 3. EXECUTIVE MANIFESTO & TRUST PRINCIPLES -->
        <section class="section">
          <div class="container">
            <div class="manifesto-grid">
              <div class="reveal">
                <span class="eyebrow">${t('فلسفة درة سهيل الهندسية', 'Our Engineering Philosophy')}</span>
                <p class="manifesto-quote">${t('الاحتراف لا يقتصر على قطاع واحد — بل في وضوح المخطط، ودقة القياس، وسلامة التنفيذ من أول متر وحتى التسليم النهائي.', 'True professionalism is never confined to one sector — it lives in clear drawings, exact surveys, and safe execution from meter one to handover.')}</p>
                <div style="margin-top:24px;display:flex;flex-wrap:wrap;gap:12px">
                  <a class="btn btn-dark" href="#about">${t('تعرّف على المؤسسة', 'About Durrat Suhail')}</a>
                  <a class="btn btn-outline" href="#drawings">${t('استعرض المكتبة الهندسية', 'Engineering Library')}</a>
                </div>
              </div>
              <div class="principles-grid reveal">
                ${D.principles.map(pr => `
                  <div class="principle-card">
                    <span class="principle-num">0${['A', 'B', 'C', 'D'].indexOf(pr.num) + 1} — ${pr.num}</span>
                    <h4>${t(pr.ar, pr.en)}</h4>
                    <p>${t(pr.descAr, pr.descEn)}</p>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </section>

        <!-- 4. ALL SERVICES UNIVERSE (3 BALANCED PILLARS, 6 CORE SERVICES) -->
        <section class="section section-paper">
          <div class="container">
            <div class="section-head">
              <div class="section-head-copy">
                <span class="eyebrow">${t('منظومة خدماتنا الكاملة', 'Complete Services Portfolio')}</span>
                <h2>${t('ستة خطوط عمل متكاملة — لا نقتصر على الاتصالات فقط', 'Six integrated service lines — far beyond telecom alone')}</h2>
                <p class="lead">${t('اختر القطاع لعرض الخدمات المتخصصة، أو تصفّح كامل قدراتنا من المقاولات العامة والأعمال المدنية إلى الطاقة وإدارة المشاريع وأبراج الاتصالات.', 'Filter by pillar or browse our full portfolio spanning general contracting, civil works, power infrastructure, project management, and telecom towers.')}</p>
              </div>
              <a class="btn btn-dark" href="#catalog">${t('افتح الكتالوج القابل للطباعة PDF', 'Open Printable PDF Catalog')}</a>
            </div>
            <div class="filter-bar" role="group" aria-label="${t('تصفية الخدمات', 'Filter services')}">
              <button type="button" class="filter-pill ${state.serviceFilter === 'all' ? 'active' : ''}" data-srv-filter="all">${t('جميع الخدمات (6)', 'All Services (6)')}</button>
              ${D.pillars.map(pl => `
                <button type="button" class="filter-pill ${String(state.serviceFilter) === String(pl.id) ? 'active' : ''}" data-srv-filter="${pl.id}">${t(pl.ar, pl.en)}</button>
              `).join('')}
            </div>
            <div class="services-grid" id="home-services-grid">
              ${filteredSvcs.map(renderServiceCard).join('')}
            </div>
          </div>
        </section>

        <!-- 5. INTERACTIVE BLUEPRINT STUDIO SPLIT -->
        <section class="section section-blueprint">
          <div class="container">
            <div class="section-head">
              <div class="section-head-copy">
                <span class="eyebrow">${t('المكتبة الهندسية التفاعلية', 'Interactive CAD Studio')}</span>
                <h2>${t('الدقة التي تراها بعينك قبل أن يبدأ التنفيذ', 'Precision you can inspect before work begins')}</h2>
                <p class="lead">${t('بدّل بين اللوحات التوضيحية، شغّل أو أخفِ طبقات التسليح والأبعاد والتسميات، وكبّر أي تفصيل أو نزّله بدقة 4K PNG وSVG.', 'Switch between illustrative engineering sheets, toggle rebar/dimension/label layers, zoom full-screen, or export in 4K PNG & SVG.')}</p>
              </div>
              <a class="btn btn-gold" href="#drawings">${t('المكتبة الكاملة (8 لوحات)', 'All 8 Engineering Sheets')}</a>
            </div>
            <div class="bp-split">
              <div class="bp-viewer-card reveal">
                <div class="bp-viewer-head">
                  <span class="code-chip" id="home-bp-code">${BP.sheets[state.homeBpIdx].code}</span>
                  <div class="bp-layer-pills" id="home-bp-layers">${renderLayerPills()}</div>
                </div>
                <div class="bp-viewer-canvas" id="home-bp-canvas" data-open-bp="${state.homeBpIdx}" title="${t('اضغط للتكبير الكامل', 'Click to open fullscreen inspector')}">
                  ${BP.render(state.homeBpIdx, state.lang, state.bpOpts)}
                </div>
              </div>
              <div class="reveal">
                <h3 style="color:#fff">${t('اختر لوحة للمعاينة الفورية', 'Select a sheet to preview')}</h3>
                <div class="bp-sheet-list">
                  ${BP.sheets.slice(0, 5).map((sh, idx) => `
                    <button type="button" class="bp-sheet-btn ${idx === state.homeBpIdx ? 'active' : ''}" data-home-bp="${idx}">
                      <div>
                        <strong>${t(sh.ar, sh.en)}</strong>
                        <small>${t(sh.catAr, sh.catEn)} • ${sh.code}</small>
                      </div>
                      <span>${arrow()}</span>
                    </button>
                  `).join('')}
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:10px">
                  <button type="button" class="btn btn-gold" data-open-bp="${state.homeBpIdx}">${t('فتح في وضع التكبير الكامل', 'Open Fullscreen Inspector')}</button>
                  <button type="button" class="btn btn-outline-light" data-dl-bp-png="${state.homeBpIdx}">PNG 4K</button>
                </div>
                <p style="font-size:12.5px;color:rgba(255,255,255,0.52);margin-top:12px">
                  ${t('ملاحظة شفافية: الرسومات توضيحية لشرح منهجية العمل وليست مخططات تنفيذية لمشاريع محددة.', 'Transparency note: Diagrams illustrate methodology, not stamped construction drawings.')}
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- 6. PRESENTATION DECK SPOTLIGHT -->
        <section class="section">
          <div class="container">
            <div class="deck-spotlight reveal">
              <div>
                <span class="eyebrow" style="color:var(--gold-bright)">${t('العرض التقديمي التنفيذي', 'Executive Presentation Deck')}</span>
                <h2>${t('اعرض قدرات المؤسسة كاملة في 9 شرائح تفاعلية', 'Explore our full profile in 9 interactive slides')}</h2>
                <p class="lead" style="margin-top:14px">${t('عرض تقديمي مصمم للاجتماعات وصناع القرار: يشمل هويتنا، الانتشار في السعودية وعدن، القطاعات الثلاثة، الرسومات الهندسية، ومنهجية التنفيذ.', 'Built for decision-makers and meetings: company overview, KSA & Aden branches, all 3 pillars, engineering drawings, and execution protocol.')}</p>
                <div style="margin-top:26px;display:flex;flex-wrap:wrap;gap:12px">
                  <button type="button" class="btn btn-gold btn-lg" data-open-deck>${t('تشغيل العرض التقديمي الآن', 'Launch Presentation Now')}</button>
                  <a class="btn btn-outline-light btn-lg" href="#catalog">${t('الكتالوج التفصيلي', 'Open Full Catalog')}</a>
                </div>
              </div>
              <div class="deck-preview-stack">
                <div class="deck-mock-frame" data-open-deck role="button" tabindex="0" aria-label="${t('تشغيل العرض التقديمي', 'Play presentation')}">
                  <img src="assets/hero-construction.jpg" alt="${t('غلاف العرض التقديمي', 'Presentation cover')}">
                  <div class="deck-mock-overlay">
                    <div style="display:flex;justify-content:space-between;align-items:center">
                      <span class="code-chip">9 SLIDES • AR / EN</span>
                      <span style="font-size:12px;color:rgba(255,255,255,0.7)">${t('تحكم بلوحة المفاتيح واللمس', 'Keyboard & touch ready')}</span>
                    </div>
                    <div class="play-orb">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="7 4 21 12 7 20 7 4"/></svg>
                    </div>
                    <div>
                      <strong style="font-size:19px;display:block">${t('مؤسسة درة سهيل للمقاولات', 'Durrat Suhail Contracting')}</strong>
                      <small style="color:var(--gold-soft)">${t('السعودية • عدن، اليمن', 'Saudi Arabia • Aden, Yemen')}</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 7. 4-STAGE PRECISION PROTOCOL -->
        ${renderMethodSection()}

        <!-- 8. INTERACTIVE PROJECT SCOPE CONFIGURATOR (CURIOSITY ENGINE) -->
        <section class="section">
          <div class="container">
            <div class="section-head">
              <div class="section-head-copy">
                <span class="eyebrow">${t('مُصمّم نطاق المشروع التفاعلي', 'Interactive Scope Builder')}</span>
                <h2>${t('حدّد ملامح مشروعك في 3 خطوات واحصل على ملخص فوري', 'Shape your project in 3 clicks & get an instant brief')}</h2>
                <p class="lead">${t('أداة عملية تختصر وقتك: اختر الفرع والخدمات وحالة الموقع لتجهيز رسالة احترافية جاهزة للإرسال عبر واتساب أو البريد.', 'Choose branch, services, and readiness stage to build a clean structured brief ready for WhatsApp or email.')}</p>
              </div>
            </div>
            <div class="configurator-shell reveal">
              <div class="config-steps">
                <div>
                  <div class="config-group-label"><span>1</span>${t('أين يقع المشروع أو أي فرع تفضّل؟', 'Which branch serves your project?')}</div>
                  <div class="choice-grid">
                    ${D.branches.map(br => `
                      <button type="button" class="choice-chip ${state.config.branch === br.id ? 'selected' : ''}" data-cfg-branch="${br.id}">${t(br.countryAr, br.countryEn)}</button>
                    `).join('')}
                  </div>
                </div>
                <div>
                  <div class="config-group-label"><span>2</span>${t('ما الخدمات المطلوبة؟ (يمكن اختيار أكثر من خدمة)', 'Which services do you need? (multi-select)')}</div>
                  <div class="choice-grid">
                    ${D.services.map(s => `
                      <button type="button" class="choice-chip ${state.config.services.includes(s.id) ? 'selected' : ''}" data-cfg-svc="${s.id}">${t(s.ar, s.en)}</button>
                    `).join('')}
                  </div>
                </div>
                <div>
                  <div class="config-group-label"><span>3</span>${t('ما المرحلة الحالية للمشروع؟', 'What is the current project stage?')}</div>
                  <div class="choice-grid">
                    <button type="button" class="choice-chip ${state.config.stage === 'idea' ? 'selected' : ''}" data-cfg-stage="idea">${t('فكرة / استشارة أولية', 'Concept / Early Inquiry')}</button>
                    <button type="button" class="choice-chip ${state.config.stage === 'drawings' ? 'selected' : ''}" data-cfg-stage="drawings">${t('توجد مخططات جاهزة', 'Drawings Ready')}</button>
                    <button type="button" class="choice-chip ${state.config.stage === 'ready' ? 'selected' : ''}" data-cfg-stage="ready">${t('موقع جاهز للتنفيذ', 'Ready to Mobilize')}</button>
                  </div>
                </div>
              </div>
              <div class="config-output" id="config-output">
                ${renderConfiguratorOutput()}
              </div>
            </div>
          </div>
        </section>

        <!-- 9. REGIONAL PRESENCE (KSA + ADEN, YEMEN) -->
        ${renderPresenceSection()}

        <!-- 10. FINAL CONVERSION BANNER -->
        ${renderCtaBanner()}
      `;
    },

    about() {
      return `
        <section class="page-hero">
          <div class="container">
            <div class="breadcrumb"><a href="#home">${t('الرئيسية', 'Home')}</a><span>/</span><span>${t('من نحن', 'About')}</span></div>
            <h1>${t('مؤسسة درة سهيل للمقاولات', 'Durrat Suhail Contracting')}</h1>
            <p class="lead">${t('شريك تنفيذي يجمع بين المقاولات العامة، المساحة والمخططات، الأعمال المدنية، الكهرباء والتأريض، إدارة المشاريع، وأبراج وشبكات الاتصالات — عبر السعودية وفرع عدن باليمن.', 'An execution partner uniting general contracting, surveys, civil works, power & earthing, project management, and telecom towers — across Saudi Arabia and Aden, Yemen.')}</p>
          </div>
        </section>
        <section class="section">
          <div class="container">
            <div class="principles-grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">
              ${D.aboutBlocks.map(b => `
                <div class="principle-card reveal" style="padding:30px">
                  <span class="principle-num">${b.code}</span>
                  <h3>${t(b.ar, b.en)}</h3>
                  <p style="margin-top:10px;font-size:15px">${t(b.descAr, b.descEn)}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </section>
        ${renderMethodSection()}
        ${renderPresenceSection()}
      `;
    },

    services() {
      const list = state.serviceFilter === 'all'
        ? D.services
        : D.services.filter(s => String(s.pillar) === String(state.serviceFilter));
      return `
        <section class="page-hero">
          <div class="container">
            <div class="breadcrumb"><a href="#home">${t('الرئيسية', 'Home')}</a><span>/</span><span>${t('خدماتنا', 'Services')}</span></div>
            <h1>${t('منظومة الخدمات الهندسية المتكاملة', 'Integrated Engineering Services')}</h1>
            <p class="lead">${t('ثلاث ركائز رئيسية وستة خطوط عمل متخصصة تغطي دورة المشروع كاملة من القياس الأولي وحتى ملف التسليم.', 'Three balanced pillars and six specialized service lines covering the entire project lifecycle from survey to handover.')}</p>
          </div>
        </section>
        <section class="section section-paper">
          <div class="container">
            <div class="filter-bar">
              <button type="button" class="filter-pill ${state.serviceFilter === 'all' ? 'active' : ''}" data-srv-filter="all">${t('الكل (6)', 'All (6)')}</button>
              ${D.pillars.map(pl => `
                <button type="button" class="filter-pill ${String(state.serviceFilter) === String(pl.id) ? 'active' : ''}" data-srv-filter="${pl.id}">${t(pl.ar, pl.en)}</button>
              `).join('')}
            </div>
            <div class="services-grid">${list.map(renderServiceCard).join('')}</div>
          </div>
        </section>
        <section class="section">
          <div class="container">
            <div class="section-head">
              <div class="section-head-copy">
                <span class="eyebrow">${t('مصفوفة مقارنة سريعة', 'Quick Scope Matrix')}</span>
                <h2>${t('قارن نطاق كل خدمة ومخرجاتها الأساسية', 'Compare scope & primary outputs')}</h2>
              </div>
            </div>
            <div class="table-wrap reveal">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>${t('الرمز', 'Code')}</th>
                    <th>${t('الخدمة', 'Service')}</th>
                    <th>${t('الركيزة', 'Pillar')}</th>
                    <th>${t('أبرز البنود', 'Key Elements')}</th>
                    <th>${t('الإجراء', 'Action')}</th>
                  </tr>
                </thead>
                <tbody>
                  ${D.services.map(s => `
                    <tr>
                      <td><span class="code-chip code-chip-dark">${s.code}</span></td>
                      <td><strong>${t(s.ar, s.en)}</strong></td>
                      <td>${t(D.pillars[s.pillar].ar, D.pillars[s.pillar].en)}</td>
                      <td>${t(s.itemsAr, s.itemsEn).join(' • ')}</td>
                      <td><a class="btn-link" href="#service/${s.id}">${t('التفاصيل', 'Details')} ${arrow()}</a></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </section>
        ${renderCtaBanner()}
      `;
    },

    serviceDetail(id) {
      const s = D.services[id] || D.services[0];
      const p = D.pillars[s.pillar];
      return `
        <section class="page-hero">
          <div class="container">
            <div class="breadcrumb">
              <a href="#home">${t('الرئيسية', 'Home')}</a><span>/</span>
              <a href="#services">${t('خدماتنا', 'Services')}</a><span>/</span>
              <span>${t(s.ar, s.en)}</span>
            </div>
            <span class="code-chip" style="margin-bottom:14px">${s.code} • ${t(p.ar, p.en)}</span>
            <h1>${t(s.ar, s.en)}</h1>
            <p class="lead">${t(s.summaryAr, s.summaryEn)}</p>
            <div style="margin-top:24px;display:flex;flex-wrap:wrap;gap:12px">
              <a class="btn btn-gold" href="#contact" data-prefill-service="${s.id}">${t('اطلب عرض سعر لهذه الخدمة', 'Request quote for this service')}</a>
              <button type="button" class="btn btn-outline-light" data-open-bp="${s.bpIndex}">${t('استعرض المخطط المرتبط', 'Inspect linked drawing')}</button>
            </div>
          </div>
        </section>
        <section class="section">
          <div class="container">
            <div class="bp-split" style="align-items:start">
              <div class="reveal" style="display:flex;flex-direction:column;gap:22px">
                <div class="srv-media" style="border-radius:var(--radius-lg);overflow:hidden;border:1px solid var(--line)">
                  <img src="${s.img}" alt="${t(s.ar, s.en)}" onerror="window.__dsImgFallback(this, ${s.bpIndex})">
                </div>
                <div class="bp-viewer-card">
                  <div class="bp-viewer-head">
                    <span class="code-chip">${BP.sheets[s.bpIndex].code} — ${t(BP.sheets[s.bpIndex].ar, BP.sheets[s.bpIndex].en)}</span>
                    <button type="button" class="mini-btn" data-open-bp="${s.bpIndex}">${t('تكبير', 'Zoom')}</button>
                  </div>
                  <div class="bp-viewer-canvas" data-open-bp="${s.bpIndex}">
                    ${BP.render(s.bpIndex, state.lang, state.bpOpts)}
                  </div>
                </div>
              </div>
              <div class="reveal" style="display:flex;flex-direction:column;gap:20px">
                <div class="principle-card">
                  <h4>${t('ما يشمله نطاق العمل عادةً', 'Typical Scope Inclusions')}</h4>
                  <ul style="margin:10px 0 0;padding-inline-start:18px;color:var(--muted);font-size:14.5px;display:flex;flex-direction:column;gap:6px">
                    ${t(s.inclusionsAr, s.inclusionsEn).map(i => `<li>${i}</li>`).join('')}
                  </ul>
                </div>
                <div class="principle-card">
                  <h4>${t('ما لا يُشمل إلا باتفاق مكتوب', 'Exclusions (Unless Agreed)')}</h4>
                  <ul style="margin:10px 0 0;padding-inline-start:18px;color:var(--muted);font-size:14.5px;display:flex;flex-direction:column;gap:6px">
                    ${t(s.exclusionsAr, s.exclusionsEn).map(i => `<li>${i}</li>`).join('')}
                  </ul>
                </div>
                <div class="principle-card" style="border-color:var(--line-gold)">
                  <h4>${t('ما نحتاجه منك لبدء الدراسة', 'Inputs Needed to Start')}</h4>
                  <ul style="margin:10px 0 0;padding-inline-start:18px;color:var(--ink);font-size:14.5px;display:flex;flex-direction:column;gap:6px">
                    ${t(s.inputsAr, s.inputsEn).map(i => `<li>${i}</li>`).join('')}
                  </ul>
                </div>
                <a class="btn btn-gold btn-lg" href="#contact" data-prefill-service="${s.id}">${t('جهّز طلب عرض السعر الآن', 'Prepare Quote Request')}</a>
              </div>
            </div>
          </div>
        </section>
      `;
    },

    catalog() {
      const list = state.serviceFilter === 'all'
        ? D.services
        : D.services.filter(s => String(s.pillar) === String(state.serviceFilter));
      return `
        <section class="page-hero">
          <div class="container">
            <div class="breadcrumb"><a href="#home">${t('الرئيسية', 'Home')}</a><span>/</span><span>${t('الكتالوج والعرض', 'Catalog')}</span></div>
            <h1>${t('الكتالوج الرقمي والعرض التقديمي', 'Digital Catalog & Executive Deck')}</h1>
            <p class="lead">${t('تصفّح كافة خدمات مؤسسة درة سهيل، بدّل بين العرض الشبكي والقائمة التفصيلية، شغّل العرض التقديمي التفاعلي، أو صدّر الكتالوج كملف PDF للطباعة.', 'Browse all services, switch between grid & list layouts, launch the 9-slide presentation deck, or print/save a structured PDF brochure.')}</p>
            <div style="margin-top:24px;display:flex;flex-wrap:wrap;gap:12px" class="np">
              <button type="button" class="btn btn-gold" id="btn-print-brochure">${t('طباعة / حفظ الكتالوج PDF', 'Print / Save PDF Brochure')}</button>
              <button type="button" class="btn btn-outline-light" data-open-deck>${t('تشغيل العرض التقديمي (9 شرائح)', 'Launch Presentation (9 slides)')}</button>
            </div>
          </div>
        </section>
        <section class="section section-paper">
          <div class="container">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;margin-bottom:24px" class="np">
              <div class="filter-bar" style="margin:0">
                <button type="button" class="filter-pill ${state.serviceFilter === 'all' ? 'active' : ''}" data-srv-filter="all">${t('جميع الخدمات (6)', 'All (6)')}</button>
                ${D.pillars.map(pl => `
                  <button type="button" class="filter-pill ${String(state.serviceFilter) === String(pl.id) ? 'active' : ''}" data-srv-filter="${pl.id}">${t(pl.ar, pl.en)}</button>
                `).join('')}
              </div>
              <div style="display:flex;gap:8px">
                <button type="button" class="filter-pill ${state.catalogView === 'grid' ? 'active' : ''}" data-cat-view="grid">${t('شبكة', 'Grid')}</button>
                <button type="button" class="filter-pill ${state.catalogView === 'list' ? 'active' : ''}" data-cat-view="list">${t('قائمة', 'List')}</button>
              </div>
            </div>
            <div class="services-grid ${state.catalogView === 'list' ? 'list-view' : ''}">
              ${list.map(renderServiceCard).join('')}
            </div>
          </div>
        </section>
        ${renderMethodSection()}
      `;
    },

    drawings() {
      return `
        <section class="page-hero">
          <div class="container">
            <div class="breadcrumb"><a href="#home">${t('الرئيسية', 'Home')}</a><span>/</span><span>${t('المكتبة الهندسية', 'Engineering Library')}</span></div>
            <h1>${t('الرسومات الهندسية والمعرض البصري', 'Engineering Drawings & Visual Gallery')}</h1>
            <p class="lead">${t('8 لوحات فنية تفاعلية قابلة للتحكم في الطبقات والتكبير والتنزيل بدقة 4K PNG وSVG، إلى جانب معرض بصري تصوّري يعكس نطاق أعمالنا.', '8 interactive CAD-style sheets with layer toggles, zoom & 4K PNG/SVG downloads, alongside an illustrative visual gallery representing our scope.')}</p>
            <div class="filter-bar" style="margin-top:24px;margin-bottom:0">
              <button type="button" class="filter-pill ${state.drawingTab === 'blueprints' ? 'active' : ''}" style="border-color:rgba(255,255,255,0.2)" data-draw-tab="blueprints">${t('الرسومات الهندسية (8)', 'Engineering Sheets (8)')}</button>
              <button type="button" class="filter-pill ${state.drawingTab === 'photos' ? 'active' : ''}" style="border-color:rgba(255,255,255,0.2)" data-draw-tab="photos">${t('المعرض البصري لنطاق الأعمال', 'Visual Scope Gallery')}</button>
            </div>
          </div>
        </section>
        ${state.drawingTab === 'blueprints' ? `
          <section class="section section-blueprint">
            <div class="container">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;margin-bottom:24px">
                <div class="bp-layer-pills">${renderLayerPills()}</div>
                <button type="button" class="btn btn-outline-light btn-sm" id="btn-toggle-cad-theme">
                  ${state.bpOpts.light ? t('الوضع الداكن (Blueprint)', 'Switch to Dark Blueprint') : t('وضع الطباعة الفاتح (CAD Light)', 'Switch to Light CAD')}
                </button>
              </div>
              <div class="gal-grid">
                ${BP.sheets.map((sh, i) => `
                  <div class="bp-card reveal">
                    <button type="button" class="bp-card-btn" data-open-bp="${i}" aria-label="${t(sh.ar, sh.en)}">
                      ${BP.render(i, state.lang, state.bpOpts)}
                    </button>
                    <div class="bp-card-foot">
                      <div>
                        <strong>${t(sh.ar, sh.en)}</strong>
                        <small>${sh.code} • ${t(sh.catAr, sh.catEn)}</small>
                      </div>
                      <div style="display:flex;gap:6px">
                        <button type="button" class="mini-btn" data-open-bp="${i}">${t('تكبير', 'Zoom')}</button>
                        <button type="button" class="mini-btn" data-dl-bp-png="${i}">4K</button>
                      </div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </section>
        ` : `
          <section class="section section-paper">
            <div class="container">
              <p class="lead" style="margin-bottom:26px">${t('ملاحظة: الصور أدناه صور تصوّرية عالية الدقة لتمثيل بيئة ونطاق خدماتنا الهندسية، وليست توثيقاً لمواقع منفذة بعينها.', 'Note: Visuals below are high-resolution illustrative scenes representing our service scope, not completed project site photographs.')}</p>
              <div class="photo-grid">
                ${D.galleryPhotos.map((ph, i) => `
                  <button type="button" class="photo-card reveal" data-lightbox="${i}">
                    <div style="position:relative;aspect-ratio:16/10;background:#1a1f28;overflow:hidden">
                      <img src="${ph.src}" alt="${t(ph.ar, ph.en)}" loading="lazy" onerror="window.__dsImgFallback(this, ${ph.cat === '2' ? 0 : ph.cat === '1' ? 4 : 1})">
                    </div>
                    <div class="photo-card-cap">
                      <strong>${t(ph.ar, ph.en)}</strong>
                      <small>${t('صورة توضيحية لنطاق العمل', 'Illustrative scope visual')}</small>
                    </div>
                  </button>
                `).join('')}
              </div>
            </div>
          </section>
        `}
      `;
    },

    method() {
      return `
        <section class="page-hero">
          <div class="container">
            <div class="breadcrumb"><a href="#home">${t('الرئيسية', 'Home')}</a><span>/</span><span>${t('الدقة والجودة', 'Precision')}</span></div>
            <h1>${t('الدقة والوضوح والسلامة في العمل', 'Precision, Clarity & Site Safety')}</h1>
            <p class="lead">${t('كيف نحمي وقتك ومشروعك عبر إجراءات واضحة لا تقبل الاجتهاد العشوائي أو الغموض التعاقدي.', 'How we protect your timeline and asset value through clear procedures that eliminate guesswork and ambiguity.')}</p>
          </div>
        </section>
        ${renderMethodSection()}
        <section class="section">
          <div class="container">
            <div class="principles-grid" style="grid-template-columns:repeat(auto-fit,minmax(270px,1fr))">
              ${D.principles.map(p => `
                <div class="principle-card reveal" style="padding:28px">
                  <span class="principle-num">${p.num}</span>
                  <h3>${t(p.ar, p.en)}</h3>
                  <p style="margin-top:8px">${t(p.descAr, p.descEn)}</p>
                </div>
              `).join('')}
            </div>
            <div style="margin-top:40px" class="bp-viewer-card reveal">
              <div class="bp-viewer-head">
                <span class="code-chip">DS-ENG-08 — ${t('تسلسل بوابات الجودة والتسليم', 'QA/QC Inspection Gate Flow')}</span>
                <button type="button" class="mini-btn" data-open-bp="7">${t('فتح بملء الشاشة', 'Fullscreen')}</button>
              </div>
              <div class="bp-viewer-canvas" data-open-bp="7">
                ${BP.render(7, state.lang, state.bpOpts)}
              </div>
            </div>
          </div>
        </section>
        ${renderCtaBanner()}
      `;
    },

    contact() {
      return `
        <section class="page-hero">
          <div class="container">
            <div class="breadcrumb"><a href="#home">${t('الرئيسية', 'Home')}</a><span>/</span><span>${t('الفروع والتواصل', 'Branches & Contact')}</span></div>
            <h1>${t('الفروع ومركز طلب عروض الأسعار', 'Branches & Quote Request Center')}</h1>
            <p class="lead">${t('تواصل مباشرة مع مركز المملكة العربية السعودية أو فرع عدن في اليمن — اتصال، واتساب، أو بريد رسمي.', 'Reach Saudi Arabia HQ or our Aden, Yemen branch directly via Call, WhatsApp, or official email.')}</p>
          </div>
        </section>
        <section class="section section-paper">
          <div class="container">
            <div class="contact-layout">
              <div class="branch-cards reveal">
                ${D.branches.map(br => `
                  <div class="branch-card" style="background:var(--obsidian)">
                    <div class="branch-head">
                      <div>
                        <span class="branch-tag">${t(br.roleAr, br.roleEn)}</span>
                        <h3 style="margin-top:8px;color:#fff">${t(br.countryAr, br.countryEn)}</h3>
                      </div>
                      <span class="code-chip">${br.code}</span>
                    </div>
                    <p style="color:rgba(255,255,255,0.74);font-size:14.5px">${t(br.descAr, br.descEn)}</p>
                    ${renderPhoneRows(br)}
                  </div>
                `).join('')}
                <div class="branch-card" style="background:var(--obsidian);padding:18px 26px">
                  <div class="phone-row" style="padding:0;border:0;background:none">
                    <div>
                      <small style="color:var(--gold-soft);display:block;font-size:11.5px">${t('البريد الإلكتروني الرسمي', 'Official Email')}</small>
                      <a class="phone-num" href="mailto:${D.brand.email}" style="font-size:16px">${D.brand.email}</a>
                    </div>
                    <button type="button" class="mini-btn" data-copy="${D.brand.email}">${t('نسخ', 'Copy')}</button>
                  </div>
                </div>
              </div>

              <form id="quote-form" class="form-card reveal">
                <span class="eyebrow">${t('نموذج منظم وسريع', 'Structured Inquiry')}</span>
                <h2 style="font-size:28px;margin-bottom:20px">${t('اطلب عرض سعر أو دراسة مشروع', 'Request a Quote or Site Study')}</h2>
                <div class="form-grid">
                  <div class="field">
                    <label for="qf-name">${t('الاسم الكامل *', 'Full Name *')}</label>
                    <input id="qf-name" name="name" required placeholder="${t('الاسم أو اسم الجهة', 'Your name or company')}">
                  </div>
                  <div class="field">
                    <label for="qf-phone">${t('رقم الهاتف / واتساب *', 'Phone / WhatsApp *')}</label>
                    <input id="qf-phone" name="phone" required type="tel" placeholder="+966 / +967 ...">
                  </div>
                  <div class="field">
                    <label for="qf-branch">${t('الفرع المستهدف', 'Target Branch')}</label>
                    <select id="qf-branch" name="branch">
                      ${D.branches.map(br => `<option value="${br.id}" ${br.id === state.prefillBranch ? 'selected' : ''}>${t(br.countryAr, br.countryEn)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field">
                    <label for="qf-city">${t('مدينة المشروع', 'Project City')}</label>
                    <input id="qf-city" name="city" placeholder="${t('مثال: الرياض، جدة، عدن...', 'e.g. Riyadh, Jeddah, Aden...')}">
                  </div>
                  <div class="field full">
                    <label for="qf-service">${t('الخدمة الأساسية', 'Primary Service')}</label>
                    <select id="qf-service" name="service">
                      ${D.services.map(s => `<option value="${s.id}" ${s.id === state.prefillService ? 'selected' : ''}>${t(s.ar, s.en)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field full">
                    <label for="qf-desc">${t('وصف مختصر للمشروع *', 'Brief Project Description *')}</label>
                    <textarea id="qf-desc" name="desc" required rows="4" placeholder="${t('اكتب نبذة عن الموقع أو المساحة أو الأعمال المطلوبة...', 'Describe the site, scope, or works needed...')}"></textarea>
                  </div>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px">
                  ${window.__DS_LIVE_SERVER ? `<button type="submit" class="btn btn-gold btn-lg" data-send-mode="system">${t('إرسال وحفظ الطلب بالنظام', 'Submit & Save to System')}</button>` : ''}
                  <button type="submit" class="btn ${window.__DS_LIVE_SERVER ? 'btn-whatsapp' : 'btn-gold'} btn-lg" data-send-mode="whatsapp">${t('إرسال عبر واتساب الفرع', 'Send via Branch WhatsApp')}</button>
                  <button type="submit" class="btn btn-dark btn-lg" data-send-mode="email">${t('تجهيز رسالة بريد رسمية', 'Prepare Formal Email')}</button>
                </div>
                <div id="qf-result" hidden style="margin-top:14px;padding:14px 16px;border-radius:12px;background:#ecfdf5;border:1px solid #16a34a;color:#14532d;font-size:14px"></div>
                <p class="form-note">${window.__DS_LIVE_SERVER ? t('عند الضغط على "إرسال وحفظ الطلب بالنظام" يُحفظ طلبك مباشرة في قاعدة البيانات برقم مرجعي فوري ويظهر فوراً في لوحة الإدارة.', 'Submitting saves your inquiry directly in our database with a tracking reference visible in the admin dashboard.') : t('ملاحظة: يفتح هذا النموذج واتساب أو برنامج البريد لديك برسالة مرتبة وجاهزة — لا يتم إرسال أو تخزين أي بيانات على خوادم خارجية حتى تضغط إرسال بنفسك.', 'Note: Opens WhatsApp or your mail app with a pre-formatted message. Nothing is sent or stored externally until you hit send.')}</p>
              </form>
            </div>
          </div>
        </section>
      `;
    }
  };

  // ---------- CHROME RENDERING ----------
  function renderChrome(route) {
    document.documentElement.lang = state.lang ? 'en' : 'ar';
    document.documentElement.dir = state.lang ? 'ltr' : 'rtl';
    $('#brand-title').textContent = t(D.brand.shortAr, D.brand.shortEn);
    $('#brand-sub').textContent = t(D.brand.taglineAr, D.brand.taglineEn);
    $('#top-deck-label').textContent = t('العرض التقديمي', 'Deck');
    $('#top-cta').textContent = t('ابدأ مشروعك', 'Start Project');
    $('#btn-lang').textContent = state.lang ? 'عربي' : 'EN';
    $('#quick-dock-label').textContent = t('تواصل سريع', 'Quick Contact');

    const navHtml = D.nav.map(n => `
      <a class="nav-link" href="#${n.id}" ${n.id === route ? 'aria-current="page"' : ''}>${t(n.ar, n.en)}</a>
    `).join('');
    $('#main-nav').innerHTML = navHtml;
    $('#mobile-nav').innerHTML = navHtml;

    $('#mobile-branches').innerHTML = D.branches.map(br => `
      <div>
        <strong style="color:var(--gold-soft)">${t(br.countryAr, br.countryEn)}</strong>
        ${br.phones.map(ph => `<div><a href="tel:${ph.raw}"><bdi>${ph.display}</bdi></a></div>`).join('')}
      </div>
    `).join('');

    $('#quick-dock-panel').innerHTML = D.branches.map(br => `
      <div class="qd-branch">
        <strong>${t(br.countryAr, br.countryEn)}</strong>
        ${br.phones.map(ph => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:5px">
            <span style="font-family:var(--font-lat);direction:ltr">${ph.display}</span>
            <span class="qd-links">
              <a class="mini-btn" href="tel:${ph.raw}">${t('اتصال', 'Call')}</a>
              <a class="mini-btn wa" target="_blank" rel="noopener" href="https://wa.me/${ph.wa}">WA</a>
            </span>
          </div>
        `).join('')}
      </div>
    `).join('') + `<a class="btn btn-gold btn-sm" href="#contact">${t('طلب عرض سعر منظم', 'Request Formal Quote')}</a>`;

    $('#site-footer').innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div class="footer-col">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
              <img src="logo.svg" alt="درة سهيل" style="height:44px;background:#fff;padding:5px;border-radius:10px">
              <div>
                <strong style="color:#fff;display:block">${t(D.brand.ar, D.brand.en)}</strong>
                <small style="color:var(--gold-soft)">${t(D.brand.taglineAr, D.brand.taglineEn)}</small>
              </div>
            </div>
            <p style="font-size:14px;line-height:1.75">${t('مقاولات عامة، مساحة ومخططات، أعمال مدنية وخرسانية، كهرباء وكابلات وتأريض، إدارة مشاريع، وأبراج وشبكات اتصالات — بتنفيذ موثق وشفاف.', 'General contracting, surveys, civil & concrete, power & earthing, project management, and telecom towers — delivered with clarity.')}</p>
          </div>
          <div class="footer-col">
            <h4>${t('التنقل السريع', 'Quick Links')}</h4>
            <div class="footer-links">
              ${D.nav.map(n => `<a href="#${n.id}">${t(n.ar, n.en)}</a>`).join('')}
            </div>
          </div>
          <div class="footer-col">
            <h4>${t('خدماتنا', 'Services')}</h4>
            <div class="footer-links">
              ${D.services.map(s => `<a href="#service/${s.id}">${t(s.ar, s.en)}</a>`).join('')}
            </div>
          </div>
          <div class="footer-col">
            <h4>${t('الفروع والتواصل المباشر', 'Direct Branch Contacts')}</h4>
            <div class="footer-links">
              ${D.branches.map(br => `
                <div style="margin-bottom:8px">
                  <strong style="color:#fff;font-size:13.5px">${t(br.countryAr, br.countryEn)}</strong>
                  ${br.phones.map(ph => `<div><a href="tel:${ph.raw}"><bdi>${ph.display}</bdi></a></div>`).join('')}
                </div>
              `).join('')}
              <a href="mailto:${D.brand.email}"><bdi>${D.brand.email}</bdi></a>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© ${D.brand.year} ${t(D.brand.ar, D.brand.en)}. ${t('جميع الحقوق محفوظة.', 'All rights reserved.')}</span>
          <span>${window.__DS_LIVE_SERVER ? `<a href="/admin" style="color:var(--gold-soft);margin-inline-end:14px">${t('بوابة الإدارة والمطورين', 'Admin & Dev Portal')}</a>` : ''}${t('الرسومات الهندسية والصور التوضيحية تعكس منهجية ونطاق الأعمال.', 'Diagrams and illustrative visuals depict our methodology & scope.')}</span>
        </div>
      </div>
    `;
  }

  // ---------- PRESENTATION DECK ----------
  function renderDeck() {
    const slides = D.slides;
    const s = slides[state.slideIdx];
    $('#deck-title-meta').textContent = t(D.brand.ar, D.brand.en);
    $('#deck-counter').textContent = `${state.slideIdx + 1} / ${slides.length}`;
    $('#deck-progress').style.width = `${((state.slideIdx + 1) / slides.length) * 100}%`;
    $('#btn-deck-prev').textContent = `${state.lang ? '←' : '→'} ${t('السابق', 'Previous')}`;
    $('#btn-deck-next').textContent = `${t('التالي', 'Next')} ${state.lang ? '→' : '←'}`;

    let html = '';
    if (s.type === 'cover') {
      html = `
        <div class="slide-inner full" style="position:relative;padding:44px 32px;border-radius:var(--radius-lg);overflow:hidden;border:1px solid var(--line-gold);background:linear-gradient(135deg,rgba(15,17,21,0.92),rgba(15,17,21,0.72))">
          ${s.img ? `<img src="${s.img}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.24;z-index:-1">` : ''}
          <span class="eyebrow" style="justify-content:center;color:var(--gold-bright)">${t(s.kickerAr, s.kickerEn)}</span>
          <h1 style="font-size:clamp(34px,5.2vw,66px)">${t(s.titleAr, s.titleEn)}</h1>
          <p class="lead" style="margin-inline:auto;margin-top:18px;color:rgba(255,255,255,0.86)">${t(s.subtitleAr, s.subtitleEn)}</p>
          ${s.cta ? `
            <div style="margin-top:30px;display:flex;flex-wrap:wrap;gap:12px;justify-content:center">
              <a class="btn btn-gold btn-lg" href="#contact" id="deck-go-contact">${t('انتقل لصفحة الفروع والتواصل', 'Go to Branches & Contact')}</a>
              <button type="button" class="btn btn-outline-light btn-lg" data-copy="+967777212611">${t('نسخ عدن 1', 'Copy Aden 1')}</button>
              <button type="button" class="btn btn-outline-light btn-lg" data-copy="+967771422622">${t('نسخ عدن 2', 'Copy Aden 2')}</button>
            </div>
          ` : ''}
        </div>
      `;
    } else if (s.type === 'split') {
      html = `
        <div class="slide-inner">
          <div>
            <span class="eyebrow" style="color:var(--gold-bright)">${t(s.kickerAr, s.kickerEn)}</span>
            <h2>${t(s.titleAr, s.titleEn)}</h2>
            <p class="lead" style="margin-top:14px">${t(s.bodyAr, s.bodyEn)}</p>
            <ul class="slide-list">${t(s.bulletsAr, s.bulletsEn).map(b => `<li>${b}</li>`).join('')}</ul>
          </div>
          <div class="slide-visual">
            ${s.img === 'assets/map-backdrop.png'
              ? renderRegionMapSVG()
              : `<img src="${s.img}" alt="${t(s.titleAr, s.titleEn)}" onerror="window.__dsImgFallback(this, 1)">`}
          </div>
        </div>
      `;
    } else if (s.type === 'bp') {
      html = `
        <div class="slide-inner">
          <div>
            <span class="eyebrow" style="color:var(--gold-bright)">${t(s.kickerAr, s.kickerEn)}</span>
            <h2>${t(s.titleAr, s.titleEn)}</h2>
            <p class="lead" style="margin-top:14px">${t(s.bodyAr, s.bodyEn)}</p>
            <div style="margin-top:22px;display:flex;gap:10px;flex-wrap:wrap">
              <button type="button" class="btn btn-gold" data-open-bp="${s.bpIndex}">${t('فحص المخطط بدقة كاملة', 'Inspect Fullscreen')}</button>
              <button type="button" class="btn btn-outline-light" data-dl-bp-png="${s.bpIndex}">PNG 4K</button>
            </div>
          </div>
          <div class="slide-visual">
            ${BP.render(s.bpIndex, state.lang, { light: false })}
          </div>
        </div>
      `;
    }
    $('#deck-stage').innerHTML = html;

    $('#deck-dots').innerHTML = slides.map((_, idx) => `
      <button type="button" class="deck-dot ${idx === state.slideIdx ? 'active' : ''}" data-slide-jump="${idx}" aria-label="${idx + 1}"></button>
    `).join('');

    $('#deck-thumbs').innerHTML = slides.map((sl, idx) => `
      <button type="button" class="thumb-btn ${idx === state.slideIdx ? 'active' : ''}" data-slide-jump="${idx}">
        <small style="color:var(--gold-soft);display:block">${idx + 1}</small>
        <strong>${t(sl.titleAr, sl.titleEn)}</strong>
      </button>
    `).join('');
  }

  function openDeck(start = 0) {
    state.slideIdx = start;
    renderDeck();
    $('#deck-dialog').showModal();
  }

  // ---------- BLUEPRINT INSPECTOR DIALOG ----------
  function renderBpModal() {
    const idx = state.modalBpIdx;
    const sh = BP.sheets[idx];
    $('#bp-dlg-code').textContent = sh.code;
    $('#bp-dlg-title').textContent = t(sh.ar, sh.en);
    $('#bp-dlg-layers').innerHTML = renderLayerPills();
    $('#btn-bp-theme').textContent = state.bpOpts.light ? t('داكن', 'Dark') : t('فاتح للطباعة', 'Light CAD');
    $('#bp-hint').textContent = t('مرّر للتنقل أو اضغط للتصغير والتكبير', 'Use slider to zoom and scroll to inspect details');
    const zoom = $('#bp-zoom-range').value || 100;
    $('#bp-zoom-text').textContent = `${zoom}%`;
    $('#bp-dialog-canvas').innerHTML = BP.render(idx, state.lang, state.bpOpts);
    const svg = $('#bp-dialog-canvas svg');
    if (svg) svg.style.width = `${zoom}%`;
  }

  function openBpModal(idx) {
    state.modalBpIdx = idx;
    $('#bp-zoom-range').value = 100;
    renderBpModal();
    $('#bp-dialog').showModal();
  }

  // ---------- PRINT BROCHURE BUILDER ----------
  function buildPrintBrochure() {
    const el = $('#print-brochure');
    el.innerHTML = `
      <div class="brochure-page brochure-cover">
        <div>
          <img src="logo.svg" alt="Durrat Suhail" style="height:82px;background:#fff;padding:10px;border-radius:12px">
        </div>
        <div>
          <h1 style="font-size:48px;color:#ead6af">${t(D.brand.ar, D.brand.en)}</h1>
          <p style="font-size:20px;margin-top:16px;opacity:0.88">${t('الكتالوج التعريفي للخدمات الهندسية والمقاولات', 'Engineering & Contracting Services Catalog')}</p>
        </div>
        <div style="border-top:1px solid rgba(255,255,255,0.2);padding-top:18px;font-size:15px">
          ${D.branches.map(br => `<div><strong>${t(br.countryAr, br.countryEn)}:</strong> ${br.phones.map(p => p.display).join('  |  ')}</div>`).join('')}
          <div>${D.brand.email}</div>
        </div>
      </div>
      ${D.services.map(s => `
        <div class="brochure-page">
          <div style="color:#a98143;font-weight:700;font-size:13px">${s.code} — ${t(D.pillars[s.pillar].ar, D.pillars[s.pillar].en)}</div>
          <h2 style="margin:6px 0 12px">${t(s.ar, s.en)}</h2>
          <p style="margin-bottom:14px">${t(s.summaryAr, s.summaryEn)}</p>
          <h4>${t('ما يشمله النطاق:', 'Included Scope:')}</h4>
          <ul>${t(s.inclusionsAr, s.inclusionsEn).map(x => `<li>${x}</li>`).join('')}</ul>
          <div style="margin-top:16px;max-width:560px">${BP.render(s.bpIndex, state.lang, { light: true })}</div>
        </div>
      `).join('')}
    `;
  }

  // ---------- HERO CAROUSEL ----------
  function setHero(idx) {
    state.heroIdx = (idx + D.pillars.length) % D.pillars.length;
    const hero = $('.hero');
    if (!hero) return;
    $$('.hero-slide-bg', hero).forEach((el, i) => el.classList.toggle('active', i === state.heroIdx));
    $$('.hero-pillar-btn', hero).forEach((btn, i) => {
      const active = i === state.heroIdx;
      btn.setAttribute('aria-selected', String(active));
      const dot = btn.querySelector('.hero-pillar-top span:last-child');
      if (dot) dot.textContent = active ? '●' : '○';
    });
    const p = D.pillars[state.heroIdx];
    const copy = $('#hero-copy');
    if (copy) {
      copy.querySelector('h1').innerHTML = t(p.heroTitleAr, p.heroTitleEn);
      copy.querySelector('.hero-lead').textContent = t(p.heroLeadAr, p.heroLeadEn);
      copy.querySelector('.hero-status-bar span:nth-child(2)').textContent = p.coord;
    }
  }

  function startHeroTimer() {
    clearInterval(state.heroTimer);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    state.heroTimer = setInterval(() => {
      if (location.hash === '' || location.hash === '#home') {
        const hero = $('.hero');
        if (hero && !hero.matches(':hover')) setHero(state.heroIdx + 1);
      }
    }, 6500);
  }

  // ---------- SCROLL REVEAL OBSERVER ----------
  function observeReveals() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach(i => i.classList.add('in-view'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('in-view');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(i => io.observe(i));
  }

  // ---------- MAIN ROUTER ----------
  function renderRoute() {
    const raw = location.hash.replace(/^#/, '');
    let route = 'home';
    let html = '';

    if (raw.startsWith('service/')) {
      route = 'services';
      html = views.serviceDetail(parseInt(raw.split('/')[1], 10) || 0);
    } else if (views[raw]) {
      route = raw;
      html = views[raw]();
    } else {
      route = 'home';
      html = views.home();
    }

    renderChrome(route);
    $('#app').innerHTML = html;
    observeReveals();

    if (route === 'home') startHeroTimer();
    else clearInterval(state.heroTimer);
  }

  // ---------- EVENTS ----------
  let lastSubmitMode = 'whatsapp';

  document.addEventListener('click', (e) => {
    const target = e.target;

    // Close drawer
    if (target.closest('[data-close-drawer]')) {
      $('#mobile-drawer').hidden = true;
      $('#btn-mobile-menu').setAttribute('aria-expanded', 'false');
      return;
    }

    // Track submit button mode
    const submitBtn = target.closest('button[data-send-mode]');
    if (submitBtn) lastSubmitMode = submitBtn.dataset.sendMode;

    // Mobile drawer nav click
    if (target.closest('#mobile-nav a')) {
      $('#mobile-drawer').hidden = true;
      $('#btn-mobile-menu').setAttribute('aria-expanded', 'false');
    }

    // Copy buttons
    const cp = target.closest('[data-copy]');
    if (cp) { copyText(cp.dataset.copy); return; }

    // Language switch
    if (target.closest('#btn-lang')) {
      state.lang = 1 - state.lang;
      renderRoute();
      if ($('#deck-dialog').open) renderDeck();
      if ($('#bp-dialog').open) renderBpModal();
      return;
    }

    // Mobile menu toggle
    if (target.closest('#btn-mobile-menu')) {
      const dr = $('#mobile-drawer');
      const willOpen = dr.hidden;
      dr.hidden = !willOpen;
      $('#btn-mobile-menu').setAttribute('aria-expanded', String(willOpen));
      return;
    }

    // Quick dock toggle
    if (target.closest('#btn-quick-dock')) {
      const p = $('#quick-dock-panel');
      const willOpen = p.hidden;
      p.hidden = !willOpen;
      $('#btn-quick-dock').setAttribute('aria-expanded', String(willOpen));
      return;
    }

    // Close quick dock if clicking outside
    if (!target.closest('#quick-dock')) {
      $('#quick-dock-panel').hidden = true;
      $('#btn-quick-dock').setAttribute('aria-expanded', 'false');
    }

    // Open presentation deck
    if (target.closest('[data-open-deck]')) {
      openDeck(0);
      return;
    }
    if (target.closest('#deck-go-contact')) {
      $('#deck-dialog').close();
      return;
    }
    if (target.closest('#btn-deck-close')) { $('#deck-dialog').close(); return; }
    if (target.closest('#btn-deck-prev')) { state.slideIdx = (state.slideIdx - 1 + D.slides.length) % D.slides.length; renderDeck(); return; }
    if (target.closest('#btn-deck-next')) { state.slideIdx = (state.slideIdx + 1) % D.slides.length; renderDeck(); return; }
    if (target.closest('#btn-deck-thumbs')) {
      const tDrawer = $('#deck-thumbs');
      tDrawer.hidden = !tDrawer.hidden;
      return;
    }
    const sj = target.closest('[data-slide-jump]');
    if (sj) { state.slideIdx = +sj.dataset.slideJump; renderDeck(); return; }

    // Hero pillar switcher
    const hp = target.closest('[data-hero-idx]');
    if (hp) { setHero(+hp.dataset.heroIdx); startHeroTimer(); return; }

    // Service filter
    const sf = target.closest('[data-srv-filter]');
    if (sf) {
      state.serviceFilter = sf.dataset.srvFilter;
      const y = window.scrollY;
      renderRoute();
      window.scrollTo(0, y);
      return;
    }

    // Catalog view toggle
    const cv = target.closest('[data-cat-view]');
    if (cv) {
      state.catalogView = cv.dataset.catView;
      const y = window.scrollY;
      renderRoute();
      window.scrollTo(0, y);
      return;
    }

    // Drawings tab toggle
    const dt = target.closest('[data-draw-tab]');
    if (dt) {
      state.drawingTab = dt.dataset.drawTab;
      renderRoute();
      return;
    }

    // Toggle CAD light/dark theme
    if (target.closest('#btn-toggle-cad-theme') || target.closest('#btn-bp-theme')) {
      state.bpOpts.light = !state.bpOpts.light;
      if ($('#bp-dialog').open) renderBpModal();
      const y = window.scrollY;
      renderRoute();
      window.scrollTo(0, y);
      return;
    }

    // Blueprint layer toggle
    const lp = target.closest('[data-bp-layer]');
    if (lp) {
      const k = lp.dataset.bpLayer;
      state.bpOpts[k] = !state.bpOpts[k];
      if ($('#bp-dialog').open) renderBpModal();
      const hc = $('#home-bp-canvas');
      if (hc) {
        hc.innerHTML = BP.render(state.homeBpIdx, state.lang, state.bpOpts);
        const hl = $('#home-bp-layers');
        if (hl) hl.innerHTML = renderLayerPills();
      } else if (location.hash === '#drawings') {
        const y = window.scrollY;
        renderRoute();
        window.scrollTo(0, y);
      }
      return;
    }

    // Home blueprint switcher
    const hb = target.closest('[data-home-bp]');
    if (hb) {
      state.homeBpIdx = +hb.dataset.homeBp;
      const y = window.scrollY;
      renderRoute();
      window.scrollTo(0, y);
      return;
    }

    // Open fullscreen BP inspector
    const obp = target.closest('[data-open-bp]');
    if (obp) { openBpModal(+obp.dataset.openBp); return; }
    if (target.closest('#btn-bp-close')) { $('#bp-dialog').close(); return; }
    if (target.closest('#btn-bp-png')) { BP.exportPNG(state.modalBpIdx, state.lang, state.bpOpts); toast(t('جارٍ تنزيل المخطط PNG 4K…', 'Exporting 4K PNG…')); return; }
    if (target.closest('#btn-bp-svg')) { BP.exportSVG(state.modalBpIdx, state.lang, state.bpOpts); toast(t('تم تنزيل المخطط SVG', 'SVG downloaded')); return; }

    // Direct BP download button
    const dlPng = target.closest('[data-dl-bp-png]');
    if (dlPng) { BP.exportPNG(+dlPng.dataset.dlBpPng, state.lang, state.bpOpts); toast(t('جارٍ تنزيل المخطط PNG 4K…', 'Exporting 4K PNG…')); return; }

    // Lightbox gallery
    const lb = target.closest('[data-lightbox]');
    if (lb) {
      const ph = D.galleryPhotos[+lb.dataset.lightbox];
      $('#lightbox-caption').textContent = `${t(ph.ar, ph.en)} — ${t('صورة توضيحية', 'Illustrative visual')}`;
      $('#lightbox-body').innerHTML = `<img src="${ph.src}" alt="${t(ph.ar, ph.en)}">`;
      $('#lightbox-dialog').showModal();
      return;
    }
    if (target.closest('#btn-lightbox-close')) { $('#lightbox-dialog').close(); return; }

    // Prefill service for contact quote
    const pf = target.closest('[data-prefill-service]');
    if (pf) { state.prefillService = +pf.dataset.prefillService; }

    // Scope configurator choices
    const cb = target.closest('[data-cfg-branch]');
    if (cb) {
      state.config.branch = cb.dataset.cfgBranch;
      state.prefillBranch = state.config.branch;
      $$('[data-cfg-branch]').forEach(x => x.classList.toggle('selected', x === cb));
      $('#config-output').innerHTML = renderConfiguratorOutput();
      return;
    }
    const cs = target.closest('[data-cfg-svc]');
    if (cs) {
      const id = +cs.dataset.cfgSvc;
      if (state.config.services.includes(id)) {
        if (state.config.services.length > 1) state.config.services = state.config.services.filter(x => x !== id);
      } else {
        state.config.services.push(id);
      }
      cs.classList.toggle('selected', state.config.services.includes(id));
      $('#config-output').innerHTML = renderConfiguratorOutput();
      return;
    }
    const cst = target.closest('[data-cfg-stage]');
    if (cst) {
      state.config.stage = cst.dataset.cfgStage;
      $$('[data-cfg-stage]').forEach(x => x.classList.toggle('selected', x === cst));
      $('#config-output').innerHTML = renderConfiguratorOutput();
      return;
    }

    // Print Brochure
    if (target.closest('#btn-print-brochure')) {
      buildPrintBrochure();
      $('#app').classList.add('printing-brochure');
      window.print();
      setTimeout(() => $('#app').classList.remove('printing-brochure'), 600);
      return;
    }
  });

  // Form submit handler (Database API, WhatsApp, or Email)
  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('#quote-form');
    if (!form) return;
    e.preventDefault();
    const fd = new FormData(form);
    const br = D.branches.find(b => b.id === fd.get('branch')) || D.branches[0];
    const svc = D.services[+fd.get('service')] || D.services[0];
    const body = [
      t('طلب عرض سعر — مؤسسة درة سهيل للمقاولات', 'Quote Request — Durrat Suhail Contracting'),
      `${t('الفرع:', 'Branch:')} ${t(br.countryAr, br.countryEn)}`,
      `${t('الاسم:', 'Name:')} ${fd.get('name')}`,
      `${t('الهاتف:', 'Phone:')} ${fd.get('phone')}`,
      `${t('المدينة:', 'City:')} ${fd.get('city') || '-'}`,
      `${t('الخدمة:', 'Service:')} ${t(svc.ar, svc.en)}`,
      `${t('التفاصيل:', 'Details:')}\n${fd.get('desc')}`
    ].join('\n');

    if (lastSubmitMode === 'system' && window.__DS_LIVE_SERVER) {
      const box = $('#qf-result', form);
      try {
        const res = await fetch('/api/quotes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            branch: br.id,
            name: fd.get('name'),
            phone: fd.get('phone'),
            city: fd.get('city'),
            serviceId: svc.id,
            description: fd.get('desc'),
            source: 'website_form'
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'تعذّر الحفظ');
        form.reset();
        if (box) {
          box.hidden = false;
          box.innerHTML = `<strong>${t('تم استلام طلبك بنجاح!', 'Request received!')}</strong> ${t('الرقم المرجعي:', 'Reference:')} <bdi><strong>${data.refCode}</strong></bdi> — <a target="_blank" rel="noopener" style="text-decoration:underline;font-weight:700" href="https://wa.me/${br.phones[0].wa}?text=${encodeURIComponent(body + '\nRef: ' + data.refCode)}">${t('متابعة عبر واتساب الآن', 'Follow up on WhatsApp')}</a>`;
        }
        toast(t(`تم حفظ الطلب برقم ${data.refCode}`, `Saved as ${data.refCode}`));
      } catch (err) {
        toast(err.message);
      }
    } else if (lastSubmitMode === 'email') {
      location.href = `mailto:${D.brand.email}?subject=${encodeURIComponent(t('طلب عرض سعر: ', 'Quote Request: ') + t(svc.ar, svc.en))}&body=${encodeURIComponent(body)}`;
    } else {
      if (window.__DS_LIVE_SERVER) {
        fetch('/api/quotes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            branch: br.id, name: fd.get('name'), phone: fd.get('phone'),
            city: fd.get('city'), serviceId: svc.id, description: fd.get('desc'), source: 'website_whatsapp'
          })
        }).catch(() => {});
      }
      window.open(`https://wa.me/${br.phones[0].wa}?text=${encodeURIComponent(body)}`, '_blank', 'noopener');
      toast(t(`تم تجهيز رسالة واتساب لـ ${t(br.countryAr, br.countryEn)}`, `WhatsApp draft ready for ${br.countryEn}`));
    }
  });

  // Blueprint zoom range slider
  $('#bp-zoom-range').addEventListener('input', (e) => {
    const val = e.target.value;
    $('#bp-zoom-text').textContent = `${val}%`;
    const svg = $('#bp-dialog-canvas svg');
    if (svg) svg.style.width = `${val}%`;
  });

  // Keyboard navigation for presentation deck & dialogs
  document.addEventListener('keydown', (e) => {
    if ($('#deck-dialog').open) {
      if (e.key === 'ArrowLeft') {
        state.slideIdx = state.lang ? (state.slideIdx - 1 + D.slides.length) % D.slides.length : (state.slideIdx + 1) % D.slides.length;
        renderDeck();
      } else if (e.key === 'ArrowRight') {
        state.slideIdx = state.lang ? (state.slideIdx + 1) % D.slides.length : (state.slideIdx - 1 + D.slides.length) % D.slides.length;
        renderDeck();
      }
    }
  });

  // Scroll progress bar & header polish
  window.addEventListener('scroll', () => {
    const st = window.scrollY;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    $('#scroll-progress').style.width = h > 0 ? `${(st / h) * 100}%` : '0%';
    $('#site-header').classList.toggle('scrolled', st > 24);
  }, { passive: true });

  window.addEventListener('hashchange', () => {
    renderRoute();
    window.scrollTo(0, 0);
  });

  // Init + live bootstrap sync when running via Node server
  renderRoute();

  if (window.__DS_LIVE_SERVER && window.fetch) {
    fetch('/api/public/bootstrap')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (Array.isArray(data.branches) && data.branches.length) D.branches = data.branches;
        if (Array.isArray(data.services) && data.services.length) D.services = data.services;
        if (Array.isArray(data.gallery) && data.gallery.length) D.galleryPhotos = data.gallery;
        if (data.settings) {
          if (data.settings.email) D.brand.email = data.settings.email;
          if (data.settings.siteNameAr) D.brand.ar = data.settings.siteNameAr;
          if (data.settings.siteNameEn) D.brand.en = data.settings.siteNameEn;
        }
        renderRoute();
      })
      .catch(() => {});
  }
})();
