/* ==========================================================================
   DURRAT SUHAIL — INTERACTIVE PARAMETRIC ENGINEERING BLUEPRINTS (8 SHEETS)
   Supports interactive layer toggles (Grid, Steel/Detail, Dimensions, Labels),
   dark/light CAD themes, SVG export, and 4K PNG rasterization.
   ========================================================================== */

(function () {
  const palette = (light) => light
    ? { bg: '#f7f5f0', grid: '#e3ded4', frame: '#7f5e2c', ink: '#14171c', mid: '#5f6b7a', gold: '#946b2c', fill: '#e6e2d8', fill2: '#d5d0c4', slab: '#c7c2b6', dim: '#2563eb' }
    : { bg: '#0c1622', grid: '#162637', frame: '#a98143', ink: '#eef2f6', mid: '#7d93a6', gold: '#d0a862', fill: '#1a2b3b', fill2: '#273a4d', slab: '#33485c', dim: '#7cc4fa' };

  const ln = (a, b, c, d, s, w = 2, extra = '') =>
    `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${s}" stroke-width="${w}" ${extra}/>`;
  const rc = (x, y, w, h, s, f = 'none', sw = 2) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${s}" fill="${f}" stroke-width="${sw}"/>`;
  const ci = (x, y, r, s, f = 'none', sw = 2) =>
    `<circle cx="${x}" cy="${y}" r="${r}" stroke="${s}" fill="${f}" stroke-width="${sw}"/>`;
  const pg = (pts, f, s) =>
    `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${f}" stroke="${s}" stroke-width="1.5"/>`;
  const tx = (x, y, v, sz, c, lang, anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-size="${sz}" fill="${c}" text-anchor="${anchor}" font-family="IBM Plex Sans Arabic, Space Grotesk, sans-serif" direction="${lang ? 'ltr' : 'rtl'}">${v}</text>`;

  const dimLine = (x1, y1, x2, y2, label, c, lang, offset = 0) => {
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2 + offset;
    const tick = 9;
    if (Math.abs(y1 - y2) < 2) {
      return ln(x1, y1, x2, y2, c, 1.8) +
        ln(x1, y1 - tick, x1, y1 + tick, c, 1.8) +
        ln(x2, y2 - tick, x2, y2 + tick, c, 1.8) +
        tx(midX, midY - 10, label, 20, c, lang);
    }
    return ln(x1, y1, x2, y2, c, 1.8) +
      ln(x1 - tick, y1, x1 + tick, y1, c, 1.8) +
      ln(x2 - tick, y2, x2 + tick, y2, c, 1.8) +
      tx(midX + offset, midY + 6, label, 20, c, lang, offset >= 0 ? 'start' : 'end');
  };

  const callout = (x, y, X, Y, a, e, c, lang) =>
    ln(x, y, X, Y, c.gold, 2) +
    ci(x, y, 6, c.gold, c.gold) +
    tx(X, Y - 12, lang ? e : a, 21, c.gold, lang);

  const iso = (x, y, z) => [800 + (x - y) * 0.866, 650 + (x + y) * 0.5 - z];
  const cube = (x, y, z, w, d, h, faces, stroke) => {
    const p = (a, b, e) => iso(x + a * w, y + b * d, z + e * h);
    return pg([p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)], faces[0], stroke) +
      pg([p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)], faces[1], stroke) +
      pg([p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)], faces[2], stroke);
  };

  const sheets = [
    {
      code: 'DS-ENG-01',
      ar: 'برج اتصالات شبكي',
      en: 'Lattice Telecom Tower',
      catAr: 'الاتصالات',
      catEn: 'Telecom',
      draw: (c, ly, lang) => {
        let base = '', detail = '', dims = '', labels = '';
        const w = h => 195 - h * 0.155;
        const y = h => 930 - h;
        for (let h = 0; h < 790; h += 79) {
          const a = w(h), b = w(h + 79);
          base += ln(800 - a, y(h), 800 - b, y(h + 79), c.ink, 5.5) +
            ln(800 + a, y(h), 800 + b, y(h + 79), c.ink, 5.5) +
            ln(800 - b, y(h + 79), 800 + b, y(h + 79), c.mid, 2);
          detail += ln(800 - a, y(h), 800 + b, y(h + 79), c.mid, 1.8) +
            ln(800 + a, y(h), 800 - b, y(h + 79), c.mid, 1.8);
        }
        for (let h = 0; h < 790; h += 16) detail += ln(786, y(h), 814, y(h), c.gold, 1.4);
        base += rc(560, 930, 480, 44, c.ink, c.fill2, 2.5) + ln(180, 974, 1420, 974, c.ink, 3) + ln(800, 140, 800, 72, c.ink, 4);
        [-92, -8, 76].forEach(dx => detail += rc(800 + dx, 148, 16, 102, c.gold, c.slab, 2));
        detail += ln(786, 930, 786, 140, c.gold, 2) + ln(814, 930, 814, 140, c.gold, 2);
        detail += ci(912, 330, 40, c.ink, c.fill2, 2.5) + ci(696, 420, 32, c.ink, c.fill2, 2.5);
        dims += dimLine(440, 140, 440, 930, lang ? 'H = Ref. Tower Height' : 'ارتفاع البرج المرجعي', c.dim, lang, -14);
        dims += dimLine(560, 1005, 1040, 1005, lang ? 'Base Spread (Ref.)' : 'عرض القاعدة المرجعي', c.dim, lang, 32);
        labels += callout(892, 190, 1180, 165, 'هوائيات قطاعية', 'Sector antennas', c, lang) +
          callout(948, 330, 1210, 340, 'أطباق ميكروويف', 'Microwave dishes', c, lang) +
          callout(786, 620, 380, 595, 'سلم وحامل كابلات', 'Ladder & cable tray', c, lang) +
          callout(640, 952, 310, 880, 'قاعدة خرسانية', 'Concrete foundation', c, lang);
        return base + (ly.detail ? detail : '') + (ly.dims ? dims : '') + (ly.labels ? labels : '');
      }
    },
    {
      code: 'DS-ENG-02',
      ar: 'الهيكل الإنشائي لمبنى',
      en: 'Building Structural Frame',
      catAr: 'المقاولات العامة',
      catEn: 'General Contracting',
      draw: (c, ly, lang) => {
        let base = cube(-340, -230, -30, 680, 460, 30, [c.slab, c.fill2, c.fill], c.bg);
        let detail = '', dims = '', labels = '';
        for (let f = 0; f < 4; f++) {
          const z = f * 116;
          for (let x = 0; x < 4; x++) {
            for (let y = 0; y < 3; y++) {
              base += cube(-305 + x * 195, -200 + y * 190, z, 22, 22, 102, [c.ink, c.slab, c.mid], c.bg);
            }
          }
          base += cube(-315, -210, z + 102, 635, 420, 14, [c.fill2, c.slab, c.mid], c.bg);
        }
        for (let x = 0; x < 4; x++) {
          for (let y = 0; y < 3; y++) {
            const [a, b] = iso(-294 + x * 195, -189 + y * 190, 464);
            detail += ln(a, b, a, b - 38, c.gold, 3);
          }
        }
        dims += dimLine(1340, 260, 1340, 740, lang ? '4 Typical Floors' : '4 أدوار نموذجية', c.dim, lang, 16);
        labels += callout(...iso(320, 0, 226), 1340, 220, 'بلاطة خرسانية', 'Concrete slab', c, lang) +
          callout(...iso(-294, 210, 150), 260, 420, 'أعمدة خرسانية', 'RC Columns', c, lang) +
          callout(...iso(200, 230, -15), 1280, 940, 'لبشة الأساس', 'Raft foundation', c, lang);
        return base + (ly.detail ? detail : '') + (ly.dims ? dims : '') + (ly.labels ? labels : '');
      }
    },
    {
      code: 'DS-ENG-03',
      ar: 'مقطع قاعدة وتسليح',
      en: 'Foundation & Rebar Section',
      catAr: 'الأعمال المدنية',
      catEn: 'Civil & Concrete',
      draw: (c, ly, lang) => {
        let base = '', detail = '', dims = '', labels = '';
        for (let i = 0; i < 420; i++) {
          const x = 150 + (i * 179) % 1300;
          const y = 325 + (i * 97) % 610;
          base += ci(x, y, 1.4, c.grid, c.grid, 1);
        }
        base += ln(120, 310, 1480, 310, c.ink, 4) +
          rc(340, 750, 920, 165, c.ink, c.fill2, 3.5) +
          rc(650, 225, 300, 525, c.ink, c.fill2, 3.5) +
          rc(310, 915, 980, 42, c.mid, c.fill, 2);
        // Rebar & anchor bolts
        for (let x = 375; x <= 1225; x += 58) detail += ci(x, 888, 7.5, c.gold, c.gold) + ci(x, 785, 7.5, c.gold, c.gold);
        detail += ln(365, 888, 1235, 888, c.gold, 4) + ln(365, 785, 1235, 785, c.gold, 4);
        for (let x = 682; x <= 918; x += 78) detail += ln(x, 248, x, 888, c.gold, 5.5);
        for (let y = 268; y < 745; y += 58) detail += rc(672, y, 256, 8, c.gold, c.gold, 1);
        [700, 900].forEach(x => detail += ln(x, 145, x, 440, c.ink, 11) + rc(x - 28, 200, 56, 24, c.ink, c.mid, 2));
        dims += dimLine(340, 995, 1260, 995, lang ? 'Footing Width (Per Design)' : 'عرض القاعدة حسب التصميم', c.dim, lang, 28);
        dims += dimLine(1340, 310, 1340, 915, lang ? 'Embedment Depth' : 'عمق التأسيس', c.dim, lang, 16);
        labels += callout(700, 155, 330, 175, 'براغي تثبيت (Anchor Bolts)', 'Anchor bolts', c, lang) +
          callout(930, 450, 1270, 425, 'كانات العمود', 'Column ties', c, lang) +
          callout(1100, 888, 1350, 680, 'شبكة حديد التسليح', 'Rebar mesh', c, lang) +
          callout(420, 938, 260, 995, 'خرسانة نظافة', 'Blinding layer', c, lang);
        return base + (ly.detail ? detail : '') + (ly.dims ? dims : '') + (ly.labels ? labels : '');
      }
    },
    {
      code: 'DS-ENG-04',
      ar: 'مخطط موقع اتصالات',
      en: 'Telecom Site Layout',
      catAr: 'المساحة والمخططات',
      catEn: 'Surveys & Layouts',
      draw: (c, ly, lang) => {
        let base = rc(250, 170, 1100, 720, c.ink, 'none', 5);
        let detail = '', dims = '', labels = '';
        for (let x = 250; x <= 1350; x += 65) detail += ci(x, 170, 6, c.mid) + ci(x, 890, 6, c.mid);
        base += rc(410, 290, 310, 310, c.ink, c.fill2, 2.5) +
          ln(410, 290, 720, 600, c.mid, 1.8) + ln(720, 290, 410, 600, c.mid, 1.8);
        [[410, 290], [720, 290], [410, 600], [720, 600]].forEach(p => detail += rc(p[0] - 28, p[1] - 28, 56, 56, c.gold, c.bg, 2.5));
        base += rc(930, 290, 270, 210, c.ink, c.fill2, 2.5) +
          rc(930, 600, 210, 130, c.ink, c.fill2, 2.5) +
          rc(515, 874, 210, 32, c.gold, c.gold, 1.5);
        detail += rc(720, 412, 210, 38, c.gold, 'none', 2.5);
        for (let x = 735; x < 930; x += 20) detail += ln(x, 412, x, 450, c.gold, 1.6);
        dims += dimLine(250, 120, 1350, 120, lang ? 'Site Boundary Length (Surveyed)' : 'طول حد الموقع المساحي', c.dim, lang, -6);
        dims += dimLine(1400, 170, 1400, 890, lang ? 'Site Width' : 'عرض الموقع', c.dim, lang, 16);
        labels += tx(565, 650, lang ? 'Tower Base' : 'قاعدة البرج', 24, c.ink, lang) +
          tx(1065, 405, lang ? 'Equipment Shelter' : 'غرفة المعدات', 23, c.ink, lang) +
          tx(1035, 675, lang ? 'Generator Pad' : 'قاعدة المولد', 23, c.ink, lang) +
          tx(825, 395, lang ? 'Cable Tray' : 'حامل الكابلات', 20, c.gold, lang) +
          tx(620, 945, lang ? 'Access Gate' : 'بوابة الدخول', 22, c.gold, lang);
        return base + (ly.detail ? detail : '') + (ly.dims ? dims : '') + (ly.labels ? labels : '');
      }
    },
    {
      code: 'DS-ENG-05',
      ar: 'شبكة التأريض والحماية',
      en: 'Earthing & Bonding Network',
      catAr: 'الكهرباء والتأريض',
      catEn: 'Power & Earthing',
      draw: (c, ly, lang) => {
        let base = '', detail = '', dims = '', labels = '';
        detail += rc(300, 210, 1000, 610, c.gold, 'none', 5);
        for (let x = 300; x <= 1300; x += 200) {
          [210, 820].forEach(y => detail += ci(x, y, 18, c.ink, c.bg, 2.5) + ci(x, y, 6, c.gold, c.gold));
        }
        [[375, 325, 'البرج', 'Tower'], [960, 325, 'غرفة المعدات', 'Shelter'], [960, 595, 'المولد', 'Generator'], [375, 595, 'لوحة التوزيع', 'Main DB']].forEach(([x, y, a, e]) => {
          base += rc(x, y, 265, 130, c.ink, c.fill2, 2.5);
          detail += ln(x + 132, y < 500 ? y : y + 130, x + 132, y < 500 ? 210 : 820, c.gold, 4);
          if (ly.labels) labels += tx(x + 132, y + 73, lang ? e : a, 25, c.ink, lang);
        });
        detail += rc(725, 495, 150, 42, c.ink, c.gold, 2) +
          ln(640, 390, 725, 516, c.gold, 4) + ln(960, 390, 875, 516, c.gold, 4);
        dims += dimLine(300, 890, 1300, 890, lang ? 'Ring Electrode Perimeter (Ref.)' : 'محيط حلقة التأريض المرجعية', c.dim, lang, 32);
        labels += tx(800, 580, lang ? 'Main Earth Bar (MEB)' : 'قضيب التأريض الرئيسي', 22, c.ink, lang) +
          callout(1300, 820, 1390, 935, 'قطب تأريض (Earth Rod)', 'Earth rod', c, lang);
        return base + (ly.detail ? detail : '') + (ly.dims ? dims : '') + (ly.labels ? labels : '');
      }
    },
    {
      code: 'DS-ENG-06',
      ar: 'غرفة المعدات والتبريد',
      en: 'Equipment Shelter Isometric',
      catAr: 'إدارة وتجهيز المواقع',
      catEn: 'Site Readiness',
      draw: (c, ly, lang) => {
        let base = cube(-300, -200, -40, 620, 420, 40, [c.slab, c.fill2, c.fill], c.bg) +
          cube(-230, -150, 0, 460, 300, 260, [c.ink, c.fill2, c.mid], c.bg);
        let detail = cube(230, -45, 0, 8, 92, 190, [c.gold, c.gold, c.frame], c.bg) +
          cube(-150, -90, 260, 120, 100, 46, [c.ink, c.slab, c.fill2], c.bg) +
          cube(40, -60, 260, 120, 100, 46, [c.ink, c.slab, c.fill2], c.bg);
        for (let i = 0; i < 8; i++) detail += cube(-190 + i * 30, 151, 120, 18, 5, 70, [c.mid, c.fill, c.bg], c.bg);
        for (let x = 240; x < 520; x += 28) detail += cube(x, -20, 210, 10, 60, 6, [c.gold, c.frame, c.gold], c.bg);
        const dims = dimLine(290, 860, 1220, 860, lang ? 'Concrete Plinth (Ref.)' : 'قاعدة خرسانية مرفوعة', c.dim, lang, 32);
        const labels = callout(...iso(-90, -40, 306), 420, 185, 'وحدات التبريد', 'Cooling units', c, lang) +
          callout(...iso(238, 5, 100), 1290, 880, 'باب الخدمة المحكم', 'Service door', c, lang) +
          callout(...iso(420, 10, 216), 1320, 345, 'حامل الكابلات', 'Cable tray bridge', c, lang);
        return base + (ly.detail ? detail : '') + (ly.dims ? dims : '') + (ly.labels ? labels : '');
      }
    },
    {
      code: 'DS-ENG-07',
      ar: 'مقطع مسار الكابلات الأرضي',
      en: 'Underground Cable Trench Section',
      catAr: 'الكهرباء والكابلات',
      catEn: 'Power & Cabling',
      draw: (c, ly, lang) => {
        let base = rc(240, 260, 1120, 560, c.ink, c.fill, 2.5) +
          ln(160, 260, 1440, 260, c.ink, 4) +
          rc(420, 260, 760, 460, c.ink, c.bg, 3);
        let detail = rc(420, 560, 760, 160, c.mid, c.fill2, 1.5) +
          rc(420, 430, 760, 130, c.gold, 'rgba(208,168,98,0.12)', 1.5);
        [520, 620, 720].forEach(x => detail += ci(x, 640, 28, c.gold, c.slab, 3) + ci(x, 640, 12, c.gold, c.gold));
        [920, 1040].forEach(x => detail += ci(x, 645, 22, c.dim, c.fill, 2.5));
        detail += ln(440, 465, 1160, 465, c.gold, 5, 'stroke-dasharray="18 10"');
        const dims = dimLine(340, 260, 340, 720, lang ? 'Trench Depth (Ref.)' : 'عمق الحفر المرجعي', c.dim, lang, -14) +
          dimLine(420, 860, 1180, 860, lang ? 'Trench Width' : 'عرض الخندق', c.dim, lang, 30);
        const labels = callout(800, 465, 1290, 410, 'شريط تحذير المسار', 'Warning tape', c, lang) +
          callout(620, 640, 310, 660, 'كابلات الطاقة المدرعة', 'Armored power cables', c, lang) +
          callout(1040, 645, 1310, 660, 'مواسير الاتصالات / الفايبر', 'Telecom / fiber ducts', c, lang) +
          callout(760, 340, 1260, 210, 'ردم وطبقات حماية', 'Backfill & protection', c, lang);
        return base + (ly.detail ? detail : '') + (ly.dims ? dims : '') + (ly.labels ? labels : '');
      }
    },
    {
      code: 'DS-ENG-08',
      ar: 'تسلسل ضبط الجودة والتسليم',
      en: 'QA/QC Inspection Gate Flow',
      catAr: 'الجودة والإشراف',
      catEn: 'QA/QC & Handover',
      draw: (c, ly, lang) => {
        const nodes = [
          [180, '01', 'مسح الموقع', 'Site Survey'],
          [460, '02', 'اعتماد المخطط', 'Drawing Review'],
          [740, '03', 'فحص ما قبل الصب', 'Pre-Pour Check'],
          [1020, '04', 'اختبار التأريض', 'Earthing Test'],
          [1300, '05', 'ملف التسليم', 'Handover File']
        ];
        let base = ln(260, 500, 1340, 500, c.gold, 5);
        let detail = '', dims = '', labels = '';
        nodes.forEach(([x, n, a, e], idx) => {
          base += rc(x - 105, 380, 210, 240, c.ink, c.fill2, 3);
          detail += rc(x - 105, 380, 210, 48, c.gold, c.gold, 1) +
            tx(x, 413, n, 24, c.bg, 1);
          labels += tx(x, 505, lang ? e : a, 24, c.ink, lang) +
            tx(x, 558, lang ? `Gate ${idx + 1}` : `بوابة فحص ${idx + 1}`, 18, c.gold, lang);
          if (idx < 4) detail += ln(x + 105, 500, x + 175, 500, c.gold, 4);
        });
        dims += dimLine(180, 700, 1300, 700, lang ? 'Zero-Shortcut Documented Lifecycle' : 'دورة عمل موثقة دون تجاوز أي فحص', c.dim, lang, 32);
        return base + (ly.detail ? detail : '') + (ly.dims ? dims : '') + (ly.labels ? labels : '');
      }
    }
  ];

  window.DS_BLUEPRINTS = {
    sheets,
    render(index, lang, opts = {}) {
      const i = Math.max(0, Math.min(sheets.length - 1, index | 0));
      const s = sheets[i];
      const light = !!opts.light;
      const ly = {
        grid: opts.grid !== false,
        detail: opts.detail !== false,
        dims: opts.dims !== false,
        labels: opts.labels !== false
      };
      const c = palette(light);
      let gridSvg = '';
      if (ly.grid) {
        for (let x = 0; x <= 1600; x += 40) gridSvg += ln(x, 0, x, 1130, c.grid, 1);
        for (let y = 0; y <= 1130; y += 40) gridSvg += ln(0, y, 1600, y, c.grid, 1);
      }
      const title = lang ? s.en : s.ar;
      const note = lang ? 'Illustrative engineering diagram — not for direct construction' : 'رسم هندسي توضيحي لمنهجية العمل — ليس للتنفيذ المباشر';
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" role="img" aria-label="${title}">` +
        rc(0, 0, 1600, 1130, c.bg, c.bg, 1) +
        gridSvg +
        s.draw(c, ly, lang) +
        rc(24, 24, 1552, 1082, c.frame, 'none', 2.5) +
        rc(24, 1028, 1552, 78, c.frame, light ? '#efece4' : '#09121b', 2) +
        tx(800, 1076, title, 32, c.ink, lang) +
        tx(200, 1075, s.code, 23, c.gold, 1) +
        tx(1390, 1075, note, 19, c.mid, lang, lang ? 'end' : 'start') +
        `</svg>`;
    },
    exportPNG(index, lang, opts = {}) {
      const svg = this.render(index, lang, opts).replace('<svg ', '<svg width="3840" height="2712" ');
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 3840;
        canvas.height = 2712;
        canvas.getContext('2d').drawImage(img, 0, 0, 3840, 2712);
        const a = document.createElement('a');
        a.download = `${sheets[index].code.toLowerCase()}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    },
    exportSVG(index, lang, opts = {}) {
      const svg = this.render(index, lang, opts);
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = `${sheets[index].code.toLowerCase()}.svg`;
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };
})();
