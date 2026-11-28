(function () {
  'use strict';
  var K = window.QK, D = K.D, ar = K.ar, esc = K.esc, btn = K.btn, chips = K.chips, toast = K.toast;
  var PI = Math.PI, ticker = 0;
  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }
  function dsin(d) { return Math.sin(d * PI / 180); } function dcos(d) { return Math.cos(d * PI / 180); } function dtan(d) { return Math.tan(d * PI / 180); }
  function dasin(x) { return Math.asin(x) * 180 / PI; } function dacos(x) { return Math.acos(x) * 180 / PI; }
  function datan2(y, x) { return Math.atan2(y, x) * 180 / PI; } function dacot(x) { return Math.atan(1 / x) * 180 / PI; }

  /* ---------- locations ---------- */
  var EG = 'Africa/Cairo', SA = 'Asia/Riyadh';
  var CITIES = [['القاهرة', 30.0444, 31.2357, EG], ['الجيزة', 30.0131, 31.2089, EG], ['الإسكندرية', 31.2001, 29.9187, EG], ['الزقازيق', 30.5877, 31.502, EG], ['المنصورة', 31.0409, 31.3785, EG], ['طنطا', 30.7865, 31.0004, EG], ['بورسعيد', 31.2653, 32.3019, EG], ['السويس', 29.9668, 32.5498, EG], ['أسيوط', 27.1809, 31.1837, EG], ['الأقصر', 25.6872, 32.6396, EG], ['أسوان', 24.0889, 32.8998, EG], ['مكة المكرمة', 21.3891, 39.8579, SA], ['المدينة المنورة', 24.4672, 39.6111, SA], ['الرياض', 24.7136, 46.6753, SA], ['دبي', 25.2048, 55.2708, 'Asia/Dubai']];
  var KAABA = [21.4225, 39.8262];
  function loc() {
    var l = D.set.loc;
    if (l && l.gps) return l;
    var c = CITIES[(l && l.city) || 0] || CITIES[0];
    return { name: c[0], lat: c[1], lon: c[2], tz: c[3] };
  }
  /* ---------- prayer times (standard solar-position algorithm) ---------- */
  var METHODS = { egypt: ['الهيئة المصرية العامة للمساحة', 19.5, 17.5], mwl: ['رابطة العالم الإسلامي', 18, 17], makkah: ['أم القرى', 18.5, 'm90'], karachi: ['جامعة العلوم الإسلامية بكراتشي', 18, 18], isna: ['أمريكا الشمالية (ISNA)', 15, 15] };
  function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12; } var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
  function sunPos(jd) { var d = jd - 2451545.0, g = fix(357.529 + 0.98560028 * d, 360), q = fix(280.459 + 0.98564736 * d, 360), L = fix(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g), 360), e = 23.439 - 0.00000036 * d, RA = fix(datan2(dcos(e) * dsin(L), dcos(L)) / 15, 24); return { decl: dasin(dsin(e) * dsin(L)), eq: q / 15 - RA }; }
  function tzOffset(tz, y, m, d) {
    var t = new Date(Date.UTC(y, m - 1, d, 12)), p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(t).forEach(function (x) { p[x.type] = +x.value; });
    return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t.getTime()) / 3600000;
  }
  function prayerTimes(y, m, d, L, method, hanafi) {
    var jd0 = julian(y, m, d) - L.lon / 360, lat = L.lat, M = METHODS[method];
    function noon(t) { return fix(12 - sunPos(jd0 + t).eq, 24); }
    function ang(a, t, ccw) { var dc = sunPos(jd0 + t).decl, v = dacos((-dsin(a) - dsin(dc) * dsin(lat)) / (dcos(dc) * dcos(lat))) / 15; return noon(t) + (ccw ? -v : v); }
    function asr(t) { var dc = sunPos(jd0 + t).decl, a = -dacot((hanafi ? 2 : 1) + dtan(Math.abs(lat - dc))); return ang(a, t, false); }
    var t = { fajr: 5 / 24, sunrise: 6 / 24, dhuhr: 12 / 24, asr: 13 / 24, sunset: 18 / 24, isha: 18 / 24 }, r;
    for (var it = 0; it < 2; it++) {
      r = { fajr: ang(M[1], t.fajr, true), sunrise: ang(0.833, t.sunrise, true), dhuhr: noon(t.dhuhr), asr: asr(t.asr), sunset: ang(0.833, t.sunset, false) };
      r.isha = M[2] === 'm90' ? r.sunset + 1.5 : ang(M[2], t.isha, false);
      for (var k in r) t[k] = r[k] / 24;
    }
    var adj = tzOffset(L.tz, y, m, d) - L.lon / 15, o = {};
    for (var n in r) o[n] = r[n] + adj;
    return o;
  }
  function fmt(h) {
    var mins = Math.round(h * 60), hh = Math.floor(mins / 60) % 24, mm = mins % 60, ap = hh >= 12 ? 'م' : 'ص', h12 = hh % 12 || 12;
    return ar(h12) + ':' + ar(('0' + mm).slice(-2)) + ' ' + ap;
  }
  function nowIn(tz) {
    var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = +x.value; });
    return p;
  }
  var PN = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['sunset', 'المغرب'], ['isha', 'العشاء']];
  var PS = { off: 0 };
  function pageNav(cur) { return '<div class="tabs">' + [['prayer', 'مواقيت الصلاة'], ['qibla', 'القبلة'], ['hijri', 'التقويم الهجري']].map(function (o) { return btn(o[1], 'go:' + o[0], cur === o[0] ? 'sel' : ''); }).join('') + '</div>'; }
  function locBox() {
    var l = D.set.loc || {}, cur = loc();
    return '<div class="card"><span class="lbl">المكان</span><select data-sel="city"><option value="gps"' + (l.gps ? ' selected' : '') + '>موقعي الحالي' + (l.gps ? ' (محفوظ)' : '') + '</option>' + CITIES.map(function (c, i) { return '<option value="' + i + '"' + (!l.gps && ((l.city || 0) === i) ? ' selected' : '') + '>' + c[0] + '</option>'; }).join('') + '</select>' +
      '<div class="row">' + btn('حدّد موقعي (GPS)', 'xgps', 'sm gold') + '<span class="sub">' + esc(cur.name) + '</span></div></div>';
  }
  function pgPrayer() {
    var L = loc(), mt = D.set.method || 'egypt', han = !!D.set.hanafi, np = nowIn(L.tz);
    var day = PS.off || 0, dt = new Date(Date.UTC(np.year, np.month - 1, np.day + day)), y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
    var T = prayerTimes(y, m, d, L, mt, han), nowH = np.hour + np.minute / 60 + np.second / 3600, nextKey = null, nextH = 0;
    if (day === 0) {
      for (var i = 0; i < PN.length; i++) { if (PN[i][0] === 'sunrise') continue; if (T[PN[i][0]] > nowH) { nextKey = PN[i][0]; nextH = T[nextKey]; break; } }
      if (!nextKey) { var tm = new Date(Date.UTC(np.year, np.month - 1, np.day + 1)); var T2 = prayerTimes(tm.getUTCFullYear(), tm.getUTCMonth() + 1, tm.getUTCDate(), L, mt, han); nextKey = 'fajr'; nextH = T2.fajr + 24; }
    }
    var hj = hijriOf(dt.getTime() + 12 * 3600000);
    var h = K.header() + pageNav('prayer') + locBox();
    if (nextKey) { var rem = Math.max(0, (nextH - nowH) * 3600), hh = Math.floor(rem / 3600), mm = Math.floor(rem % 3600 / 60); h += '<div class="card" style="text-align:center;background:var(--goldl)"><div class="sub">الصلاة الجاية</div><b style="font-size:26px">' + PN.filter(function (p) { return p[0] === nextKey; })[0][1] + (nextH >= 24 ? ' (بكرة) ' : ' ') + fmt(nextH % 24) + '</b><div class="sub">فاضل ' + (hh ? ar(hh) + ' ساعة و' : '') + ar(mm) + ' دقيقة</div></div>'; }
    h += '<div class="row" style="justify-content:space-between">' + btn('→ أمس', 'xday:-1', 'sm') + '<span class="sub" style="text-align:center">' + ar(d) + '/' + ar(m) + '/' + ar(y) + '<br>' + ar(hj.d) + ' ' + HM[hj.m - 1] + ' ' + ar(hj.y) + ' هـ</span>' + btn('غدًا ←', 'xday:1', 'sm') + '</div>';
    h += '<ul class="list">' + PN.map(function (p) { return '<li class="item" style="' + (p[0] === nextKey ? 'border-color:var(--gold);background:var(--goldl)' : '') + '"><span class="nm">' + p[1] + '</span><span class="m" style="font-size:18px;color:var(--ink)">' + fmt(T[p[0]]) + '</span></li>'; }).join('') + '</ul>';
    h += '<div class="card"><span class="lbl">طريقة الحساب</span><select data-sel="method">' + Object.keys(METHODS).map(function (k) { return '<option value="' + k + '"' + (k === mt ? ' selected' : '') + '>' + METHODS[k][0] + '</option>'; }).join('') + '</select><span class="lbl">العصر</span>' + chips([[0, 'المثل (الجمهور)'], [1, 'المثلين (الحنفي)']], han ? 1 : 0, 'xasr') + '</div>';
    h += '<div class="src"><p>المواقيت محسوبة على الموبايل بمعادلات فلكية قياسية من موضع الشمس، ومش بتحتاج نت. الافتراضي الهيئة المصرية العامة للمساحة (الفجر ١٩٫٥° والعشاء ١٧٫٥°). ممكن تختلف دقيقة أو دقيقتين عن إمساكية بلدك الرسمية، فاعتمد على التقويم الرسمي في الاحتياط. التنبيه بالأذان مش متاح في المتصفح.</p></div>';
    return h;
  }
  /* ---------- hijri ---------- */
  var HM = ['المحرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  var HF = null;
  function hijriOf(ms) {
    if (!HF) HF = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
    var p = {}; HF.formatToParts(new Date(ms + (D.set.hoff || 0) * 86400000)).forEach(function (x) { p[x.type] = parseInt(x.value, 10); });
    return { y: p.year, m: p.month, d: p.day };
  }
  var EV = { '1-1': 'رأس السنة الهجرية', '10-1': 'يوم عاشوراء', '12-3': 'المولد النبوي', '1-9': 'أول رمضان', '1-10': 'عيد الفطر', '9-12': 'يوم عرفة', '10-12': 'عيد الأضحى' };
  var HS = null;
  function pgHijri() {
    var np = nowIn(D.set.loc && D.set.loc.gps ? D.set.loc.tz : EG), todayMs = Date.UTC(np.year, np.month - 1, np.day), th = hijriOf(todayMs);
    if (!HS) HS = { y: th.y, m: th.m };
    var est = todayMs + ((HS.y - th.y) * 354.367 + (HS.m - th.m) * 29.53) * 86400000, first = null, i;
    for (i = -45; i <= 45; i++) { var ms = Math.round(est / 86400000 + i) * 86400000, hh = hijriOf(ms); if (hh.y === HS.y && hh.m === HS.m && hh.d === 1) { first = ms; break; } }
    var h = K.header() + pageNav('hijri') + '<div class="card" style="text-align:center"><div class="sub">النهاردة</div><b style="font-size:22px">' + ar(th.d) + ' ' + HM[th.m - 1] + ' ' + ar(th.y) + ' هـ</b><div class="sub">' + ar(np.day) + '/' + ar(np.month) + '/' + ar(np.year) + ' م</div></div>';
    if (!first) return h + '<div class="warn">مقدرتش أعرض الشهر ده.</div>';
    var days = [], ms2 = first; for (i = 0; i < 31; i++) { var hh2 = hijriOf(ms2); if (hh2.m !== HS.m) break; days.push({ d: hh2.d, ms: ms2 }); ms2 += 86400000; }
    var wd = new Date(first).getUTCDay(), lead = (wd + 1) % 7;
    h += '<div class="row" style="justify-content:space-between">' + btn('→ السابق', 'xhm:-1', 'sm') + '<b>' + HM[HS.m - 1] + ' ' + ar(HS.y) + '</b>' + btn('التالي ←', 'xhm:1', 'sm') + '</div>';
    h += '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center">' + ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'].map(function (n) { return '<div class="sub" style="font-size:12px">' + n + '</div>'; }).join('');
    for (i = 0; i < lead; i++) h += '<div></div>';
    var evs = [];
    days.forEach(function (x) {
      var g = new Date(x.ms), isT = x.ms === todayMs, ev = EV[x.d + '-' + HS.m]; if (ev) evs.push(ar(x.d) + ' ' + HM[HS.m - 1] + ': ' + ev);
      h += '<div style="border:1px solid ' + (isT ? 'var(--g)' : 'var(--hair)') + ';border-radius:8px;padding:4px 0;background:' + (isT ? 'var(--gl)' : ev ? 'var(--goldl)' : 'var(--card)') + '"><b>' + ar(x.d) + '</b><div class="sub" style="font-size:10px">' + ar(g.getUTCDate()) + '/' + ar(g.getUTCMonth() + 1) + '</div></div>';
    });
    h += '</div>';
    if (evs.length) h += '<div class="card"><b>مناسبات الشهر</b>' + evs.map(function (e) { return '<div class="sub">' + e + '</div>'; }).join('') + '</div>';
    h += '<div class="card"><span class="lbl">تعديل التقويم (لو رؤية الهلال عندكم اختلفت)</span>' + chips([[-1, 'يوم أقل'], [0, 'زي أم القرى'], [1, 'يوم أكتر']], D.set.hoff || 0, 'xhoff') + '</div>';
    h += '<div class="src"><p>التاريخ الهجري محسوب بتقويم أم القرى (من مكتبة المتصفح Intl). مصر والدول الإسلامية بتعتمد على رؤية الهلال، فممكن يختلف يوم واحد. المناسبات المعروضة بتاريخها الهجري المتعارف عليه، والعطلات الرسمية بتتحدد من دار الإفتاء.</p></div>';
    return h;
  }
  /* ---------- qibla ---------- */
  var QS = { on: false, heading: null, err: '' };
  function bearing(lat, lon) { var p1 = lat * PI / 180, p2 = KAABA[0] * PI / 180, dl = (KAABA[1] - lon) * PI / 180; return fix(Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) * 180 / PI, 360); }
  function dist(lat, lon) { var R = 6371, p1 = lat * PI / 180, p2 = KAABA[0] * PI / 180, dp = p2 - p1, dl = (KAABA[1] - lon) * PI / 180, a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2); return 2 * R * Math.asin(Math.sqrt(a)); }
  function dial() {
    var L = loc(), b = bearing(L.lat, L.lon), rot = QS.heading === null ? b : b - QS.heading, north = QS.heading === null ? 0 : -QS.heading;
    return '<svg id="dial" viewBox="-110 -110 220 220" width="260" height="260" style="display:block;margin:10px auto"><g transform="rotate(' + north + ')"><circle r="100" fill="none" stroke="var(--gold)" stroke-width="3"/><text y="-84" text-anchor="middle" font-size="16" fill="var(--ink)">ش</text><text y="96" text-anchor="middle" font-size="14" fill="var(--ink2)">ج</text><text x="88" y="5" text-anchor="middle" font-size="14" fill="var(--ink2)">شر</text><text x="-88" y="5" text-anchor="middle" font-size="14" fill="var(--ink2)">غ</text></g><g transform="rotate(' + rot + ')"><path d="M0 -92 L12 -20 L0 -30 L-12 -20 Z" fill="var(--g)"/><rect x="-3" y="-30" width="6" height="60" fill="var(--g)" opacity=".5"/><text y="-96" text-anchor="middle" font-size="14" fill="var(--gold)">الكعبة</text></g></svg>';
  }
  function pgQibla() {
    var L = loc(), b = bearing(L.lat, L.lon);
    return K.header() + pageNav('qibla') + locBox() + '<div class="card" style="text-align:center"><b style="font-size:22px">اتجاه القبلة: ' + ar(Math.round(b * 10) / 10) + '° من الشمال (مع عقارب الساعة)</b><div class="sub">المسافة للكعبة حوالي ' + ar(Math.round(dist(L.lat, L.lon))) + ' كم</div>' + dial() +
      '<div class="row" style="justify-content:center">' + btn(QS.on ? 'وقّف البوصلة' : 'شغّل البوصلة', 'xcomp', 'pri') + '</div><div class="sub" id="cerr">' + esc(QS.err) + (QS.on && QS.heading === null ? 'مستني قراءة البوصلة…' : '') + '</div></div>' +
      '<div class="src"><p>الاتجاه محسوب بالمسافة الكبرى بين موقعك والكعبة (٢١٫٤٢٢٥° شمال، ٣٩٫٨٢٦٢° شرق). البوصلة بتعتمد على حساس الموبايل، وممكن تكون غير دقيقة: ثبّت الموبايل أفقيًا وابعد عن المعادن والمغناطيس، وحرّكه بشكل رقم ٨ لمعايرته. لو البوصلة مش شغالة اعتمد على الزاوية المكتوبة.</p></div>';
  }
  function onOrient(e) {
    var hd = null;
    if (typeof e.webkitCompassHeading === 'number') hd = e.webkitCompassHeading;
    else if (e.absolute && typeof e.alpha === 'number') hd = fix(360 - e.alpha, 360);
    if (hd === null) return; QS.heading = hd;
    var d = document.getElementById('dial'); if (d) { var t = document.createElement('div'); t.innerHTML = dial(); d.replaceWith(t.firstChild); }
    var ce = document.getElementById('cerr'); if (ce) ce.textContent = '';
  }
  function startCompass() {
    function go() { QS.on = true; window.addEventListener('deviceorientationabsolute', onOrient, true); window.addEventListener('deviceorientation', onOrient, true); K.render(); }
    if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') go(); else { QS.err = 'الإذن اترفض.'; K.render(); } }).catch(function () { QS.err = 'مقدرتش أشغّل البوصلة.'; K.render(); });
    else if ('ondeviceorientationabsolute' in window || 'ondeviceorientation' in window) go();
    else { QS.err = 'الجهاز ده مفيهوش حساس بوصلة.'; K.render(); }
  }
  function stopCompass() { QS.on = false; QS.heading = null; window.removeEventListener('deviceorientationabsolute', onOrient, true); window.removeEventListener('deviceorientation', onOrient, true); K.render(); }
  /* ---------- adhkar ---------- */
  var AZ = null, azLoading = false;
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function azState() { if (!D.az || D.az.d !== today()) D.az = { d: today(), n: {} }; return D.az.n; }
  function loadAZ(cb) {
    if (AZ) return true; if (azLoading) return false; azLoading = true;
    fetch('adhkar.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { AZ = j; azLoading = false; K.render(); }).catch(function () { azLoading = false; AZ = null; document.getElementById('main').innerHTML = '<div class="warn">مقدرتش أحمّل الأذكار. اتأكد من النت وجرّب تاني.</div>'; });
    return false;
  }
  function azCard(it, key, idx, counted) {
    var st = azState(), k = key + ':' + idx, done = st[k] || 0, tot = it.c || 1, fin = done >= tot;
    var h = '<div class="card" style="' + (fin ? 'border-color:var(--g);background:var(--gl)' : '') + '"><div style="font-family:QK,serif;font-size:calc(var(--fs) - 4px);line-height:2.1">' + esc(it.t) + '</div>';
    if (it.cd || tot > 1) h += '<div class="sub">' + esc(it.cd || ('يُقال ' + ar(tot) + ' مرة')) + '</div>';
    if (it.f) h += '<details><summary class="sub">الفضل</summary><div class="sub">' + esc(it.f) + '</div></details>';
    if (it.s) h += '<details><summary class="sub">المصدر</summary><div class="sub">' + esc(it.s) + '</div></details>';
    if (counted) h += '<div class="row">' + btn(fin ? '✓ تمّ' : 'اضغط للعدّ: ' + ar(done) + ' / ' + ar(tot), 'xaz:' + k, fin ? 'pri' : 'gold') + (done ? btn('صفّر', 'xazr:' + k, 'sm') : '') + '</div>';
    return h + '</div>';
  }
  function azBack(t) { return '<div class="rh">' + btn('→', 'back', 'ic') + '<div class="tt">' + esc(t) + '</div></div>'; }
  function pgAdhkar(sub) {
    if (!loadAZ()) return K.header() + '<p class="sub" style="padding:20px">جاري التحميل…</p>';
    var p = sub[0];
    if (p === 'm' || p === 'e') {
      var arr = p === 'm' ? AZ.morning : AZ.evening, st = azState(), dn = arr.filter(function (it, i) { return (st[p + ':' + i] || 0) >= (it.c || 1); }).length;
      return azBack(p === 'm' ? 'أذكار الصباح' : 'أذكار المساء') + '<div class="sub" style="margin:8px 0">خلّصت ' + ar(dn) + ' من ' + ar(arr.length) + ' (العدّاد بيتصفّر كل يوم)</div>' + arr.map(function (it, i) { return azCard(it, p, i, true); }).join('') +
        '<div class="src"><p>المصدر: قاعدة بيانات أذكار الصباح والمساء (Seen-Arabic/Morning-And-Evening-Adhkar-DB، رخصة MIT)، والنصوص من كتب الحديث وحصن المسلم لسعيد بن علي بن وهف القحطاني، مع عزو كل ذكر لمصدره وفضله كما في القاعدة. دقّق الدرجة والتخريج من أهل العلم عند الحاجة.</p></div>';
    }
    if (p === 'c') {
      var c = AZ.cats.filter(function (x) { return x.id === +sub[1]; })[0]; if (!c) return azBack('') + '<div class="warn">مش موجود.</div>';
      return azBack(c.t) + c.i.map(function (it, i) { return azCard(it, 'c' + c.id, i, (it.c || 1) > 1); }).join('') + '<div class="src"><p>المصدر: كتاب حصن المسلم للقحطاني، بصيغة JSON من مشروع rn0x/hisn_almuslim_json على GitHub (المستودع بدون رخصة معلنة).</p></div>';
    }
    var h = K.header() + '<div class="row">' + btn('أذكار الصباح', 'go:az/m', 'pri') + btn('أذكار المساء', 'go:az/e', 'pri') + btn('المسبحة', 'go:tasbih', 'gold') + '</div><input type="search" id="azq" placeholder="دوّر في أبواب الأذكار" value="' + esc(AS.q) + '"><div id="azl"></div>';
    return h;
  }
  var AS = { q: '' };
  function nrm(t) { return t.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه'); }
  function azList() {
    var el = document.getElementById('azl'); if (!el || !AZ) return;
    var q = nrm(AS.q.trim()), L = AZ.cats.filter(function (c) { return !q || nrm(c.t).indexOf(q) >= 0; });
    el.innerHTML = '<ul class="list">' + L.map(function (c, ci) { return '<li><button class="item" data-a="go:az/c/' + c.id + '"><span class="n">' + ar(c.id - 1) + '</span><span class="nm">' + esc(c.t) + '</span><span class="m">' + ar(c.i.length) + '</span></button></li>'; }).join('') + '</ul>' + (L.length ? '' : '<p class="sub">مفيش نتيجة.</p>');
  }
  /* ---------- tasbih ---------- */
  var TL = ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله', 'أستغفر الله', 'اللهم صلّ وسلّم على نبينا محمد'];
  function pgTasbih() {
    var t = D.tas = D.tas || { n: 0, target: 33, label: 0 };
    return azBack('المسبحة') + '<div style="text-align:center"><div class="sh" style="margin-top:14px"><b style="font-size:24px">' + esc(TL[t.label] || TL[0]) + '</b></div>' +
      '<button data-a="xtas" style="width:220px;height:220px;border-radius:50%;border:6px solid var(--gold);background:var(--gl);font-size:64px;color:var(--g);margin:10px auto;display:block;font-family:inherit">' + ar(t.n) + '</button>' +
      '<div class="sub">' + (t.target ? 'الهدف ' + ar(t.target) : 'بدون هدف') + '</div>' + '<div class="row" style="justify-content:center">' + btn('صفّر', 'xtasr', 'gold') + '</div>' +
      '<span class="lbl">الهدف</span>' + chips([[33, '٣٣'], [99, '٩٩'], [100, '١٠٠'], [0, 'مفتوح']], t.target, 'xtast') + '<span class="lbl">الذكر</span><select data-sel="tl">' + TL.map(function (x, i) { return '<option value="' + i + '"' + (i === t.label ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>';
  }
  function pgMore() {
    function it(t, g, s) { return '<li><button class="item" data-a="go:' + g + '"><span class="nm">' + t + '</span><span class="m">' + (s || '') + '</span></button></li>'; }
    return K.header() + '<ul class="list">' + it('بحث في القرآن', 'search') + it('علاماتي والمفضلة', 'marks') + it('المسبحة', 'tasbih') + it('القبلة', 'qibla') + it('التقويم الهجري', 'hijri') + it('الإعدادات والمصادر', 'settings') + '</ul>';
  }
  /* ---------- hooks ---------- */
  var ROUTES = { prayer: 1, qibla: 1, hijri: 1, az: 1, tasbih: 1, more: 1 };
  window.QKX = {
    routes: ROUTES,
    nav: function (p) { return p === 'prayer' || p === 'qibla' || p === 'hijri' ? 'prayer' : p === 'az' || p === 'tasbih' ? 'az' : p === 'more' ? 'more' : null; },
    page: function (p, h) {
      clearInterval(ticker); PS.off = (p === 'prayer' && PS.keep) ? PS.off : 0; PS.keep = false;
      if (p === 'prayer') { ticker = setInterval(function () { if (location.hash.indexOf('#/prayer') === 0 && !PS.off) { PS.keep = true; K.render(); } }, 30000); return pgPrayer(); }
      if (p === 'qibla') return pgQibla();
      if (p === 'hijri') return pgHijri();
      if (p === 'az') return pgAdhkar(h.slice(1));
      if (p === 'tasbih') return pgTasbih();
      return pgMore();
    },
    after: function (p) {
      if (p === 'az') { var q = document.getElementById('azq'); if (q) { q.addEventListener('input', function () { AS.q = q.value; azList(); }); azList(); } }
    },
    change: function (t) {
      var s = t.getAttribute('data-sel');
      if (s === 'city') { if (t.value === 'gps') { gps(); return true; } D.set.loc = { city: +t.value }; K.save(); K.render(); return true; }
      if (s === 'method') { D.set.method = t.value; K.save(); K.render(); return true; }
      if (s === 'tl') { D.tas.label = +t.value; K.save(); K.render(); return true; }
      return false;
    },
    click: function (c, v) {
      switch (c) {
        case 'xgps': gps(); return true;
        case 'xday': PS.off = (PS.off || 0) + +v; PS.keep = true; K.render(); return true;
        case 'xasr': D.set.hanafi = v === '1'; K.save(); PS.keep = true; K.render(); return true;
        case 'xhm': HS.m += +v; if (HS.m > 12) { HS.m = 1; HS.y++; } if (HS.m < 1) { HS.m = 12; HS.y--; } K.render(); return true;
        case 'xhoff': D.set.hoff = +v; K.save(); HS = null; K.render(); return true;
        case 'xcomp': if (QS.on) stopCompass(); else startCompass(); return true;
        case 'xaz': var st = azState(), kk = v, tot = azTotal(kk); st[kk] = Math.min(tot, (st[kk] || 0) + 1); K.save(); keepScroll(); if (navigator.vibrate) navigator.vibrate(15); return true;
        case 'xazr': azState()[v] = 0; K.save(); keepScroll(); return true;
        case 'xtas': var t = D.tas = D.tas || { n: 0, target: 33, label: 0 }; t.n++; K.save(); if (navigator.vibrate) navigator.vibrate(t.target && t.n % t.target === 0 ? [80, 60, 80] : 10); K.render(); return true;
        case 'xtasr': D.tas.n = 0; K.save(); K.render(); return true;
        case 'xtast': D.tas.target = +v; K.save(); K.render(); return true;
      }
      return false;
    }
  };
  function keepScroll() { var y = scrollY; K.render(); window.scrollTo(0, y); }
  function azTotal(k) { var a = k.split(':'), key = a[0], i = +a[1]; if (!AZ) return 1; var it = key === 'm' ? AZ.morning[i] : key === 'e' ? AZ.evening[i] : (AZ.cats.filter(function (c) { return 'c' + c.id === key; })[0] || { i: [] }).i[i]; return it ? (it.c || 1) : 1; }
  function gps() {
    if (!navigator.geolocation) { toast('الجهاز مش بيدّي الموقع'); return; }
    toast('بحدد موقعك…');
    navigator.geolocation.getCurrentPosition(function (p) { D.set.loc = { gps: true, name: 'موقعي', lat: p.coords.latitude, lon: p.coords.longitude, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || EG }; K.save(); K.render(); }, function () { toast('مقدرتش أحدد الموقع. اختار مدينتك من القايمة.'); K.render(); }, { timeout: 15000, maximumAge: 600000 });
  }
  window.QKX._test = { prayerTimes: prayerTimes, bearing: bearing, hijriOf: hijriOf, CITIES: CITIES, fmt: fmt };
})();
