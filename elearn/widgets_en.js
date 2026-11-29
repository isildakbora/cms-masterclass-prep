/* CMS Masterclass e-learning set (English): interactive widgets (vanilla JS, no libraries).
   Interface: window.Widgets.mount(name, el); name ∈ signatures, curvature, met, mass, eventlab.
   Pure physics functions live under window.Widgets._phys (check_widgets_en.mjs tests them). */
(function () {
  'use strict';
  var WIN = typeof window !== 'undefined' ? window : {};
  var Widgets = WIN.Widgets || {};

  /* ===================== Fizik (SPEC: tek kaynak) ===================== */
  var B_FIELD = 3.8;          // T, solenoid içi
  var B_YOKE = -2.0;          // T, demir boyunduruktaki dönüş alanı (yaklaşık, ters yönlü)
  var M_E = 0.000511, M_MU = 0.1057, M_PI = 0.13957;
  var M_JPSI = 3.097, M_UPS = 9.460, M_W = 80.37, G_W = 2.085, M_Z = 91.19, G_Z = 2.50, M_H = 125.1;
  // Yarıçaplar (m), enine kesit, "ölçeğe yakın"
  var GEO = {
    pipe: 0.03, trk: 1.1, ecal: [1.29, 1.75], hcal: [1.77, 2.95], sol: [3.0, 3.3],
    yoke: [3.9, 7.4], stations: [4.15, 5.05, 6.05, 7.05], stTh: 0.3
  };

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gaussClip(rng, clip) {
    for (;;) {
      var g = Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
      if (Math.abs(g) <= clip) return g;
    }
  }
  function expo(rng, mean) { return -mean * Math.log(1 - rng()); }
  function bw(rng, m0, g, lo, hi) {
    for (;;) {
      var m = m0 + g / 2 * Math.tan(Math.PI * (rng() - 0.5));
      if (m >= lo && m <= hi) return m;
    }
  }
  /** Eğrilik yarıçapı (m): r = pT / (0,3·B), birim yüklü parçacık. */
  function radius(pt, B) { return pt / (0.3 * (B || B_FIELD)); }
  /** Yay boyunca L uzunluğunda kirişin sagittası; 2r < L ise null (iz dönüp durur). */
  function sagitta(r, L) { return 2 * r < L ? null : r - Math.sqrt(r * r - L * L / 4); }

  function p4FromPtEtaPhi(pt, eta, phi, m) {
    var px = pt * Math.cos(phi), py = pt * Math.sin(phi), pz = pt * Math.sinh(eta);
    return { E: Math.sqrt(px * px + py * py + pz * pz + m * m), px: px, py: py, pz: pz };
  }
  function sum4(list) {
    var s = { E: 0, px: 0, py: 0, pz: 0 };
    list.forEach(function (p) { s.E += p.E; s.px += p.px; s.py += p.py; s.pz += p.pz; });
    return s;
  }
  function mass4(p) { return Math.sqrt(Math.max(0, p.E * p.E - p.px * p.px - p.py * p.py - p.pz * p.pz)); }
  /** Genel değişmez kütle: M² = (ΣE)² − |Σp|² (dört-vektör listesi). */
  function invariantMass(list) { return mass4(sum4(list)); }
  /** Kütlesiz yaklaşım: M² ≈ 2 pT1 pT2 [cosh(η1−η2) − cos(φ1−φ2)] (φ radyan). */
  function massMassless2(a, b) {
    return Math.sqrt(Math.max(0, 2 * a.pt * b.pt * (Math.cosh(a.eta - b.eta) - Math.cos(a.phi - b.phi))));
  }
  /** p'yi, kütlesi M olan P'nin durgun çerçevesinden laboratuvara Lorentz-dönüştür. */
  function boost(p, P, M) {
    var g = P.E / M, bx = P.px / P.E, by = P.py / P.E, bz = P.pz / P.E;
    var bp = bx * p.px + by * p.py + bz * p.pz, g2 = g * g / (g + 1);
    var k = g2 * bp + g * p.E;
    return { E: g * (p.E + bp), px: p.px + k * bx, py: p.py + k * by, pz: p.pz + k * bz };
  }
  /** Durgun çerçevede izotrop iki-cisim bozunması (kesin). */
  function twoBody(rng, M, m1, m2) {
    var ps = Math.sqrt(Math.max(0, (M * M - (m1 + m2) * (m1 + m2)) * (M * M - (m1 - m2) * (m1 - m2)))) / (2 * M);
    var ct = 2 * rng() - 1, st = Math.sqrt(1 - ct * ct), ph = 2 * Math.PI * rng();
    var px = ps * st * Math.cos(ph), py = ps * st * Math.sin(ph), pz = ps * ct;
    return [{ E: Math.sqrt(ps * ps + m1 * m1), px: px, py: py, pz: pz },
            { E: Math.sqrt(ps * ps + m2 * m2), px: -px, py: -py, pz: -pz }];
  }
  function parentP4(M, pt, phi, y) {
    var mT = Math.sqrt(M * M + pt * pt);
    return { E: mT * Math.cosh(y), px: pt * Math.cos(phi), py: pt * Math.sin(phi), pz: mT * Math.sinh(y) };
  }
  function decay(rng, P, M, m1, m2) {
    var d = twoBody(rng, M, m1, m2);
    return [boost(d[0], P, M), boost(d[1], P, M)];
  }
  function lepMass(f) { return f === 'e' ? M_E : f === 'mu' ? M_MU : M_PI; }
  function mkLep(p4, type, q) {
    var pt = Math.hypot(p4.px, p4.py);
    return { type: type, q: q, pt: pt, eta: Math.asinh(p4.pz / pt), phi: Math.atan2(p4.py, p4.px),
             m: lepMass(type), p4: p4, ecal: type === 'e' ? p4.E : 0 };
  }
  function mkKin(type, q, pt, eta, phi) { return mkLep(p4FromPtEtaPhi(pt, eta, phi, lepMass(type)), type, q); }
  function inAcc(l, thr) { return l.pt >= thr && Math.abs(l.eta) < 2.4; }

  function genW(rng, flav, q) {
    var M = bw(rng, M_W, G_W, M_W - 12, M_W + 12), l, d;
    for (var k = 0; k < 2000; k++) {
      var P = parentP4(M, expo(rng, 8), 2 * Math.PI * rng(), (2 * rng() - 1) * 2.2);
      d = decay(rng, P, M, lepMass(flav), 0);
      l = mkLep(d[0], flav, q);
      if (inAcc(l, 20) && Math.hypot(d[1].px, d[1].py) > 20) break; // MET > 20 GeV: W ile düşük MET'li zoo ayırt edilebilsin
    }
    return { lep: l, nu: { pt: Math.hypot(d[1].px, d[1].py), phi: Math.atan2(d[1].py, d[1].px) }, M: M };
  }
  function genPair(rng, M, flav, o) {
    var a, b, m = lepMass(flav);
    for (var k = 0; k < 3000; k++) {
      var P = parentP4(M, (o.ptMin || 0) + expo(rng, o.ptMean), 2 * Math.PI * rng(), (2 * rng() - 1) * o.yMax);
      var d = decay(rng, P, M, m, m);
      a = mkLep(d[0], flav, 1); b = mkLep(d[1], flav, -1);
      if (inAcc(a, o.thr2) && inAcc(b, o.thr2) && Math.max(a.pt, b.pt) >= o.thr1) break;
    }
    return [a, b];
  }
  function gen4l(rng, kind, fixed) {
    var M, m1, m2;
    if (fixed) { M = fixed.M; m1 = fixed.m1; m2 = fixed.m2; }
    else if (kind === 'H') {
      M = M_H * (1 + 0.008 * gaussClip(rng, 2.5));
      m1 = bw(rng, M_Z, G_Z, 70, Math.min(106, M - 13));
      m2 = 12 + (M - m1 - 12.5) * Math.sqrt(rng());
    } else if (kind === 'ZZ') {
      do { M = 182 + expo(rng, 50); } while (M > 420);
      do { m1 = bw(rng, M_Z, G_Z, 76, 106); m2 = bw(rng, M_Z, G_Z, 76, 106); } while (m1 + m2 > M - 0.5);
    } else { // Z → 4ℓ
      M = bw(rng, M_Z, G_Z, 80, 102) * (1 + 0.015 * gaussClip(rng, 3));
      m1 = 35 + 0.8 * (M - 45) * rng();
      m2 = 4 + (M - m1 - 5) * rng();
    }
    var f1 = fixed ? fixed.f1 : (rng() < 0.5 ? 'e' : 'mu'), f2 = fixed ? fixed.f2 : (rng() < 0.5 ? 'e' : 'mu');
    var leps;
    for (var k = 0; k < 3000; k++) {
      var P = parentP4(M, expo(rng, 15), 2 * Math.PI * rng(), (2 * rng() - 1) * 1.8);
      var d = decay(rng, P, M, m1, m2);
      var a = decay(rng, d[0], m1, lepMass(f1), lepMass(f1)), b = decay(rng, d[1], m2, lepMass(f2), lepMass(f2));
      leps = [mkLep(a[0], f1, 1), mkLep(a[1], f1, -1), mkLep(b[0], f2, 1), mkLep(b[1], f2, -1)];
      var ok = leps.every(function (l) { return inAcc(l, l.type === 'e' ? 7 : 5); }) &&
               Math.max.apply(null, leps.map(function (l) { return l.pt; })) >= 20;
      if (ok) break;
    }
    return { leps: leps, M: M };
  }
  function fakeMet(rng, cap, mean) { return { pt: Math.min(expo(rng, mean || 5), cap || 18), phi: 2 * Math.PI * rng() - Math.PI }; }

  // Olay bileşimi (olasılık); toplam = 1
  var KINDS = [['Wenu', 0.24], ['Wmunu', 0.24], ['Zee', 0.125], ['Zmumu', 0.125], ['Jpsi', 0.05], ['Ups', 0.04],
               ['ZZ', 0.07], ['H', 0.03], ['Z4l', 0.03], ['zoo-emu', 0.02], ['zoo-noecal', 0.015], ['zoo-single', 0.015]];
  var WPLUS_FRAC = 1.4 / 2.4; // W+ : W− = 1,4 : 1
  function pickKind(rng) {
    var u = rng(), c = 0;
    for (var i = 0; i < KINDS.length; i++) { c += KINDS[i][1]; if (u < c) return KINDS[i][0]; }
    return KINDS[0][0];
  }
  function finalOf4(leps) {
    var ne = leps.filter(function (l) { return l.type === 'e'; }).length;
    return ne === 4 ? '4e' : ne === 0 ? '4mu' : '2e2mu';
  }
  function genEvent(rng, kind) {
    var ev = { kind: kind, objs: [], met: null, nu: null, truth: null };
    var flav, q, w, leps, M;
    function sig(l) { l.sig = true; ev.objs.push(l); return l; }
    if (kind === 'Wenu' || kind === 'Wmunu' || kind === 'zoo-emu' || kind === 'zoo-noecal') {
      flav = kind === 'Wenu' ? 'e' : kind === 'Wmunu' || kind === 'zoo-noecal' ? 'mu' : (rng() < 0.5 ? 'e' : 'mu');
      q = rng() < WPLUS_FRAC ? 1 : -1;
      w = genW(rng, flav, q);
      sig(w.lep);
      ev.nu = w.nu; ev.met = { pt: w.nu.pt, phi: w.nu.phi };
      ev.truth = { final: flav === 'e' ? 'enu' : 'munu', primary: q > 0 ? 'W+' : 'W-', mass: null, label: 'W' };
      if (kind === 'zoo-emu') {
        var ex = mkKin(flav === 'e' ? 'mu' : 'e', rng() < 0.5 ? 1 : -1, 5 + 7 * rng(), (2 * rng() - 1) * 2, 2 * Math.PI * rng() - Math.PI);
        ex.extra = true; ev.objs.push(ex);
      } else if (kind === 'zoo-noecal') {
        var ne = mkKin('e', rng() < 0.5 ? 1 : -1, 4 + 11 * rng(), (2 * rng() - 1) * 2, 2 * Math.PI * rng() - Math.PI);
        ne.ecal = 0; ne.noEcal = true; ne.extra = true; ev.objs.push(ne);
      }
    } else if (kind === 'Zee' || kind === 'Zmumu' || kind === 'Jpsi' || kind === 'Ups') {
      flav = kind === 'Zee' ? 'e' : 'mu';
      if (kind === 'Jpsi') { M = M_JPSI * (1 + 0.01 * gaussClip(rng, 3)); leps = genPair(rng, M, flav, { ptMin: 8, ptMean: 8, yMax: 2.0, thr1: 4, thr2: 3 }); }
      else if (kind === 'Ups') { M = M_UPS * (1 + 0.01 * gaussClip(rng, 3)); leps = genPair(rng, M, flav, { ptMin: 6, ptMean: 10, yMax: 2.0, thr1: 4, thr2: 3 }); }
      else { M = bw(rng, M_Z, G_Z, 76, 106) * (1 + 0.02 * gaussClip(rng, 3)); leps = genPair(rng, M, flav, { ptMean: 8, yMax: 2.2, thr1: 20, thr2: 10 }); }
      leps.forEach(sig);
      ev.met = fakeMet(rng);
      ev.truth = { final: flav === 'e' ? 'ee' : 'mumu', primary: 'NP', mass: M,
                   label: kind === 'Jpsi' ? 'J/ψ' : kind === 'Ups' ? 'Υ' : 'Z' };
    } else if (kind === 'H' || kind === 'ZZ' || kind === 'Z4l') {
      var g = gen4l(rng, kind);
      g.leps.forEach(sig);
      ev.met = fakeMet(rng);
      ev.truth = { final: finalOf4(g.leps), primary: 'NP', mass: g.M,
                   label: kind === 'H' ? 'a Higgs boson (H → ZZ* → 4ℓ)' : kind === 'ZZ' ? 'two real Z bosons (ZZ pair)' : 'Z → 4ℓ' };
    } else { // zoo-single
      flav = rng() < 0.5 ? 'e' : 'mu';
      sig(mkKin(flav, rng() < 0.5 ? 1 : -1, 20 + 15 * rng(), (2 * rng() - 1) * 2, 2 * Math.PI * rng() - Math.PI));
      ev.met = fakeMet(rng, 8, 3);
      ev.truth = { final: 'zoo', primary: 'zoo', mass: null, label: 'zoo' };
    }
    if (rng() < 0.5) { // yumuşak yüklü hadron izleri (arka plan)
      var n = 1 + Math.floor(rng() * 3);
      for (var i = 0; i < n; i++) {
        ev.objs.push(mkKin('had', rng() < 0.5 ? 1 : -1, 0.5 * Math.pow(6, rng()), (2 * rng() - 1) * 2, 2 * Math.PI * rng() - Math.PI));
      }
    }
    ev.objs.sort(function (a, b) { return b.pt - a.pt; });
    return ev;
  }
  var EVENTS_PER_FILE = 40;
  function genFile(n) {
    var rng = mulberry32(((n * 2654435761) >>> 0) ^ 0x5bd1e995);
    var out = [];
    for (var i = 0; i < EVENTS_PER_FILE; i++) { var ev = genEvent(rng, pickKind(rng)); ev.id = i + 1; out.push(ev); }
    return out;
  }

  /** Yüklü izin enine düzlemdeki yolu (m). Pozitif yük + B ekrandan dışarı → saat yönünde.
      Her adım kesin bir çember kirişi: tek alan bölgesinde noktalar tam çember üzerindedir.
      opt.exag: eğrilik büyütme çarpanı (yalnız iz sürücü içinde); opt.minR: büyütülmüş yarıçap alt sınırı;
      opt.yoke: solenoid dışında ters alan (müonlar). */
  function trackPath(pt, q, phi0, rEnd, opt) {
    opt = opt || {};
    var exag = opt.exag || 1, minR = opt.minR || 0;
    var pts = [[0, 0]], x = 0, y = 0, a = phi0, s = 0;
    for (var i = 0; i < 20000; i++) {
      var r = Math.hypot(x, y);
      var B = (opt.yoke && r >= GEO.sol[0]) ? B_YOKE : B_FIELD;
      var R = radius(pt, Math.abs(B));
      if (exag > 1 && r < GEO.trk) R = Math.max(R / exag, Math.min(R, minR));
      var sgn = q * B > 0 ? -1 : 1;
      var ds = Math.min(0.01, R * 0.05), dth = ds / R;
      var c = 2 * R * Math.sin(dth / 2), am = a + sgn * dth / 2;
      var nx = x + c * Math.cos(am), ny = y + c * Math.sin(am);
      a += sgn * dth; s += ds;
      if (Math.hypot(nx, ny) >= rEnd) {
        var dx = nx - x, dy = ny - y, A = dx * dx + dy * dy, Bq = 2 * (x * dx + y * dy), C = x * x + y * y - rEnd * rEnd;
        var t = (-Bq + Math.sqrt(Math.max(0, Bq * Bq - 4 * A * C))) / (2 * A);
        pts.push([x + t * dx, y + t * dy]);
        break;
      }
      x = nx; y = ny; pts.push([x, y]);
      if (r < GEO.trk && s >= 2 * Math.PI * R) break; // iz sürücü içinde dönüp duran iz: bir tur yeter
    }
    return pts;
  }

  /* ===================== Ortak arayüz yardımcıları ===================== */
  var uid = 0;
  var redrawers = [];
  function tok(el, name, fb) {
    var v = getComputedStyle(el).getPropertyValue(name).trim();
    return v || fb;
  }
  function colors(el) {
    return {
      bg: tok(el, '--bg', '#ffffff'), surface: tok(el, '--surface', '#ffffff'), fg: tok(el, '--fg', '#111111'),
      muted: tok(el, '--muted', '#666666'), line: tok(el, '--line', '#cccccc'), accent: tok(el, '--accent', '#2563eb'),
      good: tok(el, '--good', '#15803d'), bad: tok(el, '--bad', '#b91c1c'), warn: tok(el, '--warn', '#b45309'),
      e: tok(el, '--trk-e', '#3ddc84'), mu: tok(el, '--trk-mu', '#ff4d4d'), had: tok(el, '--trk-had', '#d6c56b'),
      met: tok(el, '--met', '#e05ae0'), ecal: tok(el, '--ecal', '#5ec8f2'), hcal: tok(el, '--hcal', '#e3b341'),
      much: tok(el, '--muon-ch', '#ff4d4d'), sol: tok(el, '--solenoid', '#9aa0aa'), disp: tok(el, '--display-bg', '#0b0f1a'),
      font: tok(el, '--font-body', 'system-ui, sans-serif'), mono: tok(el, '--font-mono', 'ui-monospace, monospace')
    };
  }
  function font(C, px, w) { return (w || '') + ' ' + px + 'px ' + C.font; }
  function fitCanvas(cv, w, h) {
    var d = WIN.devicePixelRatio || 1;
    cv.style.height = h + 'px';
    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    var c = cv.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0);
    return c;
  }
  function reducedMotion() { return !!(WIN.matchMedia && WIN.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function fmt(x, d) {
    if (x == null || !isFinite(x)) return '—';
    var s = Math.abs(x).toFixed(d);
    var neg = x < 0 && Number(s) !== 0;
    return (neg ? '−' : '') + s;
  }
  function fmtA(x) { var a = Math.abs(x); return fmt(x, a >= 100 ? 1 : a >= 10 ? 2 : 3); }
  function parseNum(s) {
    s = String(s).trim().replace(',', '.').replace('−', '-');
    return s === '' ? NaN : Number(s);
  }
  function deg(r) { return r * 180 / Math.PI; }
  function rad(d) { return d * Math.PI / 180; }
  function onWidth(el, fn) {
    var last = -1, raf = 0;
    function check() {
      raf = 0;
      var w = el.clientWidth;
      if (w > 0 && w !== last) { last = w; fn(); }
    }
    if (WIN.ResizeObserver) new ResizeObserver(function () { if (!raf) raf = requestAnimationFrame(check); }).observe(el);
    else WIN.addEventListener('resize', check);
    redrawers.push(fn);
    check();
  }
  function arrow(ctx, x0, y0, x1, y1, color, lw, head) {
    var a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), h = Math.min(head || 10, L * 0.5);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - h * 0.7 * Math.cos(a), y1 - h * 0.7 * Math.sin(a)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - h * Math.cos(a - 0.4), y1 - h * Math.sin(a - 0.4));
    ctx.lineTo(x1 - h * Math.cos(a + 0.4), y1 - h * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fill();
  }
  function poly(ctx, sp) { ctx.beginPath(); sp.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); }
  /** Metni ok ucunun dışına, tuval sınırları içinde kalacak biçimde yaz. */
  function tipLabel(ctx, text, x, y, cx, cy, w, h) {
    var tw = ctx.measureText(text).width;
    var lx = x < cx ? x - 8 - tw : x + 8, ly = y < cy ? y - 6 : y + 14;
    ctx.textAlign = 'left';
    ctx.fillText(text, Math.max(4, Math.min(w - tw - 4, lx)), Math.max(12, Math.min(h - 4, ly)));
  }
  /** Alt indisli tuval etiketi (ör. p ve alçaltılmış x); alt çizgi yazmaz. */
  function subText(ctx, C, b, s, x, y, px) {
    ctx.font = font(C, px); ctx.fillText(b, x, y);
    var bw = ctx.measureText(b).width;
    ctx.font = font(C, Math.round(px * 0.75)); ctx.fillText(s, x + bw + 0.5, y + 3);
    ctx.font = font(C, px);
  }
  function q$(el, k) { return el.querySelector('[data-k="' + k + '"]'); }

  var STYLE = [
    '.wg{font-family:var(--font-body,system-ui,sans-serif);color:var(--fg,#111);line-height:1.45}',
    '.wg canvas{display:block;width:100%;border-radius:8px;background:var(--display-bg,#0b0f1a)}',
    '.wg canvas.wg-plain{background:var(--surface,#fff);border:1px solid var(--line,#ccc)}',
    '.wg canvas.wg-touch{touch-action:none;cursor:pointer}',
    '.wg-row{display:flex;flex-wrap:wrap;gap:.45rem .6rem;align-items:center;margin:.55rem 0}',
    '.wg button{font:inherit;font-size:.92em;padding:.4rem .7rem;min-height:2.25rem;border:1px solid var(--line,#ccc);background:var(--surface,#fff);color:var(--fg,#111);border-radius:6px;cursor:pointer}',
    '.wg button[aria-pressed=true],.wg button.wg-primary{background:var(--accent,#2563eb);color:var(--accent-fg,#fff);border-color:var(--accent,#2563eb)}',
    '.wg button:disabled{opacity:.5;cursor:default}',
    '.wg :focus-visible{outline:2px solid var(--accent,#2563eb);outline-offset:2px}',
    '.wg input[type=text],.wg input[type=number],.wg select{font:inherit;font-size:.95em;padding:.3rem .4rem;min-height:2.1rem;border:1px solid var(--line,#ccc);border-radius:6px;background:var(--surface,#fff);color:var(--fg,#111);max-width:100%}',
    '.wg input[type=range]{width:100%;accent-color:var(--accent,#2563eb)}',
    '.wg label{display:inline-flex;align-items:center;gap:.35rem;flex-wrap:wrap}',
    '.wg fieldset{border:1px solid var(--line,#ccc);border-radius:6px;padding:.2rem .6rem;margin:0;display:flex;gap:.8rem;flex-wrap:wrap}',
    '.wg legend{font-size:.9em;color:var(--muted,#666)}',
    '.wg-cap{margin:.55rem 0}',
    '.wg-note{color:var(--muted,#666);font-size:.88em;margin:.35rem 0}',
    '.wg-sub{font-weight:600;margin:.9rem 0 .3rem}',
    '.wg-scroll{overflow-x:auto;max-width:100%}',
    '.wg table{border-collapse:collapse;font-size:.88em;width:100%}',
    '.wg th,.wg td{border-bottom:1px solid var(--line,#ccc);padding:.25rem .4rem;text-align:left;white-space:nowrap}',
    '.wg td.n,.wg th.n{text-align:right;font-family:var(--font-mono,ui-monospace,monospace);font-variant-numeric:tabular-nums}',
    '.wg .wg-mono{font-family:var(--font-mono,ui-monospace,monospace)}',
    '.wg-out{background:var(--surface-2,#f3f4f6);border-radius:6px;padding:.5rem .7rem;margin:.5rem 0}',
    '.wg-fb{border-left:4px solid var(--line,#ccc);padding:.35rem .6rem;margin:.5rem 0;min-height:1.5em}',
    '.wg-fb.good{border-color:var(--good,#15803d)}.wg-fb.bad{border-color:var(--bad,#b91c1c)}.wg-fb.warn{border-color:var(--warn,#b45309)}',
    '.wg-split{display:flex;flex-wrap:wrap;gap:1rem}.wg-split>*{flex:1 1 320px;min-width:0}',
    '.wg-score{font-weight:600}',
    '.wg input.wg-num{width:4.4em}'
  ].join('\n');
  function injectStyle() {
    if (document.getElementById('wg-style')) return;
    var s = document.createElement('style'); s.id = 'wg-style'; s.textContent = STYLE;
    document.head.appendChild(s);
  }
  function watchTheme() {
    function all() { redrawers.forEach(function (f) { try { f(); } catch (e) { /* bileşen kaldırılmış olabilir */ } }); }
    if (WIN.matchMedia) {
      var mq = WIN.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', all);
    }
    if (WIN.MutationObserver) new MutationObserver(all).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }

  /* ===================== 1. signatures ===================== */
  var SIG = {
    photon: { label: 'Photon', cap: 'The photon is neutral. An unconverted photon leaves no track in the tracker; in the lead-tungstate crystals of the ECAL it starts an electromagnetic shower and deposits almost all of its energy there. No track + ECAL deposit = unconverted photon. A photon that converts in the tracker material leaves two tracks (e⁺e⁻) starting inside the tracker.' },
    electron: { label: 'Electron', cap: 'The electron is charged: it usually leaves a track from the collision point that bends in the magnetic field, matched to an electromagnetic shower in the ECAL where it stops. Track from the collision point + matched ECAL deposit = electron.' },
    muon: { label: 'Muon', cap: 'The muon is charged and about 200 times heavier than the electron. It does not start a shower and passes through the calorimeters leaving only a small amount of energy. Outside the solenoid it bends the other way, in the opposite-direction field of the iron return yoke. Muons usually lose relatively little energy in the calorimeters and reach the outer muon chambers; most hadrons deposit their energy earlier, although some penetrate farther.' },
    pion: { label: 'Charged hadron (pion)', cap: 'A charged pion leaves a track in the tracker, mostly passes through the ECAL, and starts a hadronic shower in the HCAL through the strong interaction. Track + HCAL deposit = charged hadron.' },
    neutron: { label: 'Neutral hadron (neutron)', cap: 'The neutron is neutral and leaves no track. It mostly passes through the ECAL and stops in the HCAL in a hadronic shower. No track + HCAL deposit = neutral hadron.' },
    neutrino: { label: 'Neutrino', cap: 'The neutrino has no electric or colour charge, and its weak interactions are so rare that it almost always leaves the detector without a signal in any layer. Its presence is inferred only from the imbalance in transverse momentum: the missing transverse momentum, whose magnitude is called MET.' }
  };
  var SIG_ORDER = ['photon', 'electron', 'muon', 'pion', 'neutron', 'neutrino'];
  var SIG_DIR = { photon: 4, electron: -5, muon: -9, pion: 9, neutron: 3, neutrino: 2 };
  var SIG_DIR_ALL = { photon: 15, electron: -15, muon: -21, pion: 11, neutron: 4, neutrino: 19 };

  var SHOWER_L = 0.6;  // path length (m) over which a shower grows to full size
  function sigRoute(k, dirDeg, C) {
    var ph = rad(dirDeg), segs = [], blobs = [];
    function straight(r0, r1) { return [[r0 * Math.cos(ph), r0 * Math.sin(ph)], [r1 * Math.cos(ph), r1 * Math.sin(ph)]]; }
    function endAng(pts) { var p = pts[pts.length - 1]; return Math.atan2(p[1], p[0]); }
    if (k === 'photon') {
      segs.push({ pts: straight(0, 1.29), style: 'dot', color: C.muted });
      blobs.push({ kind: 'shower', r0: 1.29, r1: 1.68, ang: ph, w: 0.1, color: C.ecal });
    } else if (k === 'electron') {
      var pe = trackPath(4, -1, ph, 1.29);
      segs.push({ pts: pe, style: 'solid', color: C.e });
      blobs.push({ kind: 'shower', r0: 1.29, r1: 1.68, ang: endAng(pe), w: 0.1, color: C.ecal });
    } else if (k === 'muon') {
      var pm = trackPath(10, -1, ph, 7.4, { yoke: true });
      segs.push({ pts: pm, style: 'solid', color: C.mu });
      [1.5, 2.35].forEach(function (r) { blobs.push({ kind: 'mip', r0: r, ang: angAt(pm, r), color: r < 1.76 ? C.ecal : C.hcal }); });
      GEO.stations.forEach(function (r) { blobs.push({ kind: 'box', r0: r, ang: angAt(pm, r), color: C.much }); });
    } else if (k === 'pion') {
      var pp = trackPath(3, 1, ph, 1.1), last = pp[pp.length - 1], prev = pp[pp.length - 2];
      var da = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
      segs.push({ pts: pp, style: 'solid', color: C.had });
      var ext = [last], L = 0;
      while (Math.hypot(ext[ext.length - 1][0], ext[ext.length - 1][1]) < 1.85 && L < 3) {
        L += 0.05; ext.push([last[0] + L * Math.cos(da), last[1] + L * Math.sin(da)]);
      }
      segs.push({ pts: ext, style: 'dot', color: C.muted });
      var pe2 = ext[ext.length - 1];
      blobs.push({ kind: 'shower', r0: 1.85, r1: 2.8, ang: Math.atan2(pe2[1], pe2[0]), w: 0.32, color: C.hcal });
    } else if (k === 'neutron') {
      segs.push({ pts: straight(0, 1.85), style: 'dot', color: C.muted });
      blobs.push({ kind: 'shower', r0: 1.85, r1: 2.8, ang: ph, w: 0.32, color: C.hcal });
    } else if (k === 'neutrino') {
      segs.push({ pts: straight(0, 7.5), style: 'dash', color: C.met, tag: 'invisible' });
    }
    // kümülatif uzunluk
    var L0 = 0;
    segs.forEach(function (s) {
      s.L0 = L0; s.cum = [0];
      for (var i = 1; i < s.pts.length; i++) s.cum.push(s.cum[i - 1] + Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]));
      L0 += s.cum[s.cum.length - 1];
    });
    blobs.forEach(function (b) { b.at = lenAtRadius(segs, b.r0); });
    var Lend = blobs.reduce(function (m, b) { return Math.max(m, b.at + (b.kind === 'shower' ? SHOWER_L : 0)); }, L0);
    return { segs: segs, blobs: blobs, L: Lend };
  }
  function angAt(pts, r) {
    for (var i = 0; i < pts.length; i++) if (Math.hypot(pts[i][0], pts[i][1]) >= r) return Math.atan2(pts[i][1], pts[i][0]);
    var p = pts[pts.length - 1]; return Math.atan2(p[1], p[0]);
  }
  function lenAtRadius(segs, r) {
    for (var j = 0; j < segs.length; j++) {
      var s = segs[j];
      for (var i = 0; i < s.pts.length; i++) if (Math.hypot(s.pts[i][0], s.pts[i][1]) >= r - 1e-6) return s.L0 + s.cum[i];
    }
    var l = segs[segs.length - 1]; return l.L0 + l.cum[l.cum.length - 1];
  }

  function mountSignatures(el) {
    var btns = SIG_ORDER.map(function (k) { return '<button type="button" data-p="' + k + '" aria-pressed="false">' + SIG[k].label + '</button>'; }).join('');
    el.innerHTML = '<div class="wg-row" role="group" aria-label="Select a particle">' + btns +
      '<button type="button" data-p="all" aria-pressed="false">All</button></div>' +
      '<canvas data-k="cv" role="img" aria-label="A slice of the transverse cross-section of the CMS detector: from the inside out, the beam pipe, tracker, ECAL, HCAL, solenoid, iron return yoke and muon chambers. The track of the selected particle and the signals it leaves are drawn."></canvas>' +
      '<p class="wg-cap" data-k="cap" aria-live="polite">Pick a particle to see where it leaves a signal in the detector as it travels out from the collision point.</p>' +
      '<p class="wg-note">A ±22° slice of the transverse (r–φ) cross-section; radii are roughly to scale. Tracks are drawn with their true curvature at B = 3.8 T (e: 4 GeV, π: 3 GeV, μ: 10 GeV). In a uniform field along the beam a charged particle generally follows a helix; this transverse view shows its projection, a circular arc whose radius gives p<sub>T</sub> for a fixed field and charge.</p>';
    var cv = q$(el, 'cv'), cap = q$(el, 'cap');
    var sel = null, prog = 1, raf = 0;
    var TH = rad(22);

    function draw() {
      var C = colors(el), w = cv.clientWidth;
      if (!w) return;
      var x0 = 14, s = (w - x0 - 10) / 7.5, half = 7.5 * s * Math.sin(TH);
      var top = 22, y0 = top + half, labTop = y0 + half + 10;
      var h = Math.round(labTop + 3 * 14 + 6);
      var ctx = fitCanvas(cv, w, h);
      ctx.fillStyle = C.disp; ctx.fillRect(0, 0, w, h);
      function S(p) { return [x0 + p[0] * s, y0 - p[1] * s]; }
      function band(r0, r1, color, alpha, stroke) {
        ctx.beginPath(); ctx.arc(x0, y0, r1 * s, -TH, TH); ctx.arc(x0, y0, Math.max(r0 * s, 0.1), TH, -TH, true); ctx.closePath();
        ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fill();
        if (stroke) { ctx.globalAlpha = Math.min(1, alpha * 2.2); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
      band(0, GEO.trk, C.sol, 0.12);
      ctx.strokeStyle = C.sol; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.7;
      [0.04, 0.07, 0.11, 0.16, 0.25, 0.33, 0.43, 0.52, 0.61, 0.7, 0.8, 0.9, 1.0, 1.08].forEach(function (r) {
        ctx.beginPath(); ctx.arc(x0, y0, r * s, -TH, TH); ctx.stroke();
      });
      ctx.globalAlpha = 1;
      band(GEO.ecal[0], GEO.ecal[1], C.ecal, 0.3, true);
      band(GEO.hcal[0], GEO.hcal[1], C.hcal, 0.22, true);
      band(GEO.sol[0], GEO.sol[1], C.sol, 0.7);
      band(GEO.yoke[0], GEO.yoke[1], C.sol, 0.16);
      GEO.stations.forEach(function (r) { band(r - GEO.stTh / 2, r + GEO.stTh / 2, C.much, 0.18, true); });
      ctx.beginPath(); ctx.arc(x0, y0, Math.max(2.5, GEO.pipe * s), 0, 2 * Math.PI); ctx.fillStyle = C.sol; ctx.fill();
      // yarıçap ölçeği (üst kenar)
      ctx.font = font(C, 10); ctx.fillStyle = C.sol; ctx.strokeStyle = C.sol; ctx.textAlign = 'center';
      [1, 3, 5, 7].forEach(function (r) {
        var p = S([r * Math.cos(TH), r * Math.sin(TH)]);
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - 4); ctx.stroke();
        ctx.fillText(r + ' m', p[0], p[1] - 7);
      });
      // katman etiketleri (açgözlü satır yerleşimi)
      var labs = [['Beam pipe', 0], ['Tracker', 0.55], ['ECAL', 1.52], ['HCAL', 2.36], ['Solenoid', 3.15], ['Iron return yoke + muon chambers', 5.6]];
      ctx.font = font(C, 11); ctx.textAlign = 'left';
      var rowsEnd = [-1e9, -1e9, -1e9];
      labs.forEach(function (lb) {
        var p = S([lb[1] * Math.cos(TH), -lb[1] * Math.sin(TH)]), tw = ctx.measureText(lb[0]).width;
        var lx = Math.max(2, Math.min(w - tw - 2, p[0] - tw / 2)), row = 0;
        while (row < 2 && lx < rowsEnd[row] + 6) row++;
        rowsEnd[row] = lx + tw;
        var ly = labTop + row * 14 + 8;
        ctx.strokeStyle = C.sol; ctx.globalAlpha = 0.6; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], ly - 9); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#e8eaf0'; ctx.fillText(lb[0], lx, ly);
      });
      if (!sel) return;
      var keys = sel === 'all' ? SIG_ORDER : [sel];
      var routes = keys.map(function (k) { return sigRoute(k, (sel === 'all' ? SIG_DIR_ALL : SIG_DIR)[k], C); });
      var Lmax = Math.max.apply(null, routes.map(function (r) { return r.L; }));
      var Ld = prog * Lmax;
      routes.forEach(function (rt) {
        rt.segs.forEach(function (sg) {
          var lim = Ld - sg.L0;
          if (lim <= 0) return;
          var sp = [];
          for (var i = 0; i < sg.pts.length; i++) {
            if (sg.cum[i] <= lim) sp.push(S(sg.pts[i]));
            else {
              var f = (lim - sg.cum[i - 1]) / (sg.cum[i] - sg.cum[i - 1]);
              sp.push(S([sg.pts[i - 1][0] + f * (sg.pts[i][0] - sg.pts[i - 1][0]), sg.pts[i - 1][1] + f * (sg.pts[i][1] - sg.pts[i - 1][1])]));
              break;
            }
          }
          ctx.setLineDash(sg.style === 'dot' ? [2, 4] : sg.style === 'dash' ? [7, 5] : []);
          ctx.strokeStyle = sg.color; ctx.lineWidth = sg.style === 'solid' ? 2.5 : 1.8;
          poly(ctx, sp); ctx.stroke(); ctx.setLineDash([]);
          if (sg.tag && lim > sg.cum[sg.cum.length - 1] * 0.7) {
            var tp = S([5.3 * Math.cos(Math.atan2(sg.pts[1][1], sg.pts[1][0])), 5.3 * Math.sin(Math.atan2(sg.pts[1][1], sg.pts[1][0]))]);
            ctx.font = font(C, 12, 'italic'); ctx.fillStyle = sg.color; ctx.textAlign = 'center';
            ctx.fillText(sg.tag, tp[0], tp[1] - 7);
          }
        });
        rt.blobs.forEach(function (b) {
          if (Ld < b.at) return;
          var g = b.kind === 'shower' ? Math.min(1, (Ld - b.at) / SHOWER_L) : 1;
          ctx.fillStyle = b.color; ctx.strokeStyle = b.color;
          if (b.kind === 'shower') {
            var r1 = b.r0 + (b.r1 - b.r0) * g, c = Math.cos(b.ang), sn = Math.sin(b.ang), hw = b.w * g;
            var A = S([b.r0 * c, b.r0 * sn]), B1 = S([r1 * c - hw * sn, r1 * sn + hw * c]), B2 = S([r1 * c + hw * sn, r1 * sn - hw * c]);
            ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B1[0], B1[1]); ctx.lineTo(B2[0], B2[1]); ctx.closePath(); ctx.fill();
            ctx.globalAlpha = 1; ctx.lineWidth = 1;
            for (var j = -2; j <= 2; j++) {
              var e = S([r1 * c - hw * sn * j / 2.5, r1 * sn + hw * c * j / 2.5]);
              ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
            }
          } else if (b.kind === 'mip') {
            var m = S([b.r0 * Math.cos(b.ang), b.r0 * Math.sin(b.ang)]);
            ctx.beginPath(); ctx.arc(m[0], m[1], 2.5, 0, 2 * Math.PI); ctx.fill();
          } else {
            var bc = S([b.r0 * Math.cos(b.ang), b.r0 * Math.sin(b.ang)]);
            ctx.save(); ctx.translate(bc[0], bc[1]); ctx.rotate(-b.ang);
            ctx.globalAlpha = 0.35; ctx.fillRect(-GEO.stTh / 2 * s, -0.45 * s, GEO.stTh * s, 0.9 * s);
            ctx.globalAlpha = 1; ctx.lineWidth = 2; ctx.strokeRect(-GEO.stTh / 2 * s, -0.45 * s, GEO.stTh * s, 0.9 * s);
            ctx.restore();
          }
          ctx.globalAlpha = 1;
        });
      });
    }
    function play(k) {
      sel = k;
      el.querySelectorAll('button[data-p]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.p === k)); });
      cap.textContent = k === 'all'
        ? 'All together: charged particles leave tracks in the tracker; electrons and (unconverted) photons stop in the ECAL, most hadrons in the HCAL; the muon usually passes through every layer and leaves tracks in the muon chambers; the neutrino leaves no trace at all.'
        : SIG[k].cap;
      cancelAnimationFrame(raf);
      if (reducedMotion()) { prog = 1; draw(); return; }
      var t0 = performance.now(), dur = k === 'all' ? 2600 : 1800;
      (function step(t) {
        prog = Math.min(1, (t - t0) / dur);
        draw();
        if (prog < 1) raf = requestAnimationFrame(step);
      })(t0);
    }
    el.querySelectorAll('button[data-p]').forEach(function (b) { b.addEventListener('click', function () { play(b.dataset.p); }); });
    onWidth(el, draw);
  }

  /* ===================== 2. curvature ===================== */
  function drawTracker(ctx, C, w, h, R0px) {
    ctx.fillStyle = C.disp; ctx.fillRect(0, 0, w, h);
    var cx = w / 2, cy = h / 2;
    ctx.strokeStyle = C.sol; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R0px, 0, 2 * Math.PI); ctx.stroke();
    // B ekrandan dışarı: ⊙ işaretleri
    ctx.globalAlpha = 0.35; ctx.strokeStyle = C.sol; ctx.fillStyle = C.sol; ctx.lineWidth = 1;
    var step = R0px / 2.6;
    for (var i = -3; i <= 3; i++) for (var j = -3; j <= 3; j++) {
      var x = cx + i * step, y = cy + j * step;
      if (Math.hypot(x - cx, y - cy) > R0px - 8 || (i === 0 && j === 0)) continue;
      ctx.beginPath(); ctx.arc(x, y, 4, 0, 2 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 1.2, 0, 2 * Math.PI); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.sol; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 2 * Math.PI); ctx.fill();
    ctx.font = font(C, 11); ctx.textAlign = 'left'; ctx.fillStyle = '#e8eaf0';
    ctx.fillText('B = 3.8 T, out of the screen (⊙)', 8, 16);
    ctx.fillStyle = C.sol;
    ctx.fillText('tracker boundary r = 1.1 m', 8, h - 8);
  }
  function drawTrackOn(ctx, pts, S, color, lw) {
    var sp = pts.map(S);
    ctx.strokeStyle = color; ctx.lineWidth = lw; poly(ctx, sp); ctx.stroke();
    var n = sp.length;
    if (n > 3) {
      var a = sp[n - 1], b = sp[Math.max(0, n - 4)];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 2) arrow(ctx, b[0], b[1], a[0], a[1], color, lw, 10);
    }
    return sp;
  }
  function mountCurvature(el) {
    var id = 'wgc' + (++uid);
    el.innerHTML =
      '<div class="wg-split"><div>' +
      '<label for="' + id + 'pt" style="display:block">Transverse momentum p<sub>T</sub> = <output data-k="ptv" class="wg-mono"></output> GeV</label>' +
      '<input type="range" id="' + id + 'pt" data-k="pt" min="0" max="1000" step="1" value="' + Math.round(1000 * Math.log(10 / 0.5) / Math.log(200)) + '">' +
      '<div class="wg-row"><fieldset><legend>Charge</legend>' +
      '<label><input type="radio" name="' + id + 'q" value="1" checked> positive (+)</label>' +
      '<label><input type="radio" name="' + id + 'q" value="-1"> negative (−)</label></fieldset></div>' +
      '<div class="wg-row"><label><input type="checkbox" data-k="ex"> exaggerate curvature ×10</label></div>' +
      '<div class="wg-out" data-k="out" aria-live="polite"></div>' +
      '</div><div><canvas data-k="cv" role="img" aria-label="Tracker disc and the track of the selected particle"></canvas></div></div>' +
      '<p class="wg-sub">Mini game: is this track positive or negative?</p>' +
      '<div class="wg-split"><div><canvas data-k="cv2" role="img" aria-label="A random track; guess its charge"></canvas></div><div>' +
      '<div class="wg-row"><button type="button" data-k="pos">Positive (+)</button><button type="button" data-k="neg">Negative (−)</button><button type="button" data-k="new">New track</button></div>' +
      '<p class="wg-score" data-k="score" aria-live="polite">Score: 0 / 0</p><div class="wg-fb" data-k="fb" aria-live="polite">Look at which way the track bends: going outward from the collision point, does it turn clockwise or anticlockwise?</div>' +
      '</div></div>';
    var sl = q$(el, 'pt'), ex = q$(el, 'ex'), out = q$(el, 'out'), cv = q$(el, 'cv'), cv2 = q$(el, 'cv2');
    var fb = q$(el, 'fb'), score = q$(el, 'score'), bPos = q$(el, 'pos'), bNeg = q$(el, 'neg');
    var game = { n: 0, ok: 0, t: null, answered: false }, grng = mulberry32((Date.now() & 0xffffffff) >>> 0);
    function pt() { var v = 0.5 * Math.pow(200, sl.value / 1000); return v < 5 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10; }
    function charge() { return Number(el.querySelector('input[name="' + id + 'q"]:checked').value); }
    function fmtLen(m) { return m >= 0.01 ? fmt(m * 100, m >= 0.1 ? 1 : 2) + ' cm' : fmt(m * 1000, 2) + ' mm'; }
    function drawMain() {
      var C = colors(el), w = cv.clientWidth; if (!w) return;
      var size = Math.min(w, 440), ctx = fitCanvas(cv, w, size);
      var R0 = size * 0.42, s = R0 / GEO.trk, cx = w / 2, cy = size / 2;
      drawTracker(ctx, C, w, size, R0);
      var p = pt(), q = charge(), r = radius(p), exf = ex.checked ? 10 : 1;
      var pts = trackPath(p, q, rad(75), GEO.trk, { exag: exf });
      var S = function (pp) { return [cx + pp[0] * s, cy - pp[1] * s]; };
      var sp = drawTrackOn(ctx, pts, S, C.had, 2.5);
      var rd = r / exf, sg = sagitta(rd, GEO.trk);
      if (sg !== null) {
        var E = sp[sp.length - 1], O = sp[0], best = 0, bi = 0;
        var dx = E[0] - O[0], dy = E[1] - O[1], L = Math.hypot(dx, dy);
        sp.forEach(function (pp, i) { var d = Math.abs((pp[0] - O[0]) * dy - (pp[1] - O[1]) * dx) / L; if (d > best) { best = d; bi = i; } });
        ctx.setLineDash([5, 4]); ctx.strokeStyle = C.sol; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(O[0], O[1]); ctx.lineTo(E[0], E[1]); ctx.stroke(); ctx.setLineDash([]);
        var Mx = (O[0] + E[0]) / 2, My = (O[1] + E[1]) / 2;
        ctx.strokeStyle = C.met; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Mx, My); ctx.lineTo(sp[bi][0], sp[bi][1]); ctx.stroke();
        ctx.fillStyle = C.met; ctx.font = font(C, 12, 'bold'); ctx.textAlign = 'left'; ctx.fillText('s', sp[bi][0] + 6, sp[bi][1] + 4);
      }
      if (ex.checked) { ctx.fillStyle = C.warn; ctx.font = font(C, 12, 'bold'); ctx.textAlign = 'right'; ctx.fillText('Curvature exaggerated ×10', w - 8, 32); }
      var ptS = fmt(p, p < 5 ? 2 : 1);
      q$(el, 'ptv').textContent = ptS;
      sl.setAttribute('aria-valuetext', 'pT = ' + ptS + ' GeV');
      var html = 'r = p<sub>T</sub> / (0.3·B) = ' + ptS + ' / (0.3 × 3.8) = <b>' + fmt(r, r < 10 ? 3 : 1) + ' m</b><br>';
      var sReal = sagitta(r, GEO.trk);
      html += sReal === null
        ? '2r = ' + fmt(2 * r, 2) + ' m &lt; 1.1 m: the track cannot leave the tracker and keeps curling. A chord of length 1.1 m does not fit on this circle.'
        : 'Sagitta s = greatest distance from the straight chord (length L = 1.1 m, dashed) to the arc: s = r − √(r² − (L/2)²) = <b>' + fmtLen(sReal) + '</b>';
      if (ex.checked) html += '<br><span style="color:var(--warn)">In the drawing r/10 = ' + fmt(r / 10, 3) + ' m was used (for display only).</span>';
      html += '<br>Rule: with B out of the screen, a positive track bends clockwise and a negative track bends anticlockwise.';
      out.innerHTML = html;
    }
    function newTrack() {
      game.t = { pt: 0.7 * Math.pow(8, grng()), q: grng() < 0.5 ? 1 : -1, phi: 2 * Math.PI * grng() };
      game.answered = false; bPos.disabled = bNeg.disabled = false;
      fb.className = 'wg-fb'; fb.textContent = 'Is this track positive or negative?';
      drawGame();
    }
    function drawGame() {
      var C = colors(el), w = cv2.clientWidth; if (!w || !game.t) return;
      var size = Math.min(w, 300), ctx = fitCanvas(cv2, w, size);
      var R0 = size * 0.42, s = R0 / GEO.trk, cx = w / 2, cy = size / 2;
      drawTracker(ctx, C, w, size, R0);
      var pts = trackPath(game.t.pt, game.t.q, game.t.phi, GEO.trk, { exag: ex.checked ? 10 : 1, minR: 0.6 }); // oyunda döngüye girmesin
      drawTrackOn(ctx, pts, function (pp) { return [cx + pp[0] * s, cy - pp[1] * s]; }, C.had, 2.5);
      if (ex.checked) { ctx.fillStyle = C.warn; ctx.font = font(C, 11, 'bold'); ctx.textAlign = 'right'; ctx.fillText('Curvature exaggerated (at most ×10)', w - 8, 32); }
    }
    function answer(q) {
      if (game.answered || !game.t) return;
      game.answered = true; game.n++; bPos.disabled = bNeg.disabled = true;
      var right = q === game.t.q; if (right) game.ok++;
      var why = game.t.q > 0 ? 'the track bends clockwise → positive' : 'the track bends anticlockwise → negative';
      fb.className = 'wg-fb ' + (right ? 'good' : 'bad');
      fb.textContent = (right ? 'Correct: ' : 'Wrong: ') + why + ' (pT = ' + fmt(game.t.pt, 1) + ' GeV, r = ' + fmt(radius(game.t.pt), 2) + ' m). Click "New track" to continue.';
      score.textContent = 'Score: ' + game.ok + ' / ' + game.n;
    }
    sl.addEventListener('input', drawMain);
    el.querySelectorAll('input[name="' + id + 'q"]').forEach(function (r) { r.addEventListener('change', drawMain); });
    ex.addEventListener('change', function () { drawMain(); drawGame(); });
    bPos.addEventListener('click', function () { answer(1); });
    bNeg.addEventListener('click', function () { answer(-1); });
    q$(el, 'new').addEventListener('click', newTrack);
    newTrack();
    onWidth(el, function () { drawMain(); drawGame(); });
  }

  /* ===================== 3. met ===================== */
  var MET_PRESETS = {
    free: [{ n: 'Muon', c: 'mu', pt: 35, phi: 30 }, { n: 'Electron', c: 'e', pt: 20, phi: 250 }, { n: 'Hadron track', c: 'had', pt: 12, phi: 150 }],
    W: [{ n: 'Muon', c: 'mu', pt: 40, phi: 20 }, { n: 'Hadron track (recoil)', c: 'had', pt: 6, phi: 150 }],
    Z: [{ n: 'Muon (+)', c: 'mu', pt: 42, phi: 35 }, { n: 'Muon (−)', c: 'mu', pt: 41, phi: 213 }]
  };
  function mountMet(el) {
    var id = 'wgm' + (++uid);
    el.innerHTML =
      '<div class="wg-row"><button type="button" data-k="pW">W event example</button><button type="button" data-k="pZ">Z event example</button><button type="button" data-k="pF">Free (3 arrows)</button></div>' +
      '<div class="wg-split"><div><canvas class="wg-touch" data-k="cv" role="img" aria-label="Transverse plane: momentum arrows of the visible particles, their sum, and the missing transverse momentum arrow"></canvas></div><div>' +
      '<p class="wg-note">Drag the arrow tips, or choose an arrow below and change it with the sliders.</p>' +
      '<div class="wg-row"><label for="' + id + 's">Arrow</label><select id="' + id + 's" data-k="sel"></select></div>' +
      '<label for="' + id + 'p" style="display:block">p<sub>T</sub> = <output data-k="pv" class="wg-mono"></output> GeV</label><input type="range" id="' + id + 'p" data-k="p" min="1" max="60" step="0.5">' +
      '<label for="' + id + 'f" style="display:block">φ = <output data-k="fv" class="wg-mono"></output>°</label><input type="range" id="' + id + 'f" data-k="f" min="-180" max="180" step="1">' +
      '<div class="wg-out" data-k="out" aria-live="polite"></div></div></div>' +
      '<p class="wg-note">Add the transverse momentum vectors of the visible particles. The negative of their sum is the missing transverse momentum vector, <b>p</b><sub>T</sub><sup>miss</sup>; its magnitude is called MET. Before the collision the total transverse momentum is zero, so an invisible particle such as a neutrino can produce this imbalance, but detector effects (mismeasurement, incomplete coverage) can also contribute.</p>';
    var cv = q$(el, 'cv'), selE = q$(el, 'sel'), pr = q$(el, 'p'), fr = q$(el, 'f'), out = q$(el, 'out');
    var arrows = [], cur = 0, drag = -1, frozenScale = null, geom = null;
    function load(name) {
      arrows = MET_PRESETS[name].map(function (a) { return { n: a.n, c: a.c, pt: a.pt, phi: a.phi }; });
      selE.innerHTML = arrows.map(function (a, i) { return '<option value="' + i + '">' + a.n + '</option>'; }).join('');
      cur = 0; selE.value = '0'; syncSliders(); draw();
    }
    function syncSliders() {
      var a = arrows[cur]; pr.value = a.pt; fr.value = Math.round(a.phi > 180 ? a.phi - 360 : a.phi);
      q$(el, 'pv').textContent = fmt(a.pt, 1); q$(el, 'fv').textContent = fmt(Number(fr.value), 0);
    }
    function sums() {
      var sx = 0, sy = 0;
      arrows.forEach(function (a) { sx += a.pt * Math.cos(rad(a.phi)); sy += a.pt * Math.sin(rad(a.phi)); });
      return { sx: sx, sy: sy };
    }
    function draw() {
      var C = colors(el), w = cv.clientWidth; if (!w) return;
      var size = Math.min(w, 460), ctx = fitCanvas(cv, w, size), cx = w / 2, cy = size / 2;
      var sm = sums(), met = Math.hypot(sm.sx, sm.sy);
      var maxG = frozenScale || Math.max(60, met, Math.max.apply(null, arrows.map(function (a) { return a.pt; }))) * 1.08;
      var sc = (size / 2 - 14) / maxG;
      geom = { cx: cx, cy: cy, sc: sc, maxG: maxG };
      ctx.fillStyle = C.disp; ctx.fillRect(0, 0, w, size);
      ctx.strokeStyle = C.sol; ctx.fillStyle = C.sol; ctx.lineWidth = 1; ctx.font = font(C, 10); ctx.textAlign = 'left';
      var stepG = maxG > 120 ? 50 : 20;
      for (var g = stepG; g <= maxG; g += stepG) {
        ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(cx, cy, g * sc, 0, 2 * Math.PI); ctx.stroke(); ctx.globalAlpha = 0.8;
        ctx.fillText(g + ' GeV', cx + g * sc * 0.707 + 2, cy - g * sc * 0.707 - 2);
      }
      ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.moveTo(8, cy); ctx.lineTo(w - 8, cy); ctx.moveTo(cx, 6); ctx.lineTo(cx, size - 6); ctx.stroke();
      ctx.globalAlpha = 1; subText(ctx, C, 'p', 'x', w - 26, cy - 5, 10); subText(ctx, C, 'p', 'y', cx + 5, 14, 10);
      // uç uca toplama zinciri
      var x = cx, y = cy;
      ctx.globalAlpha = 0.35; ctx.setLineDash([3, 3]);
      arrows.forEach(function (a) {
        var nx = x + a.pt * Math.cos(rad(a.phi)) * sc, ny = y - a.pt * Math.sin(rad(a.phi)) * sc;
        ctx.strokeStyle = C[a.c]; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke(); x = nx; y = ny;
      });
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      if (met > 0.05) {
        ctx.setLineDash([6, 4]); arrow(ctx, cx, cy, cx + sm.sx * sc, cy - sm.sy * sc, '#e8eaf0', 1.5, 9); ctx.setLineDash([]);
        ctx.fillStyle = '#e8eaf0'; ctx.font = font(C, 11);
        var sxp = cx + sm.sx * sc, syp = cy - sm.sy * sc;
        tipLabel(ctx, 'Σ visible', sxp, syp + (syp < cy ? 22 : -22), cx, cy, w, size);
      }
      arrows.forEach(function (a, i) {
        var tx = cx + a.pt * Math.cos(rad(a.phi)) * sc, ty = cy - a.pt * Math.sin(rad(a.phi)) * sc;
        arrow(ctx, cx, cy, tx, ty, C[a.c], i === cur ? 3.5 : 2.5, 12);
        ctx.beginPath(); ctx.arc(tx, ty, 6, 0, 2 * Math.PI); ctx.strokeStyle = i === cur ? '#ffffff' : C[a.c]; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = C[a.c]; ctx.font = font(C, 11);
        tipLabel(ctx, a.n, tx, ty, cx, cy, w, size);
      });
      ctx.textAlign = 'left';
      if (met > 0.05) {
        var mx = cx - sm.sx * sc, my = cy + sm.sy * sc;
        arrow(ctx, cx, cy, mx, my, C.met, 4, 14);
        ctx.fillStyle = C.met; ctx.font = font(C, 13, 'bold');
        if (met * sc > 45) tipLabel(ctx, 'MET = ' + fmt(met, 1) + ' GeV', mx, my, cx, cy, w, size);
        else { ctx.textAlign = 'left'; ctx.fillText('MET = ' + fmt(met, 1) + ' GeV (short purple arrow)', 8, size - 10); }
      } else {
        ctx.fillStyle = C.met; ctx.font = font(C, 13, 'bold'); ctx.fillText('MET ≈ 0', cx + 8, cy + 18);
      }
      var metPhi = deg(Math.atan2(-sm.sy, -sm.sx));
      out.innerHTML = 'Σp<sub>x</sub> = ' + fmt(sm.sx, 1) + ' GeV, Σp<sub>y</sub> = ' + fmt(sm.sy, 1) + ' GeV<br>' +
        'MET = |−Σ<b>p</b><sub>T</sub>| = <b>' + fmt(met, 1) + ' GeV</b>' + (met > 0.05 ? ', φ = ' + fmt(metPhi, 0) + '°' : '') + '<br>' +
        (met >= 20 ? 'MET ≥ 20 GeV: substantial MET. With a single electron or muon this suggests W → ℓν, where the neutrino is the invisible daughter. Around 20 GeV, use the rest of the event to guide your classification.' : 'MET &lt; 20 GeV: little missing transverse momentum, as is usual for Z candidates.');
    }
    function pick(ev) {
      var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, best = -1, bd = 24;
      arrows.forEach(function (a, i) {
        var tx = geom.cx + a.pt * Math.cos(rad(a.phi)) * geom.sc, ty = geom.cy - a.pt * Math.sin(rad(a.phi)) * geom.sc;
        var d = Math.hypot(tx - x, ty - y); if (d < bd) { bd = d; best = i; }
      });
      return { i: best, x: x, y: y };
    }
    function moveTo(i, x, y) {
      var gx = (x - geom.cx) / geom.sc, gy = -(y - geom.cy) / geom.sc;
      arrows[i].pt = Math.max(1, Math.min(60, Math.round(Math.hypot(gx, gy) * 2) / 2));
      arrows[i].phi = Math.round(deg(Math.atan2(gy, gx)));
    }
    cv.addEventListener('pointerdown', function (ev) {
      var p = pick(ev); if (p.i < 0) return;
      drag = p.i; cur = p.i; selE.value = String(cur); frozenScale = geom.maxG;
      cv.setPointerCapture(ev.pointerId); ev.preventDefault();
    });
    cv.addEventListener('pointermove', function (ev) {
      if (drag < 0) return;
      var r = cv.getBoundingClientRect(); moveTo(drag, ev.clientX - r.left, ev.clientY - r.top); syncSliders(); draw();
    });
    function end() { if (drag >= 0) { drag = -1; frozenScale = null; draw(); } }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    selE.addEventListener('change', function () { cur = Number(selE.value); syncSliders(); draw(); });
    pr.addEventListener('input', function () { arrows[cur].pt = Number(pr.value); syncSliders(); draw(); });
    fr.addEventListener('input', function () { arrows[cur].phi = Number(fr.value); syncSliders(); draw(); });
    q$(el, 'pW').addEventListener('click', function () { load('W'); });
    q$(el, 'pZ').addEventListener('click', function () { load('Z'); });
    q$(el, 'pF').addEventListener('click', function () { load('free'); });
    load('free');
    onWidth(el, draw);
  }

  /* ===================== 4. mass ===================== */
  function roundLep(l) {
    return { type: l.type, pt: Number(l.pt.toFixed(2)), eta: Number(l.eta.toFixed(3)), phiDeg: Number(deg(l.phi).toFixed(2)) };
  }
  function presetPair(M, flav, seed, ptP, y) {
    var rng = mulberry32(seed);
    for (var k = 0; k < 500; k++) {
      var P = parentP4(M, ptP, 2 * Math.PI * rng(), y), d = decay(rng, P, M, lepMass(flav), lepMass(flav));
      var a = mkLep(d[0], flav, 1), b = mkLep(d[1], flav, -1);
      if (inAcc(a, 3) && inAcc(b, 3)) return [roundLep(a), roundLep(b)];
    }
  }
  function massPresets() {
    var h = gen4l(mulberry32(7), 'H', { M: M_H, m1: 90.6, m2: 28.0, f1: 'e', f2: 'mu' });
    return {
      Z: [presetPair(M_Z, 'mu', 11, 12, 0.4)],
      Jpsi: [presetPair(M_JPSI, 'mu', 5, 15, -0.3)],
      Ups: [presetPair(M_UPS, 'mu', 3, 12, 0.7)],
      W: [[{ type: 'mu', pt: 38.2, eta: 0.412, phiDeg: 57.3 }, null]],
      H: [h.leps.map(roundLep)]
    };
  }
  var MASS_PRESETS = null;
  function mountMass(el) {
    MASS_PRESETS = MASS_PRESETS || massPresets();
    var id = 'wgq' + (++uid);
    var rows = '';
    for (var i = 0; i < 4; i++) {
      rows += '<tr data-row="' + i + '"><th scope="row">ℓ' + (i + 1) + '</th>' +
        '<td><select data-f="type" aria-label="ℓ' + (i + 1) + ' type"><option value="mu">μ</option><option value="e">e</option></select></td>' +
        '<td><input type="text" inputmode="decimal" class="wg-num" data-f="pt" aria-label="ℓ' + (i + 1) + ' pT (GeV)"></td>' +
        '<td><input type="text" inputmode="decimal" class="wg-num" data-f="eta" aria-label="ℓ' + (i + 1) + ' η"></td>' +
        '<td><input type="text" inputmode="decimal" class="wg-num" data-f="phi" aria-label="ℓ' + (i + 1) + ' φ (degrees)"></td></tr>';
    }
    el.innerHTML =
      '<div class="wg-row"><fieldset><legend>Mode</legend>' +
      '<label><input type="radio" name="' + id + 'm" value="2" checked> 2 leptons</label>' +
      '<label><input type="radio" name="' + id + 'm" value="4"> 4 leptons</label></fieldset></div>' +
      '<div class="wg-row" role="group" aria-label="Presets"><button type="button" data-ps="Z">Z → μμ</button><button type="button" data-ps="Jpsi">J/ψ → μμ</button>' +
      '<button type="button" data-ps="Ups">Υ → μμ</button><button type="button" data-ps="W">Single lepton from W</button><button type="button" data-ps="H">H → 4ℓ</button></div>' +
      '<div class="wg-scroll"><table><thead><tr><th></th><th>type</th><th>p<sub>T</sub> (GeV)</th><th>η</th><th>φ (°)</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="wg-note">Units: p<sub>T</sub> in GeV; η is dimensionless; φ is entered in degrees and converted to radians in the calculation: φ[rad] = φ[°] · π / 180. You can use either a decimal point or a decimal comma.</p>' +
      '<div class="wg-scroll" data-k="mid"></div><div class="wg-out" data-k="out" aria-live="polite"></div>';
    var out = q$(el, 'out'), mid = q$(el, 'mid'), lastPreset = null;
    function mode() { return Number(el.querySelector('input[name="' + id + 'm"]:checked').value); }
    function setMode(m) {
      el.querySelector('input[name="' + id + 'm"][value="' + m + '"]').checked = true;
      el.querySelectorAll('tr[data-row]').forEach(function (tr) { tr.hidden = Number(tr.dataset.row) >= m; });
    }
    function fill(list) {
      el.querySelectorAll('tr[data-row]').forEach(function (tr, i) {
        var l = list[i];
        tr.querySelector('[data-f=type]').value = l ? l.type : 'mu';
        tr.querySelector('[data-f=pt]').value = l ? fmt(l.pt, 2) : '';
        tr.querySelector('[data-f=eta]').value = l ? fmt(l.eta, 3) : '';
        tr.querySelector('[data-f=phi]').value = l ? fmt(l.phiDeg, 2) : '';
      });
    }
    function calc() {
      var n = mode(), L = [], missing = 0, bad = '';
      el.querySelectorAll('tr[data-row]').forEach(function (tr, i) {
        if (i >= n) return;
        var t = tr.querySelector('[data-f=type]').value;
        var pt = parseNum(tr.querySelector('[data-f=pt]').value), eta = parseNum(tr.querySelector('[data-f=eta]').value), ph = parseNum(tr.querySelector('[data-f=phi]').value);
        if (isNaN(pt) || isNaN(eta) || isNaN(ph)) { missing++; return; }
        if (pt <= 0 || Math.abs(eta) > 6) bad = 'p<sub>T</sub> must be positive and |η| at most 6.';
        L.push({ i: i, type: t, pt: pt, eta: eta, phi: rad(ph), phiDeg: ph, m: lepMass(t) });
      });
      if (bad) { mid.innerHTML = ''; out.innerHTML = bad; return; }
      if (L.length < n) {
        mid.innerHTML = '';
        out.innerHTML = L.length === 1 && lastPreset === 'W'
          ? 'Only one visible lepton: because the neutrino is invisible, the invariant mass <b>cannot be calculated</b>. For a W candidate, look at the missing transverse momentum (MET) instead.'
          : L.length === 1 ? 'One row is complete. Enter the remaining leptons to calculate their combined mass.'
          : 'To get the mass, enter p<sub>T</sub>, η and φ for all ' + n + ' leptons (' + missing + ' rows missing).';
        return;
      }
      var v0 = [], vg = [];
      var tb = '<table><thead><tr><th></th><th class="n">E (GeV)</th><th class="n">p<sub>x</sub></th><th class="n">p<sub>y</sub></th><th class="n">p<sub>z</sub></th><th class="n">E massless</th></tr></thead><tbody>';
      L.forEach(function (l) {
        var g = p4FromPtEtaPhi(l.pt, l.eta, l.phi, l.m), z = p4FromPtEtaPhi(l.pt, l.eta, l.phi, 0);
        vg.push(g); v0.push(z);
        tb += '<tr><th>ℓ' + (l.i + 1) + '</th><td class="n">' + fmtA(g.E) + '</td><td class="n">' + fmtA(g.px) + '</td><td class="n">' + fmtA(g.py) + '</td><td class="n">' + fmtA(g.pz) + '</td><td class="n">' + fmtA(z.E) + '</td></tr>';
      });
      var sg = sum4(vg), s0 = sum4(v0);
      tb += '<tr><th>Σ</th><td class="n"><b>' + fmtA(sg.E) + '</b></td><td class="n"><b>' + fmtA(sg.px) + '</b></td><td class="n"><b>' + fmtA(sg.py) + '</b></td><td class="n"><b>' + fmtA(sg.pz) + '</b></td><td class="n"><b>' + fmtA(s0.E) + '</b></td></tr></tbody></table>';
      tb += '<p class="wg-note">E = √(p² + m²), p<sub>x</sub> = p<sub>T</sub> cos φ, p<sub>y</sub> = p<sub>T</sub> sin φ, p<sub>z</sub> = p<sub>T</sub> sinh η; "E massless" = p<sub>T</sub> cosh η. Masses: m<sub>e</sub> = 0.511 MeV, m<sub>μ</sub> = 105.7 MeV.</p>';
      mid.innerHTML = tb;
      var Mg = mass4(sg), M0, html = '';
      if (n === 2) {
        var a = L[0], b = L[1], de = a.eta - b.eta, dp = a.phi - b.phi;
        M0 = massMassless2(a, b);
        html += 'Δη = ' + fmt(de, 3) + ', Δφ = ' + fmt(dp, 4) + ' rad; cosh Δη = ' + fmt(Math.cosh(de), 4) + ', cos Δφ = ' + fmt(Math.cos(dp), 4) + '<br>' +
          'Massless approximation (E ≫ m): M² ≈ 2 p<sub>T1</sub> p<sub>T2</sub> [cosh(η₁ − η₂) − cos(φ₁ − φ₂)] → <b>M ≈ ' + fmtA(M0) + ' GeV</b><br>';
      } else {
        M0 = mass4(s0);
        html += 'Massless approximation (E = |p| for every lepton): M² ≈ (ΣE)² − [(Σp<sub>x</sub>)² + (Σp<sub>y</sub>)² + (Σp<sub>z</sub>)²] → <b>M ≈ ' + fmtA(M0) + ' GeV</b><br>';
      }
      html += 'General formula (with lepton masses): M² = (ΣE)² − [(Σp<sub>x</sub>)² + (Σp<sub>y</sub>)² + (Σp<sub>z</sub>)²] → <b>M = ' + fmtA(Mg) + ' GeV</b> (sum each momentum component before squaring)<br>' +
        'Difference: ' + fmt((Mg - M0) * 1000, 3) + ' MeV (relative ' + fmt(100 * (Mg - M0) / Mg, 3) + '%); the difference comes from the lepton masses. Neglecting them works well for separated, energetic leptons; for nearly parallel tracks, compare the two results.';
      out.innerHTML = html;
    }
    el.querySelectorAll('input[name="' + id + 'm"]').forEach(function (r) { r.addEventListener('change', function () { setMode(mode()); calc(); }); });
    el.querySelectorAll('button[data-ps]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.ps, list = MASS_PRESETS[k][0];
        lastPreset = k;
        setMode(k === 'H' ? 4 : 2); fill(list); calc();
      });
    });
    el.addEventListener('input', function (e) { if (e.target.dataset.f) { lastPreset = null; calc(); } });
    el.addEventListener('change', function (e) { if (e.target.dataset.f === 'type') calc(); });
    setMode(2); fill(MASS_PRESETS.Z[0]); calc();
  }

  /* ===================== 5. eventlab ===================== */
  var FINAL_L = { enu: 'eν', munu: 'μν', ee: 'ee', mumu: 'μμ', '4e': '4e', '4mu': '4μ', '2e2mu': '2e2μ', zoo: 'zoo' };
  var PRIM_L = { 'W+': 'W+', 'W-': 'W−', 'W±': 'W±', NP: 'NP', zoo: 'zoo' };
  var LEP_N = { e: 'electron', mu: 'muon', had: 'track' };
  function EXTRA_T(ty, n) {
    if (ty === 'had') return n === 1 ? 'Your selection includes an extra track that is not a lepton (a yellowish track).' : 'Your selection includes ' + n + ' extra tracks that are not leptons (yellowish tracks).';
    return n === 1 ? 'Your selection includes an extra ' + LEP_N[ty] + ' track that does not belong to the candidate.' : 'Your selection includes ' + n + ' extra ' + LEP_N[ty] + ' tracks that do not belong to the candidate.';
  }
  function MISS_T(ty, n) { return n === 1 ? 'One ' + LEP_N[ty] + ' track of the candidate is missing from your selection.' : n + ' ' + LEP_N[ty] + ' tracks of the candidate are missing from your selection.'; }
  var SEL_TAIL = ' So the mass was not calculated from the candidate\'s leptons alone. Correct the selection and press m again.';
  var STORE_KEY = 'cms-mc-eventlab-v1-en';
  function lsGet() { try { return JSON.parse(WIN.localStorage.getItem(STORE_KEY)); } catch (e) { return null; } }
  function lsSet(v) { try { WIN.localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch (e) { /* depolama yoksa yalnız bellekte */ } }
  function chargeWhy(q) { return q > 0 ? 'the track bends clockwise → positive (W+)' : 'the track bends anticlockwise → negative (W−)'; }
  function explain(ev) {
    var t = ev.truth, met = fmt(ev.met.pt, 0);
    var s = ev.objs.filter(function (o) { return o.sig; }), x = ev.objs.filter(function (o) { return o.extra; })[0];
    var L = s[0];
    switch (ev.kind) {
      case 'Wenu': case 'Wmunu':
        return 'MET ' + met + ' GeV and a single ' + LEP_N[L.type] + ' → W candidate; ' + chargeWhy(L.q) + '.';
      case 'Zee': case 'Zmumu': case 'Jpsi': case 'Ups':
        return 'Two opposite-charge ' + LEP_N[L.type] + 's, MET ' + met + ' GeV → NP candidate; the mass, ' + fmtA(t.mass) + ' GeV, is compatible with ' + t.label + '.';
      case 'H': case 'ZZ': case 'Z4l':
        return 'Four leptons (' + FINAL_L[t.final] + ') → NP candidate; the mass, ' + fmtA(t.mass) + ' GeV, is compatible with ' + t.label + '.';
      case 'zoo-emu':
        return 'There is one electron and one muon: by the rule, the low-p<sub>T</sub> ' + LEP_N[x.type] + ' (' + fmt(x.pt, 1) + ' GeV) is discarded; the remaining single ' + LEP_N[L.type] + ' + MET ' + met + ' GeV → W candidate; ' + chargeWhy(L.q) + '.';
      case 'zoo-noecal':
        return 'The green track (' + fmt(x.pt, 1) + ' GeV) leaves no deposit in the ECAL → it is not counted as an electron and is discarded; the remaining single muon + MET ' + met + ' GeV → W candidate; ' + chargeWhy(L.q) + '.';
      default:
        return 'There is a single lepton but MET is only ' + met + ' GeV: too small for a W, and there is no second lepton for a Z → zoo.';
    }
  }
  function sigSel(ev) { return ev.objs.map(function (o, i) { return o.sig ? i : -1; }).filter(function (i) { return i >= 0; }).join(','); }
  function selMsg(ev, s) {
    var got = s ? s.split(',').map(Number) : [], want = sigSel(ev).split(',').map(Number), out = [];
    function count(list, type) { return list.filter(function (i) { return ev.objs[i] && ev.objs[i].type === type; }).length; }
    var extra = got.filter(function (i) { return want.indexOf(i) < 0; }), miss = want.filter(function (i) { return got.indexOf(i) < 0; });
    ['had', 'e', 'mu'].forEach(function (ty) {
      var n = count(extra, ty);
      if (n) out.push(EXTRA_T(ty, n));
    });
    ['e', 'mu'].forEach(function (ty) {
      var n = count(miss, ty);
      if (n) out.push(MISS_T(ty, n));
    });
    return out.join(' ') + SEL_TAIL;
  }
  function grade(ev, rec) {
    var t = ev.truth, msgs = [], ok = true, partial = false;
    if (rec.final !== t.final) { ok = false; msgs.push('The final state should have been ' + FINAL_L[t.final] + ' (your choice: ' + FINAL_L[rec.final] + ').'); }
    if (rec.primary !== t.primary) {
      if (rec.primary === 'W±' && (t.primary === 'W+' || t.primary === 'W-')) {
        msgs.push('You identified a W candidate. W± records that you could not resolve its charge. Choose the view \'Close to the tracker\' and read the bend inside the solenoid to compare with the generated charge.');
      } else { ok = false; msgs.push('The primary state should have been ' + PRIM_L[t.primary] + ' (your choice: ' + PRIM_L[rec.primary] + ').'); }
    }
    if (t.primary === 'NP' && rec.primary === 'NP') {
      if (rec.mass == null) { partial = true; msgs.push('For an NP candidate, do not forget to calculate the mass with m.'); }
      else if (rec.sel != null && rec.sel !== sigSel(ev)) { partial = true; msgs.push(selMsg(ev, rec.sel)); }
      else if (Math.abs(rec.mass - t.mass) / t.mass > 0.03) { partial = true; msgs.push('The mass you entered is ' + fmtA(rec.mass) + ' GeV, but the leptons give ' + fmtA(t.mass) + ' GeV: you may have selected the wrong tracks.'); }
    }
    var cls = !ok ? 'bad' : partial ? 'warn' : 'good';
    return { cls: cls, text: '<b>Event ' + ev.id + ': ' + (!ok ? 'Wrong.' : partial ? 'Partly correct.' : 'Correct.') + '</b> ' + explain(ev) + (msgs.length ? ' ' + msgs.join(' ') : '') };
  }
  function computeStats(fileNo, recs, events) {
    var c = { e: 0, mu: 0, Wp: 0, Wm: 0, W: 0, NP: 0, zoo: 0, total: 0 }, m2 = [], m4 = [], right = 0, graded = 0;
    recs.forEach(function (r, i) {
      if (!r) return;
      c.total++;
      if (r.primary === 'W+') c.Wp++; else if (r.primary === 'W-') c.Wm++; else if (r.primary === 'W±') c.W++;
      else if (r.primary === 'NP') c.NP++; else c.zoo++;
      if (r.primary.charAt(0) === 'W') { if (r.final === 'enu') c.e++; else if (r.final === 'munu') c.mu++; }
      if (r.primary === 'NP' && r.mass != null) {
        if (r.final === 'ee' || r.final === 'mumu') m2.push(r.mass);
        else if (/^(4e|4mu|2e2mu)$/.test(r.final)) m4.push(r.mass);
      }
      if (!r.auto) { graded++; if (r.cls === 'good') right++; }
    });
    function ratio(a, b) { return b > 0 ? [a / b, a > 0 ? a / b * Math.sqrt(1 / a + 1 / b) : null] : null; }
    return { file: fileNo, counts: c, eMu: ratio(c.e, c.mu), WpWm: ratio(c.Wp, c.Wm), m2: m2, m4: m4, correct: right, graded: graded, events: events.length };
  }

  function histAxis(vals, log) {
    var lo, hi, edges = [];
    if (log) {
      lo = Math.min(1, vals.length ? Math.min.apply(null, vals) / 1.15 : 1);
      hi = Math.max(200, vals.length ? Math.max.apply(null, vals) * 1.15 : 200);
      var dw = 0.05, a = Math.floor(Math.log10(lo) / dw) * dw;
      for (var e = a; e <= Math.log10(hi) + dw; e += dw) edges.push(Math.pow(10, e));
    } else {
      lo = Math.min(70, vals.length ? Math.floor((Math.min.apply(null, vals) - 10) / 10) * 10 : 70);
      hi = Math.max(300, vals.length ? Math.ceil((Math.max.apply(null, vals) + 10) / 10) * 10 : 300);
      for (var x = lo; x <= hi + 1e-9; x += 10) edges.push(x);
    }
    return { lo: edges[0], hi: edges[edges.length - 1], edges: edges };
  }
  function drawHist(cv, el, vals, log, marks) {
    var C = colors(el), w = cv.clientWidth; if (!w) return;
    var h = 230, ctx = fitCanvas(cv, w, h);
    var ax = histAxis(vals, log), E = ax.edges, n = E.length - 1, cnt = new Array(n).fill(0);
    vals.forEach(function (v) { for (var i = 0; i < n; i++) if (v >= E[i] && v < E[i + 1]) { cnt[i]++; break; } });
    var ymax = Math.max(1, Math.ceil(Math.max.apply(null, cnt) * 1.15));
    var L = 38, R = 10, T = 12, B = 44, pw = w - L - R, ph = h - T - B;
    function X(v) { return L + pw * (log ? (Math.log10(v) - Math.log10(ax.lo)) / (Math.log10(ax.hi) - Math.log10(ax.lo)) : (v - ax.lo) / (ax.hi - ax.lo)); }
    function Y(c) { return T + ph * (1 - c / ymax); }
    ctx.fillStyle = C.surface; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = C.accent; ctx.globalAlpha = 0.85;
    cnt.forEach(function (c, i) { if (c) ctx.fillRect(X(E[i]) + 0.5, Y(c), Math.max(1, X(E[i + 1]) - X(E[i]) - 1), Y(0) - Y(c)); });
    ctx.globalAlpha = 1;
    ctx.strokeStyle = C.fg; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, T + ph); ctx.lineTo(L + pw, T + ph); ctx.stroke();
    ctx.font = font(C, 10); ctx.fillStyle = C.fg; ctx.textAlign = 'center';
    var ticks = [];
    if (log) {
      for (var d = Math.floor(Math.log10(ax.lo)); d <= Math.ceil(Math.log10(ax.hi)); d++) [1, 2, 5].forEach(function (m) { var v = m * Math.pow(10, d); if (v >= ax.lo - 1e-9 && v <= ax.hi + 1e-9) ticks.push(v); });
    } else {
      var st = [10, 20, 50, 100].filter(function (s) { return pw / ((ax.hi - ax.lo) / s) >= 34; })[0] || 100;
      for (var v = Math.ceil(ax.lo / st) * st; v <= ax.hi + 1e-9; v += st) ticks.push(v);
    }
    ticks.forEach(function (v) {
      var x = X(v); ctx.beginPath(); ctx.moveTo(x, T + ph); ctx.lineTo(x, T + ph + 4); ctx.stroke();
      ctx.fillText(fmt(v, v < 1 ? 1 : 0), x, T + ph + 15);
    });
    ctx.textAlign = 'right';
    var ys = Math.max(1, Math.ceil(ymax / 5));
    for (var c = 0; c <= ymax; c += ys) { ctx.fillText(String(c), L - 5, Y(c) + 3); ctx.beginPath(); ctx.moveTo(L - 3, Y(c)); ctx.lineTo(L, Y(c)); ctx.stroke(); }
    ctx.save(); ctx.translate(11, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('Number of events', 0, 0); ctx.restore();
    ctx.textAlign = 'center'; ctx.font = font(C, 11);
    ctx.fillText(log ? 'Invariant mass M (GeV), logarithmic axis' : 'Four-lepton mass M (GeV), 10 GeV bins', L + pw / 2, h - 8);
    ctx.font = font(C, 10); ctx.fillStyle = C.muted; ctx.strokeStyle = C.muted;
    marks.forEach(function (m) {
      var x = X(m[0]); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(x, T + 12); ctx.lineTo(x, T + ph); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillText(m[1], x, T + 9);
    });
    if (!vals.length) { ctx.fillStyle = C.muted; ctx.font = font(C, 12); ctx.fillText('No mass recorded yet', L + pw / 2, T + ph / 2); }
  }

  function mountEventlab(el) {
    var id = 'wge' + (++uid);
    var finOpts = '<option value="">select…</option>' + Object.keys(FINAL_L).map(function (k) { return '<option value="' + k + '">' + FINAL_L[k] + '</option>'; }).join('');
    var priOpts = '<option value="">select…</option>' + Object.keys(PRIM_L).map(function (k) { return '<option value="' + k + '">' + PRIM_L[k] + '</option>'; }).join('');
    el.innerHTML =
      '<div class="wg-row"><label for="' + id + 'f">Data file no.</label><input type="number" id="' + id + 'f" data-k="file" min="1" max="100" step="1" style="width:5em">' +
      '<button type="button" data-k="load">Load</button>' +
      '<button type="button" data-k="prev" aria-label="Previous event">◀ Previous</button><span data-k="pos" class="wg-mono" aria-live="polite"></span><button type="button" data-k="next" aria-label="Next event">Next ▶</button></div>' +
      '<div class="wg-split"><div>' +
      '<canvas class="wg-touch" data-k="cv" tabindex="0" role="img" aria-label="Event display, transverse view. Select tracks by tapping them or with the boxes in the table; the m key calculates the mass of the selected tracks."></canvas>' +
      '<div class="wg-row"><label for="' + id + 'v">View</label><select id="' + id + 'v" data-k="view"><option value="full">Whole detector</option><option value="zoom">Close to the tracker</option></select>' +
      '<label><input type="checkbox" data-k="ex"> exaggerate curvature ×10</label></div>' +
      '<p class="wg-note">B = 3.8 T out of the screen: a positive track bends clockwise, a negative track bends anticlockwise. Read the bend inside the solenoid (use the view \'Close to the tracker\'); outside the solenoid a muon track bends back the other way in the return yoke. Green: electron (ends in an ECAL tower), red: muon (reaches the muon chambers), yellowish: other tracks, purple arrow: MET.</p>' +
      '</div><div>' +
      '<div class="wg-scroll"><table><thead><tr><th>Select</th><th>#</th><th>type</th><th class="n">p<sub>T</sub> (GeV)</th><th class="n">η</th><th class="n">φ (°)</th><th class="n">ECAL (GeV)</th></tr></thead><tbody data-k="tb"></tbody></table></div>' +
      '<p class="wg-mono" data-k="met"></p><p class="wg-note">Simulated MET of the whole event. The table lists only the tracks drawn in the display, not every particle, so adding their momenta does not generally reproduce this arrow.</p>' +
      '<div class="wg-row"><button type="button" data-k="m">m: mass of the selected tracks</button><output data-k="mo" class="wg-mono" aria-live="polite"></output></div>' +
      '<div class="wg-row"><label for="' + id + 'fs">Final state</label><select id="' + id + 'fs" data-k="fin">' + finOpts + '</select>' +
      '<label for="' + id + 'ps">Primary state</label><select id="' + id + 'ps" data-k="pri">' + priOpts + '</select></div>' +
      '<div class="wg-row"><label for="' + id + 'ms">Mass, for NP (GeV)</label><input type="text" id="' + id + 'ms" data-k="mass" readonly class="wg-num" placeholder="use m">' +
      '<button type="button" class="wg-primary" data-k="save">Save and next</button></div>' +
      '<div class="wg-fb" data-k="fb" aria-live="polite"></div>' +
      '</div></div>' +
      '<p class="wg-sub" data-k="rh">Results</p>' +
      '<div class="wg-scroll"><table data-k="cnt"></table></div><p data-k="ratio"></p>' +
      '<div class="wg-split"><div><p class="wg-sub">Two-lepton masses (ee, μμ)</p><canvas class="wg-plain" data-k="h2" role="img" aria-label="Two-lepton invariant mass histogram, logarithmic axis"></canvas></div>' +
      '<div><p class="wg-sub">Four-lepton masses (4e, 4μ, 2e2μ)</p><canvas class="wg-plain" data-k="h4" role="img" aria-label="Four-lepton invariant mass histogram"></canvas></div></div>' +
      '<div class="wg-row"><button type="button" data-k="auto">Auto-fill whole file (teacher demo)</button><button type="button" data-k="reset">Reset</button></div>';

    var store = lsGet() || { files: {}, cur: 1 };
    if (!store.files) store.files = {};
    var fileNo = Math.min(100, Math.max(1, store.cur | 0 || 1)), events, st, sel = [], hits = [], pathCache = {};
    var cv = q$(el, 'cv'), fileIn = q$(el, 'file'), fin = q$(el, 'fin'), pri = q$(el, 'pri'), massIn = q$(el, 'mass'), fb = q$(el, 'fb');

    function save() { store.cur = fileNo; lsSet(store); }
    function loadFile(n) {
      fileNo = Math.min(100, Math.max(1, Math.round(n) || 1));
      fileIn.value = fileNo;
      events = genFile(fileNo); pathCache = {};
      st = store.files[fileNo] || (store.files[fileNo] = { idx: 0, rec: [] });
      save(); showEvent(st.idx || 0); renderResults();
    }
    function showEvent(i) {
      st.idx = Math.max(0, Math.min(EVENTS_PER_FILE - 1, i)); save();
      sel = []; q$(el, 'mo').textContent = '';
      var r = st.rec[st.idx];
      fin.value = r ? r.final : ''; pri.value = r ? r.primary : '';
      massIn.value = r && r.mass != null ? fmtA(r.mass) : '';
      massIn.dataset.v = r && r.mass != null ? String(r.mass) : '';
      massIn.dataset.sel = r && r.sel ? r.sel : '';
      if (r && r.text) { fb.className = 'wg-fb ' + r.cls; fb.innerHTML = (r.auto ? '(auto-filled) ' : '') + r.text; }
      q$(el, 'pos').textContent = 'Event ' + (st.idx + 1) + ' / ' + EVENTS_PER_FILE + (r ? ' ✓' : '');
      renderTable(); draw();
    }
    function ev() { return events[st.idx]; }
    function renderTable() {
      var e = ev();
      q$(el, 'tb').innerHTML = e.objs.map(function (o, i) {
        var tn = o.type === 'e' ? 'e (green)' : o.type === 'mu' ? 'μ (red)' : 'track';
        return '<tr><td><input type="checkbox" data-i="' + i + '" aria-label="Select track ' + (i + 1) + '"' + (sel.indexOf(i) >= 0 ? ' checked' : '') + '></td><td>' + (i + 1) + '</td><td>' + tn + '</td>' +
          '<td class="n">' + fmt(o.pt, 1) + '</td><td class="n">' + fmt(o.eta, 2) + '</td><td class="n">' + fmt(deg(o.phi), 1) + '</td><td class="n">' + (o.type === 'e' && o.ecal > 0 ? fmt(o.ecal, 1) : '—') + '</td></tr>';
      }).join('');
      q$(el, 'met').textContent = 'MET = ' + fmt(e.met.pt, 1) + ' GeV, φ = ' + fmt(deg(e.met.phi), 1) + '°';
    }
    function toggle(i) {
      var k = sel.indexOf(i);
      if (k >= 0) sel.splice(k, 1); else sel.push(i);
      var cb = el.querySelector('input[data-i="' + i + '"]'); if (cb) cb.checked = sel.indexOf(i) >= 0;
      if (massIn.dataset.v || q$(el, 'mo').textContent) { massIn.value = ''; massIn.dataset.v = ''; massIn.dataset.sel = ''; q$(el, 'mo').textContent = 'Selection changed. Press m to calculate the mass of these tracks.'; }
      draw();
    }
    function pathFor(o, exag) {
      var key = o.type + o.pt + ':' + o.phi + ':' + exag;
      if (!pathCache[key]) {
        var rEnd = o.type === 'mu' ? GEO.stations[3] + 0.35 : o.type === 'e' ? GEO.ecal[0] : GEO.trk;
        pathCache[key] = trackPath(o.pt, o.q, o.phi, rEnd, { exag: exag ? 10 : 1, minR: 0.6, yoke: o.type === 'mu' });
      }
      return pathCache[key];
    }
    function draw() {
      var C = colors(el), w = cv.clientWidth; if (!w) return;
      var h = Math.min(w, 560), ctx = fitCanvas(cv, w, h);
      var zoom = q$(el, 'view').value === 'zoom', exag = q$(el, 'ex').checked;
      var Rv = zoom ? 1.9 : 7.6, sc = (Math.min(w, h) / 2 - 6) / Rv, cx = w / 2, cy = h / 2;
      function S(p) { return [cx + p[0] * sc, cy - p[1] * sc]; }
      ctx.fillStyle = C.disp; ctx.fillRect(0, 0, w, h);
      function ring(r, color, alpha, lw, dash) {
        ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = lw || 1; ctx.setLineDash(dash || []);
        ctx.beginPath(); ctx.arc(cx, cy, r * sc, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
      ring(GEO.trk, C.sol, 0.45, 1, [4, 4]);
      ring(GEO.ecal[0], C.ecal, 0.9, 1.2); ring(GEO.ecal[1], C.ecal, 0.9, 1.2);
      ring(GEO.hcal[0], C.hcal, 0.5); ring(GEO.hcal[1], C.hcal, 0.5);
      ctx.globalAlpha = 0.35; ctx.strokeStyle = C.hcal; ctx.lineWidth = 0.8;
      for (var k = 0; k < 36; k++) {
        var a = k * Math.PI / 18, p0 = S([GEO.hcal[0] * Math.cos(a), GEO.hcal[0] * Math.sin(a)]), p1 = S([GEO.hcal[1] * Math.cos(a), GEO.hcal[1] * Math.sin(a)]);
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ring(GEO.sol[0], C.sol, 0.5, 1); ring(GEO.yoke[1], C.sol, 0.25, 1, [2, 5]);
      var e = ev(); hits = [];
      e.objs.forEach(function (o, i) {
        var pts = pathFor(o, exag), sp = pts.map(S), color = C[o.type];
        var isSel = sel.indexOf(i) >= 0;
        if (isSel) { ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.55; ctx.lineWidth = 7; poly(ctx, sp); ctx.stroke(); ctx.globalAlpha = 1; }
        ctx.strokeStyle = color; ctx.lineWidth = o.type === 'had' ? 1.3 : 2.2; poly(ctx, sp); ctx.stroke();
        var hitPts = sp.slice();
        if (o.type === 'e' && o.ecal > 0) {
          var end = pts[pts.length - 1], an = Math.atan2(end[1], end[0]), len = Math.max(0.06, Math.min(2.4, 0.012 * o.ecal)), da = 0.035;
          var r0 = GEO.ecal[0], r1 = r0 + len;
          var q1 = S([r0 * Math.cos(an - da), r0 * Math.sin(an - da)]), q2 = S([r1 * Math.cos(an - da), r1 * Math.sin(an - da)]);
          var q3 = S([r1 * Math.cos(an + da), r1 * Math.sin(an + da)]), q4 = S([r0 * Math.cos(an + da), r0 * Math.sin(an + da)]);
          ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.lineTo(q3[0], q3[1]); ctx.lineTo(q4[0], q4[1]); ctx.closePath();
          ctx.fillStyle = C.ecal; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
          ctx.strokeStyle = isSel ? '#ffffff' : C.ecal; ctx.lineWidth = 1; ctx.stroke();
          hitPts.push(S([(r0 + r1) / 2 * Math.cos(an), (r0 + r1) / 2 * Math.sin(an)]));
        }
        if (o.type === 'mu') {
          GEO.stations.forEach(function (rs) {
            var an2 = angAt(pts, rs), c = S([rs * Math.cos(an2), rs * Math.sin(an2)]);
            ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(-an2);
            ctx.strokeStyle = C.much; ctx.lineWidth = 1.5; ctx.strokeRect(-0.18 * sc, -0.45 * sc, 0.36 * sc, 0.9 * sc);
            ctx.restore();
          });
        }
        hits.push({ i: i, sp: hitPts });
      });
      // MET oku (uzunluk log ölçekli)
      var f = Math.log(1 + e.met.pt / 5) / Math.log(1 + 300 / 5), Lm = Math.max(0.12, f) * Rv * 0.92;
      var mx = cx + Lm * sc * Math.cos(e.met.phi), my = cy - Lm * sc * Math.sin(e.met.phi);
      ctx.setLineDash([]); arrow(ctx, cx, cy, mx, my, C.met, 3, 12);
      ctx.fillStyle = C.met; ctx.font = font(C, 12, 'bold');
      tipLabel(ctx, 'MET ' + fmt(e.met.pt, 0) + ' GeV', mx, my, cx, cy, w, h);
      ctx.font = font(C, 11); ctx.textAlign = 'left'; ctx.fillStyle = '#e8eaf0';
      ctx.fillText('File ' + fileNo + ' · event ' + e.id, 8, 16);
      ctx.textAlign = 'right'; ctx.fillText('B = 3.8 T ⊙', w - 8, 16);
      ctx.textAlign = 'left'; ctx.fillStyle = C.sol; ctx.strokeStyle = C.sol; ctx.lineWidth = 2;
      var bar = (zoom ? 0.5 : 1) * sc;
      ctx.beginPath(); ctx.moveTo(10, h - 12); ctx.lineTo(10 + bar, h - 12); ctx.stroke();
      ctx.fillText(zoom ? '0.5 m' : '1 m', 14 + bar, h - 8);
      ctx.fillStyle = '#e8eaf0'; ctx.font = font(C, 10); ctx.textAlign = 'right';
      ctx.fillText('MET arrow length: logarithmic scale', w - 8, h - 8);
      if (exag) { ctx.fillStyle = C.warn; ctx.font = font(C, 12, 'bold'); ctx.fillText('Curvature exaggerated ×10', w - 8, 32); ctx.font = font(C, 10); ctx.fillText('(less for tracks with pT < 7 GeV)', w - 8, 46); }
    }
    function computeMass() {
      var out = q$(el, 'mo');
      if (sel.length < 2) { out.textContent = 'Select at least two tracks.'; return; }
      var objs = sel.map(function (i) { return ev().objs[i]; });
      var M = invariantMass(objs.map(function (o) { return p4FromPtEtaPhi(o.pt, o.eta, o.phi, o.m); }));
      out.textContent = 'M = ' + fmtA(M) + ' GeV (' + sel.length + ' tracks)';
      massIn.value = fmtA(M); massIn.dataset.v = String(M);
      massIn.dataset.sel = sel.slice().sort(function (a, b) { return a - b; }).join(',');
    }
    function record() {
      if (!fin.value || !pri.value) { fb.className = 'wg-fb warn'; fb.textContent = 'Select the final state and the primary state first.'; return; }
      var mv = massIn.dataset.v ? Number(massIn.dataset.v) : null;
      var rec = { final: fin.value, primary: pri.value, mass: pri.value === 'NP' ? mv : null, sel: pri.value === 'NP' ? (massIn.dataset.sel || null) : null };
      var g = grade(ev(), rec); rec.cls = g.cls; rec.text = g.text;
      st.rec[st.idx] = rec;
      var nextIdx = st.idx;
      for (var k = 1; k <= EVENTS_PER_FILE; k++) { var j = (st.idx + k) % EVENTS_PER_FILE; if (!st.rec[j]) { nextIdx = j; break; } }
      showEvent(nextIdx === st.idx ? st.idx : nextIdx);
      fb.className = 'wg-fb ' + g.cls; fb.innerHTML = g.text;
      renderResults();
    }
    function renderResults() {
      var s = computeStats(fileNo, st.rec, events), c = s.counts;
      q$(el, 'rh').textContent = 'Results (file ' + fileNo + ', ' + c.total + ' / ' + EVENTS_PER_FILE + ' events saved)';
      q$(el, 'cnt').innerHTML = '<thead><tr><th class="n">e (W)</th><th class="n">μ (W)</th><th class="n">W+</th><th class="n">W−</th><th class="n">W±</th><th class="n">NP</th><th class="n">zoo</th><th class="n">total</th></tr></thead>' +
        '<tbody><tr>' + [c.e, c.mu, c.Wp, c.Wm, c.W, c.NP, c.zoo, c.total].map(function (v) { return '<td class="n">' + v + '</td>'; }).join('') + '</tr></tbody>';
      function r(x) { return !x ? '— (the denominator is zero)' : x[1] == null ? fmt(x[0], 2) + ' (a zero count: no ± from the formula below)' : fmt(x[0], 2) + ' ± ' + fmt(x[1], 2); }
      q$(el, 'ratio').innerHTML = 'e/μ in W candidates = ' + r(s.eMu) + ' &nbsp;·&nbsp; W+/W− = ' + r(s.WpWm) +
        '<br><span class="wg-note">The e (W) and μ (W) columns count the lepton type in W candidates only. Approximate statistical uncertainty for large independent counts: σ(a/b) ≈ (a/b)·√(1/a + 1/b). For the class result, use the counts from your assigned analysis tool.' +
        (s.graded ? ' Your own classifications: ' + s.correct + ' / ' + s.graded + ' fully correct.' : '') + '</span>';
      drawHist(q$(el, 'h2'), el, s.m2, true, [[M_JPSI, 'J/ψ'], [M_UPS, 'Υ'], [M_Z, 'Z']]);
      drawHist(q$(el, 'h4'), el, s.m4, false, [[M_Z, 'Z'], [M_H, 'H'], [2 * M_Z, 'ZZ threshold']]);
      if (typeof Widgets.onResults === 'function') { try { Widgets.onResults(s); } catch (e) { /* çağıranın hatası */ } }
    }
    cv.addEventListener('pointerdown', function (evn) {
      var r = cv.getBoundingClientRect(), x = evn.clientX - r.left, y = evn.clientY - r.top, best = -1, bd = 14;
      hits.forEach(function (hh) {
        for (var k = 1; k < hh.sp.length; k++) {
          var a = hh.sp[k - 1], b = hh.sp[k], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
          var t = L2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)) : 0;
          var d = Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y);
          if (d < bd) { bd = d; best = hh.i; }
        }
      });
      if (best >= 0) { toggle(best); evn.preventDefault(); }
    });
    el.addEventListener('keydown', function (evn) {
      var tg = evn.target, typing = /^(SELECT|TEXTAREA)$/.test(tg.tagName) || (tg.tagName === 'INPUT' && tg.type !== 'checkbox');
      if ((evn.key === 'm' || evn.key === 'M') && !typing && !evn.ctrlKey && !evn.metaKey && !evn.altKey) {
        evn.preventDefault(); computeMass();
      }
    });
    q$(el, 'tb').addEventListener('change', function (evn) { if (evn.target.dataset.i != null) toggle(Number(evn.target.dataset.i)); });
    q$(el, 'm').addEventListener('click', computeMass);
    q$(el, 'save').addEventListener('click', record);
    q$(el, 'prev').addEventListener('click', function () { fb.className = 'wg-fb'; fb.textContent = ''; showEvent(st.idx - 1); });
    q$(el, 'next').addEventListener('click', function () { fb.className = 'wg-fb'; fb.textContent = ''; showEvent(st.idx + 1); });
    q$(el, 'load').addEventListener('click', function () { loadFile(Number(fileIn.value)); });
    fileIn.addEventListener('change', function () { loadFile(Number(fileIn.value)); });
    q$(el, 'view').addEventListener('change', draw);
    q$(el, 'ex').addEventListener('change', draw);
    q$(el, 'auto').addEventListener('click', function () {
      events.forEach(function (e2, i) {
        if (st.rec[i]) return;
        var t = e2.truth, rec = { final: t.final, primary: t.primary, mass: t.mass, sel: t.primary === 'NP' ? sigSel(e2) : null, auto: true };
        var g = grade(e2, rec); rec.cls = g.cls; rec.text = g.text;
        st.rec[i] = rec;
      });
      save(); showEvent(st.idx); renderResults();
    });
    var resetArmed = 0, resetLabel = q$(el, 'reset').textContent;
    q$(el, 'reset').addEventListener('click', function () {
      var b = this;
      if (Date.now() - resetArmed > 5000) {
        resetArmed = Date.now(); b.textContent = 'Click again to delete';
        setTimeout(function () { b.textContent = resetLabel; }, 5000);
        return;
      }
      resetArmed = 0; b.textContent = resetLabel;
      st.rec = []; st.idx = 0; save(); fb.className = 'wg-fb'; fb.textContent = ''; showEvent(0); renderResults();
    });
    loadFile(fileNo);
    onWidth(el, function () { draw(); renderResults(); });
  }

  /* ===================== Dışa açılan arayüz ===================== */
  var MOUNTS = { signatures: mountSignatures, curvature: mountCurvature, met: mountMet, mass: mountMass, eventlab: mountEventlab };
  var themeWatched = false;
  Widgets.mount = function (name, el) {
    injectStyle();
    if (!themeWatched) { themeWatched = true; watchTheme(); }
    el.classList.add('wg');
    var f = MOUNTS[name];
    if (!f) { el.textContent = 'Unknown widget: ' + name; return; }
    f(el);
  };
  Widgets._phys = {
    sigRoute: sigRoute, SHOWER_L: SHOWER_L, mulberry32: mulberry32, radius: radius, sagitta: sagitta, trackPath: trackPath, p4FromPtEtaPhi: p4FromPtEtaPhi,
    invariantMass: invariantMass, massMassless2: massMassless2, boost: boost, twoBody: twoBody, parentP4: parentP4,
    genFile: genFile, genEvent: genEvent, gen4l: gen4l, pickKind: pickKind, lepMass: lepMass, massPresets: massPresets,
    computeStats: computeStats, grade: grade, sigSel: sigSel, KINDS: KINDS, GEO: GEO,
    CONST: { B_FIELD: B_FIELD, B_YOKE: B_YOKE, M_E: M_E, M_MU: M_MU, M_JPSI: M_JPSI, M_UPS: M_UPS, M_W: M_W, M_Z: M_Z, G_Z: G_Z, M_H: M_H, EVENTS_PER_FILE: EVENTS_PER_FILE }
  };
  WIN.Widgets = Widgets;
})();
