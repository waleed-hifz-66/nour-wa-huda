(function () {
  'use strict';
  var Q, NAMES = window.NAMES, M = window.META, TOTAL = 6236;
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }
  function pad(n) { return ('000' + n).slice(-3); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  var RECS = [
    ['Minshawy_Murattal_128kbps', 'محمد صديق المنشاوي (مرتّل)'],
    ['Abdul_Basit_Murattal_192kbps', 'عبد الباسط عبد الصمد (مرتّل)'],
    ['Husary_128kbps', 'محمود خليل الحصري (مرتّل)'],
    ['Alafasy_128kbps', 'مشاري العفاسي'],
    ['MaherAlMuaiqly128kbps', 'ماهر المعيقلي'],
    ['Abdurrahmaan_As-Sudais_192kbps', 'عبد الرحمن السديس'],
    ['Yasser_Ad-Dussary_128kbps', 'ياسر الدوسري']
  ];
  var KEY = 'qk.v1';
  var store = (function () { try { localStorage.setItem('t', '1'); localStorage.removeItem('t'); return localStorage; } catch (e) { return null; } })();
  var D = (function () {
    var d = {}; try { d = JSON.parse(store.getItem(KEY)) || {}; } catch (e) {}
    d.bm = d.bm || []; d.fv = d.fv || []; d.log = d.log || {};
    if (!d.mem || d.mem.length !== TOTAL) d.mem = new Array(TOTAL + 1).join('0');
    d.set = d.set || {};
    var s = d.set, df = { night: !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches), fs: 30, rec: RECS[0][0], rep: 1, auto: true, speed: 1, goal: 5 };
    for (var k in df) if (s[k] === undefined) s[k] = df[k];
    return d;
  })();
  function save() { try { if (store) store.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
  var OFF = [0];
  function G(s, a) { return OFF[s - 1] + a - 1; }
  function SA(x) { var s = 1; while (OFF[s] <= x) s++; return [s, x - OFF[s - 1] + 1]; }
  function GM(p) { return G(p[0], p[1]); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function memCount() { return D.mem.split('1').length - 1; }
  function memIn(a, b) { var c = 0; for (var i = a; i < b; i++) if (D.mem[i] === '1') c++; return c; }
  function range(t, n) {
    if (t === 's') return [OFF[n - 1], OFF[n]];
    if (t === 'j') return [GM(M.juz[n - 1]), n < 30 ? GM(M.juz[n]) : TOTAL];
    if (t === 'h') return [GM(M.hizb[4 * (n - 1)]), n < 60 ? GM(M.hizb[4 * n]) : TOTAL];
    return [GM(M.page[n - 1]), n < 604 ? GM(M.page[n]) : TOTAL];
  }
  var MAXN = { s: 114, j: 30, h: 60, p: 604 };
  function title(t, n) { return t === 's' ? 'سورة ' + NAMES[n - 1] : t === 'j' ? 'الجزء ' + ar(n) : t === 'h' ? 'الحزب ' + ar(n) : 'صفحة ' + ar(n); }
  function lab(x) { var p = SA(x); return 'سورة ' + NAMES[p[0] - 1] + '، آية ' + ar(p[1]); }
  var S = { tab: 's', r: null, level: 0, shown: {}, cur: -1, rnd: 1, playing: false, loading: false, err: '', pend: 0, pexp: false, installEvt: null, installed: false, route: '' };
  var main, au = new Audio(), pre = new Audio(), timer = 0;
  function applyTheme() {
    document.documentElement.classList.toggle('dark', !!D.set.night);
    document.documentElement.style.setProperty('--fs', D.set.fs + 'px');
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = D.set.night ? '#0f1a16' : '#1f6f54';
  }
  function toast(t) { var e = $('toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(function () { e.style.display = 'none'; }, 1800); }
  function btn(label, act, cls, extra) { return '<button class="btn ' + (cls || '') + '" data-a="' + act + '" ' + (extra || '') + '>' + label + '</button>'; }
  function chips(items, cur, act, cls) { return '<div class="row">' + items.map(function (o) { return btn(o[1], act + ':' + o[0], (String(cur) === String(o[0]) ? 'sel ' : '') + (cls || 'sm')); }).join('') + '</div>'; }
  function nrm(t) { return t.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').trim(); }

  /* ---------- audio ---------- */
  function aurl(x, h) {
    var p = SA(x), f = D.set.rec, n = pad(p[0]) + pad(p[1]);
    return (h ? 'https://mirrors.quranicaudio.com/everyayah/' : 'https://everyayah.com/data/') + f + '/' + n + '.mp3';
  }
  function recName() { for (var i = 0; i < RECS.length; i++) if (RECS[i][0] === D.set.rec) return RECS[i][1]; return ''; }
  function clearAu() { clearTimeout(timer); au.onended = au.onerror = au.onplaying = au.oncanplay = au.onpause = au.onplay = null; au.pause(); }
  function stopAll() { clearAu(); S.playing = false; S.loading = false; var old = S.cur; S.cur = -1; mark(old, -1); renderPlayer(); }
  function mark(a, b) {
    if (a >= 0 && $('a' + a)) $('a' + a).classList.remove('pl');
    if (b >= 0 && $('a' + b)) { var e = $('a' + b); e.classList.add('pl'); var r = e.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 190) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }
  function play(x, r, h) {
    h = h || 0; clearAu();
    var old = S.cur; S.cur = x; S.rnd = r || 1; S.err = ''; S.loading = true; S.playing = true; S.failed = null;
    D.listen = { g: x }; save();
    mark(old, x);
    function fail() { clearTimeout(timer); if (h < 1) { play(x, S.rnd, h + 1); return; } clearAu(); S.playing = false; S.loading = false; S.failed = x; S.err = 'الصوت مش شغال دلوقتي. اتأكد من النت واضغط "جرّب تاني".'; renderPlayer(); }
    au.onplaying = function () { clearTimeout(timer); S.loading = false; S.playing = true; renderPlayer(); };
    au.onpause = function () { if (S.cur === x && !au.ended) { S.playing = false; renderPlayer(); } };
    au.onplay = function () { if (S.cur === x) { S.playing = true; renderPlayer(); } };
    au.onended = function () {
      var rep = D.set.rep;
      if (rep === 0 || S.rnd < rep) play(x, S.rnd + 1);
      else if (D.set.auto && x + 1 < S.pend) play(x + 1, 1);
      else { S.playing = false; S.loading = false; renderPlayer(); }
    };
    au.onerror = fail;
    timer = setTimeout(fail, 20000);
    au.src = aurl(x, h); au.defaultPlaybackRate = D.set.speed; au.load(); au.playbackRate = D.set.speed;
    var p = au.play(); if (p && p.catch) p.catch(function () { if (S.cur === x && S.loading) fail(); });
    if (x + 1 < S.pend) { try { pre.src = aurl(x + 1, h); pre.preload = 'auto'; } catch (e) {} }
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: lab(x), artist: recName(), album: 'القرآن الكريم، نور وهدى' });
        navigator.mediaSession.setActionHandler('play', function () { au.play(); });
        navigator.mediaSession.setActionHandler('pause', function () { au.pause(); });
        navigator.mediaSession.setActionHandler('nexttrack', function () { step(1); });
        navigator.mediaSession.setActionHandler('previoustrack', function () { step(-1); });
      } catch (e) {}
    }
    renderPlayer();
  }
  function startAt(x, endG) {
    S.pend = endG || (S.r ? S.r.b : OFF[SA(x)[0]]);
    play(x, 1);
  }
  function step(d) { var x = S.cur + d; if (S.cur < 0 || x < 0 || x >= TOTAL) return; if (x >= S.pend) S.pend = x + 1; play(x, 1); }
  function toggle() { if (S.cur < 0) return; if (S.err) { play(S.failed, 1); return; } if (au.paused) au.play(); else au.pause(); }
  function renderPlayer() {
    var el = $('player'); if (!el) return;
    if (S.cur < 0) { el.innerHTML = ''; return; }
    var h = '<div class="pl-in"><div class="pl-top"><div class="t"><b>' + esc(lab(S.cur)) + '</b><br><span style="opacity:.85;font-size:12px">' + esc(recName()) + (S.loading ? ' · جاري التحميل…' : (D.set.rep !== 1 ? ' · المرة ' + ar(S.rnd) + (D.set.rep ? ' من ' + ar(D.set.rep) : '') : '')) + '</span></div>' +
      btn('⏮', 'pstep:-1', 'sm') + btn(S.err ? '↻' : (S.playing ? '⏸' : '▶'), 'ptog', 'sm') + btn('⏭', 'pstep:1', 'sm') + btn('⚙', 'pexp', 'sm') + btn('✕', 'pstop', 'sm') + '</div>';
    if (S.err) h += '<div style="font-size:13px;margin:4px 0">' + esc(S.err) + '</div>';
    if (S.pexp) {
      h += '<div class="row"><select data-sel="rec" aria-label="القارئ">' + RECS.map(function (r) { return '<option value="' + r[0] + '"' + (r[0] === D.set.rec ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></div>' +
        '<div class="row"><span style="font-size:13px">السرعة</span>' + [0.75, 1, 1.25, 1.5].map(function (v) { return btn(ar(v), 'speed:' + v, 'sm' + (D.set.speed === v ? ' sel' : '')); }).join('') + '</div>' +
        '<div class="row"><span style="font-size:13px">تكرار الآية</span>' + [[1, '١'], [3, '٣'], [5, '٥'], [0, '∞']].map(function (o) { return btn(o[1], 'rep:' + o[0], 'sm' + (D.set.rep === o[0] ? ' sel' : '')); }).join('') + btn(D.set.auto ? 'كمّل للي بعدها ✓' : 'وقّف بعد الآية', 'auto', 'sm') + '</div>';
    }
    el.innerHTML = h + '</div>';
  }

  /* ---------- reader ---------- */
  function hidden(i, n, lv) { if (lv === 1) return i % 3 === 1; if (lv === 2) return i % 3 !== 0; if (lv === 3) return n === 1 ? true : i > 0; if (lv === 4) return true; return false; }
  function ayHtml(x) {
    var p = SA(x), t = Q[p[0] - 1][p[1] - 1], c = 'ay' + (D.mem[x] === '1' ? ' mm' : '') + (D.bm.indexOf(x) >= 0 ? ' bm' : '') + (D.fv.indexOf(x) >= 0 ? ' fv' : '') + (S.cur === x ? ' pl' : '');
    var ws = t.split(' '), rev = S.shown[x], txt = ws.map(function (w, i) { return (!rev && hidden(i, ws.length, S.level)) ? '<span class="hide">' + esc(w) + '</span>' : esc(w); }).join(' ');
    return '<span class="' + c + '" id="a' + x + '" data-g="' + x + '">' + txt + ' <span class="end" data-e="' + x + '">﴿' + ar(p[1]) + '﴾</span></span>';
  }
  function refresh(x) { var e = $('a' + x); if (!e) return; var t = document.createElement('div'); t.innerHTML = ayHtml(x); e.replaceWith(t.firstChild); }
  function renderReader(t, n, focus) {
    var r = range(t, n); S.r = { t: t, n: n, a: r[0], b: r[1] };
    if (S.pstart === undefined) S.pstart = 0;
    var h = '<div class="rh">' + btn('→', 'home', 'ic') + '<div class="tt">' + esc(title(t, n)) + '</div>' + btn('▶', 'rplay', 'ic') + btn('أ', 'font', 'ic') + btn('حفظ', 'memo', 'ic' + (S.level ? ' on' : '')) + btn(D.set.night ? '☀' : '☾', 'night', 'ic') + '</div>';
    if (S.level) h += '<div class="card"><span class="sub">وضع الحفظ: كلمات الآيات متغطّية. دوس على الآية عشان تكشفها.</span>' + chips([[1, 'خفيفة'], [2, 'متوسطة'], [3, 'أول كلمة بس'], [4, 'كله مخفي']], S.level, 'level') + '</div>';
    var x = r[0], open = false;
    while (x < r[1]) {
      var p = SA(x), s = p[0], a = p[1];
      if (a === 1 || x === r[0]) {
        if (open) h += '</div>'; open = false;
        if (a === 1) { h += '<div class="sh"><b>سورة ' + esc(NAMES[s - 1]) + '</b><div>' + M.type[s - 1] + ' · ' + ar(Q[s - 1].length) + ' آية</div></div>'; if (s !== 1 && s !== 9) h += '<div class="bsm">' + esc(Q[0][0]) + '</div>'; }
        else h += '<div class="sm0">سورة ' + esc(NAMES[s - 1]) + '</div>';
        h += '<div class="blk">'; open = true;
      }
      h += ayHtml(x) + ' '; x++;
    }
    if (open) h += '</div>';
    var prev = n > 1, next = n < MAXN[t];
    h += '<div class="pg">' + btn('السابق', 'go:' + t + '/' + (n - 1), '', prev ? '' : 'disabled') + btn('التالي', 'go:' + t + '/' + (n + 1), 'pri', next ? '' : 'disabled') + '</div>' + srcBlock();
    main.innerHTML = h;
    if (focus !== undefined && $('a' + focus)) { var e = $('a' + focus); e.classList.add('pl'); setTimeout(function () { e.scrollIntoView({ block: 'center' }); if (S.cur !== focus) e.classList.remove('pl'); }, 50); }
    else window.scrollTo(0, 0);
  }
  var sv = 0;
  window.addEventListener('scroll', function () {
    if (!S.r || sv) return;
    sv = setTimeout(function () {
      sv = 0; if (!S.r) return;
      var els = document.querySelectorAll('.ay');
      for (var i = 0; i < els.length; i++) { var r = els[i].getBoundingClientRect(); if (r.bottom > 80) { D.last = { t: S.r.t, n: S.r.n, g: +els[i].getAttribute('data-g') }; save(); break; } }
    }, 600);
  }, { passive: true });

  /* ---------- sheet ---------- */
  function openSheet(x) {
    var p = SA(x), isM = D.mem[x] === '1', bm = D.bm.indexOf(x) >= 0, fv = D.fv.indexOf(x) >= 0;
    $('sheet').innerHTML = '<div class="sheet"><b>' + esc(lab(x)) + '</b><div class="ayp">' + esc(Q[p[0] - 1][p[1] - 1]) + '</div><div class="row">' +
      btn('▶ استمع من هنا', 'splay:' + x, 'pri') + btn(isM ? '✓ محفوظة (إلغاء)' : 'حفظتها', 'smem:' + x, isM ? 'gold' : '') +
      btn(bm ? 'شيل العلامة' : 'علامة', 'sbm:' + x) + btn(fv ? '★ شيلها من المفضلة' : '☆ مفضلة', 'sfv:' + x) +
      btn('نسخ', 'scopy:' + x) + btn('مشاركة', 'sshare:' + x) + btn('التفسير الميسر', 'stafsir:' + x, 'gold', 'style="flex-basis:100%"') + '</div><div id="tf"></div>' + btn('إغلاق', 'sclose', '', 'style="width:100%"') + '</div>';
    $('sheet').classList.add('on');
  }
  function closeSheet() { $('sheet').classList.remove('on'); }
  function shareText(x) { var p = SA(x); return '﴿' + Q[p[0] - 1][p[1] - 1] + '﴾\n[سورة ' + NAMES[p[0] - 1] + '، آية ' + ar(p[1]) + ']'; }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return fb(); });
    return Promise.resolve(fb());
    function fb() { try { var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = 0; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; } }
  }
  function toggleIn(arr, x) { var i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); else arr.push(x); }
  function setMem(x, v) {
    var b = D.mem.split(''), was = b[x] === '1'; b[x] = v ? '1' : '0'; D.mem = b.join('');
    if (v && !was) D.log[today()] = (D.log[today()] || 0) + 1;
    if (!v && was && D.log[today()]) D.log[today()]--;
    save();
  }

  var TF = null;
  function loadTafsir() { if (TF) return Promise.resolve(TF); return fetch('tafsir.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { if (j.length !== TOTAL) throw 0; TF = j; return j; }); }
  /* ---------- pages ---------- */
  function srcBlock() {
    return '<div class="src"><p>نص القرآن (الرسم العثماني، رواية حفص عن عاصم) من مشروع <a href="https://tanzil.net" target="_blank" rel="noopener">تنزيل (tanzil.net)</a>، الإصدار ١٫١، منقول بدون أي تعديل. بيانات الأجزاء والأحزاب وصفحات المصحف من نفس المشروع. اتطابق النص مع Quran.com على كل الـ ' + ar(TOTAL) + ' آية.</p>' +
      '<p>الأذكار من حصن المسلم وقاعدة Seen-Arabic (MIT)، والتفسير الميسر من مجمع الملك فهد عبر Tanzil (لأغراض غير تجارية)، والمواقيت والقبلة محسوبة فلكيًا على الجهاز.</p><p>© Tanzil Project، رخصة Creative Commons Attribution 3.0، والتعديل على النص غير مسموح.</p>' +
      '<p>الصوت بيتشغل من النت من <a href="https://everyayah.com" target="_blank" rel="noopener">EveryAyah.com</a> ولا بيتخزّن عندنا. ما اتأكدتش من مطابقة كل تلاوة للنص كلمة كلمة. التطبيق مش بديل عن مصحف مطبوع موثوق ولا عن التلقي من شيخ.</p>' +
      (store ? '' : '<p>تنبيه: المتصفح مش بيسمح بحفظ التقدم هنا.</p>') + '</div>';
  }
  function header() { return '<div class="hd"><h1>القرآن الكريم</h1><div class="s">نور وهدى</div></div>'; }
  function installBox() { return S.installed || !S.installEvt ? '' : '<div class="card"><div class="row">' + btn('ثبّت التطبيق على الموبايل', 'install', 'pri') + '</div></div>'; }
  function pgHome() {
    var h = header() + installBox() + '<div class="row">' + btn('بحث في القرآن', 'go:search', 'gold') + btn('علاماتي', 'go:marks', 'gold') + '</div>', L = D.last, ls = D.listen;
    if (L) h += '<div class="card"><div class="sub">كمّل من آخر موضع</div><b>' + esc(lab(L.g)) + '</b><div class="row">' + btn('كمّل القراءة', 'go:' + L.t + '/' + L.n + '/' + L.g, 'pri') + (ls ? btn('كمّل الاستماع', 'resume', 'gold') : '') + '</div></div>';
    h += '<div class="tabs">' + [['s', 'السور'], ['j', 'الأجزاء'], ['h', 'الأحزاب'], ['p', 'الصفحات']].map(function (o) { return btn(o[1], 'tab:' + o[0], S.tab === o[0] ? 'sel' : ''); }).join('') + '</div>';
    if (S.tab === 's') {
      h += '<ul class="list">' + NAMES.map(function (nm, i) { var n = Q[i].length; var c = memIn(OFF[i], OFF[i + 1]); return '<li><button class="item" data-a="go:s/' + (i + 1) + '"><span class="n">' + ar(i + 1) + '</span><span class="nm">' + esc(nm) + '</span><span class="m">' + M.type[i] + ' · ' + ar(n) + ' آية' + (c ? '<br>محفوظ ' + ar(c) : '') + '</span></button></li>'; }).join('') + '</ul>';
    } else if (S.tab === 'j' || S.tab === 'h') {
      var cnt = MAXN[S.tab]; h += '<ul class="list">';
      for (var i = 1; i <= cnt; i++) { var r = range(S.tab, i), p = SA(r[0]); h += '<li><button class="item" data-a="go:' + S.tab + '/' + i + '"><span class="n">' + ar(i) + '</span><span class="nm">' + title(S.tab, i) + '</span><span class="m">يبدأ من ' + esc(NAMES[p[0] - 1]) + ' ' + ar(p[1]) + '</span></button></li>'; }
      h += '</ul>';
    } else {
      h += '<div class="grid">'; for (var k = 1; k <= 604; k++) h += btn(ar(k), 'go:p/' + k); h += '</div>';
    }
    return h + srcBlock();
  }
  var sq = '';
  function pgSearch() {
    return header() + '<input type="search" id="q" placeholder="دوّر في القرآن، أو اكتب رقم مثل ٢:٢٥٥" value="' + esc(sq) + '"><div id="sr"></div>';
  }
  var NQ = null;
  function doSearch() {
    var out = $('sr'); if (!out) return;
    var q = sq.trim(); if (!q) { out.innerHTML = '<p class="sub">اكتب كلمة أو جزء من آية. البحث بيتجاهل التشكيل.</p>'; return; }
    var m = q.replace(/[٠-٩]/g, function (d) { return AR.indexOf(d); }).match(/^(\d{1,3})\s*[:\/\-.]\s*(\d{1,3})$/);
    if (m && +m[1] >= 1 && +m[1] <= 114 && +m[2] >= 1 && +m[2] <= Q[m[1] - 1].length) { var x = G(+m[1], +m[2]); out.innerHTML = '<ul class="list"><li>' + resItem(x) + '</li></ul>'; return; }
    if (!NQ) { NQ = []; for (var s = 0; s < 114; s++) for (var a = 0; a < Q[s].length; a++) NQ.push(nrm(Q[s][a])); }
    var nq = nrm(q), res = [];
    for (var i = 0; i < TOTAL && res.length < 60; i++) if (NQ[i].indexOf(nq) >= 0) res.push(i);
    out.innerHTML = '<p class="sub">' + (res.length ? 'النتايج' + (res.length >= 60 ? ' (أول ٦٠)' : ': ' + ar(res.length)) : 'مفيش نتيجة. جرّب كلمة تانية.') + '</p><ul class="list">' + res.map(function (x) { return '<li>' + resItem(x) + '</li>'; }).join('') + '</ul>';
  }
  function resItem(x) { var p = SA(x); return '<button class="item" data-a="open:' + x + '" style="display:block"><b style="color:var(--g)">' + esc(lab(x)) + '</b><div style="font-family:QK,serif;font-size:20px;line-height:2">' + esc(Q[p[0] - 1][p[1] - 1]) + '</div></button>'; }
  function markList(arr, kind) {
    if (!arr.length) return '<p class="sub">لسه مفيش حاجة هنا. دوس على أي آية واختار.</p>';
    return '<ul class="list">' + arr.map(function (x) { return '<li class="mk">' + resItem(x) + btn('✕', 'del' + kind + ':' + x, 'sm') + '</li>'; }).join('') + '</ul>';
  }
  function pgMarks() {
    return header() + '<h3>العلامات</h3>' + markList(D.bm.slice().sort(function (a, b) { return a - b; }), 'bm') + '<h3>المفضلة</h3>' + markList(D.fv.slice().sort(function (a, b) { return a - b; }), 'fv');
  }
  function streak() { var n = 0, d = new Date(); if (!D.log[today()]) d.setDate(d.getDate() - 1); for (;;) { var k = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); if (D.log[k] > 0) { n++; d.setDate(d.getDate() - 1); } else break; } return n; }
  function pgMemo() {
    var t = memCount(), td = D.log[today()] || 0, goal = D.set.goal;
    var h = header() + '<div class="card"><b>محفوظ ' + ar(t) + ' من ' + ar(TOTAL) + ' آية</b> <span class="sub">(' + ar(Math.round(t / TOTAL * 1000) / 10) + '٪)</span><div class="bar"><i style="width:' + (t / TOTAL * 100) + '%"></i></div>' +
      '<div class="jg">';
    for (var j = 1; j <= 30; j++) { var r = range('j', j); h += '<button data-a="go:j/' + j + '" style="--p:' + Math.round(memIn(r[0], r[1]) / (r[1] - r[0]) * 100) + '%" title="الجزء ' + ar(j) + '">' + ar(j) + '</button>'; }
    h += '</div><span class="sub">كل مربع جزء، ولونه بيتملّى بقدر حفظك فيه.</span></div>';
    h += '<div class="card"><b>ورد النهاردة</b><div class="sub">الهدف: ' + ar(goal) + ' آيات · حفظت النهاردة ' + ar(td) + ' · أيام متتالية: ' + ar(streak()) + '</div><div class="bar"><i style="width:' + Math.min(100, td / goal * 100) + '%"></i></div>' +
      chips([[3, '٣'], [5, '٥'], [10, '١٠'], [20, '٢٠'], [30, '٣٠']], goal, 'goal') + '<div class="row">' + btn('كمّل الحفظ من أول آية مش محفوظة', 'nextmem', 'pri') + '</div></div>';
    h += '<div class="card"><b>راجع نفسك</b><div class="sub">' + (t >= 8 ? 'الأسئلة من محفوظك.' : 'لسه محفظتش كفاية، الأسئلة من جزء عمّ لحد ما تعلّم آيات محفوظة (٨ على الأقل).') + '</div><div class="row">' + btn('ما الآية اللي بعدها؟', 'quiz:next', 'gold') + btn('رتّب الآيات', 'quiz:order', 'gold') + '</div></div>';
    var days = []; for (var i = 6; i >= 0; i--) { var d = new Date(); d.setDate(d.getDate() - i); var k = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); days.push([k, D.log[k] || 0]); }
    h += '<div class="card"><b>سجل آخر ٧ أيام</b>' + days.map(function (o) { return '<div class="sub">' + o[0] + ' · ' + ar(o[1]) + ' آية</div>'; }).join('') + '</div>';
    var started = []; for (var s = 0; s < 114; s++) { var c = memIn(OFF[s], OFF[s + 1]); if (c) started.push('<li><button class="item" data-a="go:s/' + (s + 1) + '"><span class="n">' + ar(s + 1) + '</span><span class="nm">' + esc(NAMES[s]) + '</span><span class="m' + '">' + ar(c) + ' / ' + ar(OFF[s + 1] - OFF[s]) + '</span></button></li>'); }
    if (started.length) h += '<h3>السور اللي بدأت فيها</h3><ul class="list">' + started.join('') + '</ul>';
    return h;
  }
  /* quiz */
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pool(span) {
    var p = [], i; for (i = 0; i < TOTAL; i++) if (D.mem[i] === '1') p.push(i);
    if (p.length < 8) { p = []; for (i = OFF[77]; i < TOTAL; i++) p.push(i); }
    return p.filter(function (x) { return x + span < TOTAL && SA(x)[0] === SA(x + span)[0]; });
  }
  function atext(x) { var p = SA(x); return Q[p[0] - 1][p[1] - 1]; }
  var QZ = { k: 'next', ok: 0, n: 0 };
  function newQ() {
    var span = QZ.k === 'next' ? 1 : 2, pl = pool(span); if (!pl.length) { QZ.q = null; return; }
    var x = pl[rnd(pl.length)];
    if (QZ.k === 'next') {
      var s = SA(x)[0], opts = [x + 1], tries = 0;
      while (opts.length < 4 && tries++ < 200) { var y = OFF[s - 1] + rnd(OFF[s] - OFF[s - 1]); if (tries > 100) y = rnd(TOTAL); if (y !== x + 1 && y !== x && opts.indexOf(y) < 0 && atext(y) !== atext(x + 1)) opts.push(y); }
      QZ.q = { x: x, ans: x + 1, opts: shuffle(opts), pick: null };
    } else {
      QZ.q = { items: shuffle([x, x + 1, x + 2]), got: [], miss: 0 };
    }
  }
  function pgQuiz() {
    var h = header() + '<div class="rh">' + btn('→', 'back', 'ic') + '<div class="tt">' + (QZ.k === 'next' ? 'ما الآية اللي بعدها؟' : 'رتّب الآيات') + '</div><span class="sub">' + ar(QZ.ok) + ' / ' + ar(QZ.n) + '</span></div>';
    var q = QZ.q; if (!q) return h + '<div class="warn">مفيش آيات كفاية للأسئلة.</div>';
    if (QZ.k === 'next') {
      h += '<div class="qa">' + esc(atext(q.x)) + '</div><div class="sub" style="text-align:center">' + esc(lab(q.x)) + '</div>';
      h += q.opts.map(function (o) { var c = q.pick === null ? '' : (o === q.ans ? ' ok' : (o === q.pick ? ' no' : '')); return '<button class="opt' + c + '" data-a="pick:' + o + '"' + (q.pick !== null ? ' disabled' : '') + '>' + esc(atext(o)) + '</button>'; }).join('');
      if (q.pick !== null) h += '<div class="warn">' + (q.pick === q.ans ? 'أحسنت، إجابة صحيحة.' : 'غلط. الصح هو الأخضر.') + '</div><div class="row">' + btn('السؤال اللي بعده', 'qnext', 'pri') + '</div>';
    } else {
      h += '<p class="sub">دوس على الآيات بترتيبها الصحيح كما في المصحف.</p>';
      var sorted = q.items.slice().sort(function (a, b) { return a - b; });
      h += q.items.map(function (o) { var d = q.got.indexOf(o) >= 0; return '<button class="opt' + (d ? ' ok' : '') + '" data-a="ord:' + o + '"' + (d ? ' disabled' : '') + '>' + (d ? ar(q.got.indexOf(o) + 1) + '. ' : '') + esc(atext(o)) + '</button>'; }).join('');
      if (q.got.length === 3) h += '<div class="warn">' + (q.miss ? 'تمام، بس غلطت ' + ar(q.miss) + ' مرة.' : 'ممتاز، من غير أي غلط.') + '</div><div class="row">' + btn('السؤال اللي بعده', 'qnext', 'pri') + '</div>';
    }
    return h;
  }
  function pgSettings() {
    var s = D.set;
    return header() + installBox() + '<div class="card"><span class="lbl">المظهر</span>' + chips([[0, 'فاتح'], [1, 'ليلي']], s.night ? 1 : 0, 'theme', 'sm') +
      '<span class="lbl">حجم خط المصحف</span><div class="row">' + btn('−', 'fs:-2', 'sm') + '<span>' + ar(s.fs) + '</span>' + btn('+', 'fs:2', 'sm') + '</div>' +
      '<span class="lbl">القارئ</span><select data-sel="rec">' + RECS.map(function (r) { return '<option value="' + r[0] + '"' + (r[0] === s.rec ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>' +
      '<span class="lbl">السرعة</span>' + chips([0.75, 1, 1.25, 1.5].map(function (v) { return [v, ar(v)]; }), s.speed, 'speed') +
      '<span class="lbl">تكرار الآية</span>' + chips([[1, '١'], [3, '٣'], [5, '٥'], [0, '∞']], s.rep, 'rep') +
      '<span class="lbl">بعد الآية</span>' + chips([[1, 'كمّل للي بعدها'], [0, 'وقّف']], s.auto ? 1 : 0, 'autoset') + '</div>' +
      '<div class="card"><b>نسخة احتياطية</b><div class="sub">تقدمك محفوظ في المتصفح على الموبايل ده بس. تقدر تنزّل نسخة وترجّعها لو غيّرت الموبايل.</div><div class="row">' + btn('نزّل نسخة', 'export', 'gold') + '<label class="btn">رجّع نسخة<input type="file" id="imp" accept="application/json" style="display:none"></label></div></div>' +
      '<div class="card"><b>جاي في المراحل الجاية</b><div class="sub">معاني الكلمات، تفاسير تانية من مصادر مرخّصة، النسخة الإنجليزية، تحميل الصوت للاستماع بدون نت، لوحة إدارة المحتوى.</div></div>' + srcBlock();
  }
  function render() {
    if (!Q) return;
    var h = location.hash.replace(/^#\/?/, '').split('/'), p = h[0] || '';
    S.route = p; if (p !== 's' && p !== 'j' && p !== 'h' && p !== 'p') S.r = null;
    closeSheet(); clearTimeout(render.t);
    if (p === 's' || p === 'j' || p === 'h' || p === 'p') {
      var n = +h[1], f = h[2] !== undefined ? +h[2] : undefined;
      if (!(n >= 1 && n <= MAXN[p])) { location.hash = '#/'; return; }
      S.level = S.level; renderReader(p, n, f); if (f === undefined && S.cur >= 0) mark(-1, S.cur);
    } else if (window.QKX && QKX.routes[p]) {
      main.innerHTML = QKX.page(p, h); window.scrollTo(0, p === 'az' && h[1] ? 0 : 0); QKX.after(p);
    } else {
      var html = p === 'search' ? pgSearch() : p === 'marks' ? pgMarks() : p === 'memo' ? pgMemo() : p === 'settings' ? pgSettings() : p === 'quiz' ? pgQuiz() : pgHome();
      main.innerHTML = html; window.scrollTo(0, 0);
      if (p === 'search') { var q = $('q'); q.addEventListener('input', function () { sq = q.value; clearTimeout(render.t); render.t = setTimeout(doSearch, 250); }); doSearch(); }
      if (p === 'settings') { var im = $('imp'); if (im) im.addEventListener('change', importFile); }
    }
    var tab = window.QKX && QKX.routes[p] ? QKX.nav(p) : (p === 'search' || p === 'marks' || p === 'settings') ? 'more' : (p === 'memo' || p === 'quiz') ? 'memo' : 'home';
    Array.prototype.forEach.call(document.querySelectorAll('.nav button'), function (b) { b.classList.toggle('on', b.getAttribute('data-nav') === tab); });
  }
  function softRender() { var y = scrollY; var q = document.activeElement && document.activeElement.id === 'q'; render2(); window.scrollTo(0, y); }
  function render2() { var p = S.route; if (p === 's' || p === 'j' || p === 'h' || p === 'p') return; render(); }
  function importFile() {
    var f = this.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { try { var d = JSON.parse(r.result); if (!d.mem || d.mem.length !== TOTAL) throw 0; D.mem = d.mem; D.bm = d.bm || []; D.fv = d.fv || []; D.log = d.log || {}; if (d.set) for (var k in d.set) D.set[k] = d.set[k]; save(); applyTheme(); toast('اتّرجّعت النسخة'); render(); } catch (e) { toast('الملف مش نسخة صحيحة'); } };
    r.readAsText(f);
  }
  function go(h) { location.hash = '#/' + h; }

  document.addEventListener('change', function (e) {
    var t = e.target; if (window.QKX && t.getAttribute && QKX.change(t)) return; if (t.getAttribute && t.getAttribute('data-sel') === 'rec') { D.set.rec = t.value; save(); if (S.cur >= 0) play(S.cur, 1); else renderPlayer(); }
  });
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.id === 'sheet') { closeSheet(); return; }
    var en = t.closest && t.closest('.end');
    if (en && S.r) { openSheet(+en.getAttribute('data-e')); return; }
    var ay = t.closest && t.closest('.ay');
    if (ay && S.r) { var x = +ay.getAttribute('data-g'); if (S.level) { S.shown[x] = !S.shown[x]; refresh(x); } else openSheet(x); return; }
    var el = t.closest && t.closest('[data-a]'); if (!el || el.disabled) return;
    var a = el.getAttribute('data-a'), i = a.indexOf(':'), c = i < 0 ? a : a.slice(0, i), v = i < 0 ? '' : a.slice(i + 1), x;
    if (window.QKX && QKX.click(c, v, el)) return;
    switch (c) {
      case 'home': if (history.length > 1) history.back(); else go(''); return;
      case 'back': if (history.length > 1) history.back(); else go('memo'); return;
      case 'go': go(v); return;
      case 'open': x = +v; var p = SA(x); go('s/' + p[0] + '/' + x); return;
      case 'tab': S.tab = v; render(); return;
      case 'nav': go(v); return;
      case 'resume': if (D.listen) { var q = SA(D.listen.g); go('s/' + q[0] + '/' + D.listen.g); setTimeout(function () { startAt(D.listen.g, OFF[q[0]]); }, 100); } return;
      case 'rplay': var first = null, els = document.querySelectorAll('.ay'); for (var k = 0; k < els.length; k++) if (els[k].getBoundingClientRect().bottom > 90) { first = +els[k].getAttribute('data-g'); break; } startAt(first === null ? S.r.a : first, S.r.b); return;
      case 'font': D.set.fs = D.set.fs >= 46 ? 24 : D.set.fs + 4; applyTheme(); save(); toast('حجم الخط ' + ar(D.set.fs)); return;
      case 'night': D.set.night = !D.set.night; applyTheme(); save(); if (S.r) { var ic = document.querySelector('[data-a=night]'); if (ic) ic.textContent = D.set.night ? '☀' : '☾'; } else render(); return;
      case 'theme': D.set.night = v === '1'; applyTheme(); save(); render(); return;
      case 'memo': S.level = S.level ? 0 : 3; S.shown = {}; var y = scrollY; renderReader(S.r.t, S.r.n, D.last && D.last.n === S.r.n ? D.last.g : undefined); window.scrollTo(0, y); return;
      case 'level': S.level = +v; S.shown = {}; y = scrollY; renderReader(S.r.t, S.r.n, undefined); window.scrollTo(0, y); return;
      case 'splay': closeSheet(); startAt(+v, S.r ? S.r.b : undefined); return;
      case 'smem': x = +v; setMem(x, D.mem[x] !== '1'); refresh(x); openSheet(x); return;
      case 'sbm': x = +v; toggleIn(D.bm, x); save(); refresh(x); openSheet(x); return;
      case 'sfv': x = +v; toggleIn(D.fv, x); save(); refresh(x); openSheet(x); return;
      case 'scopy': copyText(shareText(+v)).then(function (ok) { toast(ok ? 'اتنسخت' : 'مقدرتش أنسخ'); closeSheet(); }); return;
      case 'sshare': x = +v; if (navigator.share) { navigator.share({ text: shareText(x) }).catch(function () {}); } else window.open('https://wa.me/?text=' + encodeURIComponent(shareText(x)), '_blank', 'noopener'); return;
      case 'stafsir': x = +v; var tb = $('tf'); tb.innerHTML = '<p class="sub">جاري التحميل…</p>';
        loadTafsir().then(function (T) { tb.innerHTML = '<div class="card" style="max-height:34vh;overflow:auto"><b>التفسير الميسر</b><div style="line-height:1.9;margin-top:6px">' + esc(T[x]) + '</div><div class="sub" style="font-size:11px;margin-top:6px">التفسير الميسر، مجمع الملك فهد لطباعة المصحف الشريف، عبر tanzil.net. مصدر تفسيري موثوق لكنه مختصر، وهو ليس بديلًا عن كتب التفسير المطوّلة.</div></div>'; tb.scrollIntoView({ block: 'nearest' }); }).catch(function () { tb.innerHTML = '<p class="sub">مقدرتش أحمّل التفسير. اتأكد من النت.</p>'; }); return;
      case 'sclose': closeSheet(); return;
      case 'delbm': toggleIn(D.bm, +v); save(); render(); return;
      case 'delfv': toggleIn(D.fv, +v); save(); render(); return;
      case 'ptog': toggle(); return;
      case 'pstep': step(+v); return;
      case 'pstop': stopAll(); return;
      case 'pexp': S.pexp = !S.pexp; renderPlayer(); return;
      case 'speed': D.set.speed = +v; au.playbackRate = D.set.speed; au.defaultPlaybackRate = D.set.speed; save(); if (S.route === 'settings') render(); else renderPlayer(); return;
      case 'rep': D.set.rep = +v; save(); if (S.route === 'settings') render(); else renderPlayer(); return;
      case 'auto': D.set.auto = !D.set.auto; save(); renderPlayer(); return;
      case 'autoset': D.set.auto = v === '1'; save(); render(); return;
      case 'fs': D.set.fs = Math.max(20, Math.min(48, D.set.fs + +v)); applyTheme(); save(); render(); return;
      case 'goal': D.set.goal = +v; save(); render(); return;
      case 'nextmem': var nx = D.mem.lastIndexOf('1'); nx = nx < 0 ? 0 : nx + 1; while (nx < TOTAL && D.mem[nx] === '1') nx++; if (nx >= TOTAL) { toast('ما شاء الله، حفظت كل الآيات'); return; } var sp = SA(nx); S.level = 0; go('s/' + sp[0] + '/' + nx); return;
      case 'quiz': QZ = { k: v, ok: 0, n: 0 }; newQ(); go('quiz'); return;
      case 'pick': QZ.q.pick = +v; QZ.n++; if (+v === QZ.q.ans) QZ.ok++; render(); return;
      case 'qnext': newQ(); render(); return;
      case 'ord': var qq = QZ.q, nextExp = qq.items.slice().sort(function (a, b) { return a - b; })[qq.got.length]; if (+v === nextExp) { qq.got.push(+v); if (qq.got.length === 3) { QZ.n++; if (!qq.miss) QZ.ok++; } } else qq.miss++; render(); return;
      case 'install': if (S.installEvt) { S.installEvt.prompt(); S.installEvt.userChoice.then(function () { S.installEvt = null; render(); }); } return;
      case 'export': var blob = new Blob([JSON.stringify(D)], { type: 'application/json' }), aa = document.createElement('a'); aa.href = URL.createObjectURL(blob); aa.download = 'quran-kareem-backup.json'; document.body.appendChild(aa); aa.click(); aa.remove(); return;
    }
  });
  window.QK = { D: D, save: save, ar: ar, esc: esc, btn: btn, chips: chips, toast: toast, render: function () { render(); }, header: header, go: go };
  window.addEventListener('hashchange', render);
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.installEvt = e; if (!S.r) render(); });
  window.addEventListener('appinstalled', function () { S.installed = true; S.installEvt = null; });
  if (window.matchMedia && matchMedia('(display-mode: standalone)').matches) S.installed = true;

  function boot() {
    document.getElementById('app').innerHTML = '<div id="main"><p class="sub" style="padding:20px">جاري التحميل…</p></div>';
    main = $('main'); applyTheme();
  }
  boot();
  (function load(n) {
    return fetch('quran.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      if (!NAMES || !M || d.length !== 114) throw 0;
      Q = d; for (var i = 0; i < 114; i++) OFF.push(OFF[i] + Q[i].length);
      if (OFF[114] !== TOTAL) throw 0;
      render();
    }).catch(function (e) { if (n < 2) return new Promise(function (ok) { setTimeout(ok, 800); }).then(function () { return load(n + 1); }); throw e; });
  })(0).catch(function () { main.innerHTML = '<div class="warn">مقدرتش أحمّل نص القرآن. اتأكد من النت وافتح الصفحة تاني.</div>'; });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
