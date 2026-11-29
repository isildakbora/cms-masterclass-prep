/* CMS Masterclass e-öğrenme seti: etkileşimli bileşenler (vanilla JS, kütüphanesiz).
   Arayüz: window.Widgets.mount(name, el); name ∈ signatures, curvature, met, mass, eventlab.
   Saf fizik fonksiyonları window.Widgets._phys altında (check_widgets.mjs bunları sınar). */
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
                   label: kind === 'H' ? 'Higgs bozonu (H → ZZ* → 4ℓ)' : kind === 'ZZ' ? 'iki gerçek Z (ZZ çifti)' : 'Z → 4ℓ' };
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
    return (neg ? '−' : '') + s.replace('.', ',');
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
    photon: { label: 'Foton', cap: 'Foton yüksüzdür. Dönüşmemiş foton iz sürücüde iz bırakmaz; ECAL\'deki kurşun tungstat kristallerinde elektromanyetik sağanak oluşturur ve enerjisinin neredeyse tamamını orada bırakır. İz yok + ECAL birikimi = dönüşmemiş foton. İz sürücünün malzemesinde dönüşen bir foton, iz sürücünün içinde başlayan iki iz (e⁺e⁻) bırakır.' },
    electron: { label: 'Elektron', cap: 'Elektron yüklüdür: genellikle çarpışma noktasından başlayan ve manyetik alanda bükülen bir iz bırakır; bu iz, ECAL\'de durduğu elektromanyetik sağanakla eşleşir. Çarpışma noktasından gelen iz + eşleşen ECAL birikimi = elektron.' },
    muon: { label: 'Müon', cap: 'Müon yüklüdür ve elektrondan yaklaşık 200 kat ağırdır; sağanak oluşturmaz, kalorimetrelerde yalnızca küçük bir enerji bırakarak geçer. Solenoidin dışında, demir boyunduruktaki ters yönlü alanda öbür yana bükülür. Müonlar kalorimetrelerde genellikle görece az enerji kaybeder ve dıştaki müon odalarına ulaşır; hadronların çoğu enerjisini daha önce bırakır, ama bazıları daha uzağa gidebilir.' },
    pion: { label: 'Yüklü hadron (pion)', cap: 'Yüklü pion iz sürücüde iz bırakır, ECAL\'den büyük ölçüde geçer ve HCAL\'de güçlü etkileşimle hadronik sağanak oluşturur. İz + HCAL birikimi = yüklü hadron.' },
    neutron: { label: 'Nötr hadron (nötron)', cap: 'Nötron yüksüzdür, iz bırakmaz. ECAL\'den çoğunlukla geçer, HCAL\'de hadronik sağanakla durur. İz yok + HCAL birikimi = nötr hadron.' },
    neutrino: { label: 'Nötrino', cap: 'Nötrinonun elektrik ya da renk yükü yoktur ve zayıf etkileşimleri o kadar seyrektir ki neredeyse her zaman dedektörün hiçbir katmanında sinyal bırakmadan çıkar. Varlığı ancak enine momentum dengesizliğinden anlaşılır: kayıp enine momentum; bunun büyüklüğüne MET denir.' }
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
      segs.push({ pts: straight(0, 7.5), style: 'dash', color: C.met, tag: 'görünmez' });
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
    el.innerHTML = '<div class="wg-row" role="group" aria-label="Parçacık seç">' + btns +
      '<button type="button" data-p="all" aria-pressed="false">Hepsi</button></div>' +
      '<canvas data-k="cv" role="img" aria-label="CMS dedektörünün enine kesitinden bir dilim: içten dışa demet borusu, iz sürücü, ECAL, HCAL, solenoid, demir boyunduruk ve müon odaları. Seçilen parçacığın izi ve bıraktığı sinyaller çizilir."></canvas>' +
      '<p class="wg-cap" data-k="cap" aria-live="polite">Bir parçacık seç: çarpışma noktasından çıkıp dedektörün hangi katmanında sinyal bıraktığını gör.</p>' +
      '<p class="wg-note">Enine (r–φ) kesitten ±22°\'lik bir dilim; yarıçaplar yaklaşık ölçekli. İzler B = 3,8 T\'de gerçek eğrilikle çizildi (e: 4 GeV, π: 3 GeV, μ: 10 GeV). Demet boyunca düzgün bir alanda yüklü parçacık genel olarak bir helis izler; bu enine görünüm onun izdüşümünü, yarıçapı sabit alan ve yük için p<sub>T</sub>\'yi veren bir çember yayını gösterir.</p>';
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
      var labs = [['Demet borusu', 0], ['İz sürücü', 0.55], ['ECAL', 1.52], ['HCAL', 2.36], ['Solenoid', 3.15], ['Demir boyunduruk + müon odaları', 5.6]];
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
        ? 'Hepsi bir arada: yüklü parçacıklar iz sürücüde iz bırakır; elektron ve (dönüşmemiş) foton ECAL\'de, hadronların çoğu HCAL\'de durur; müon genellikle tüm katmanları geçip müon odalarında iz bırakır; nötrino hiçbir iz bırakmaz.'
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
    ctx.fillText('B = 3,8 T, ekrandan dışarı (⊙)', 8, 16);
    ctx.fillStyle = C.sol;
    ctx.fillText('iz sürücü sınırı r = 1,1 m', 8, h - 8);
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
      '<label for="' + id + 'pt" style="display:block">Enine momentum p<sub>T</sub> = <output data-k="ptv" class="wg-mono"></output> GeV</label>' +
      '<input type="range" id="' + id + 'pt" data-k="pt" min="0" max="1000" step="1" value="' + Math.round(1000 * Math.log(10 / 0.5) / Math.log(200)) + '">' +
      '<div class="wg-row"><fieldset><legend>Yük</legend>' +
      '<label><input type="radio" name="' + id + 'q" value="1" checked> pozitif (+)</label>' +
      '<label><input type="radio" name="' + id + 'q" value="-1"> negatif (−)</label></fieldset></div>' +
      '<div class="wg-row"><label><input type="checkbox" data-k="ex"> eğriliği ×10 büyüt</label></div>' +
      '<div class="wg-out" data-k="out" aria-live="polite"></div>' +
      '</div><div><canvas data-k="cv" role="img" aria-label="İz sürücü diski ve seçilen parçacığın izi"></canvas></div></div>' +
      '<p class="wg-sub">Mini oyun: Bu iz pozitif mi negatif mi?</p>' +
      '<div class="wg-split"><div><canvas data-k="cv2" role="img" aria-label="Rastgele bir iz; yükünü tahmin et"></canvas></div><div>' +
      '<div class="wg-row"><button type="button" data-k="pos">Pozitif (+)</button><button type="button" data-k="neg">Negatif (−)</button><button type="button" data-k="new">Yeni iz</button></div>' +
      '<p class="wg-score" data-k="score" aria-live="polite">Skor: 0 / 0</p><div class="wg-fb" data-k="fb" aria-live="polite">İzin hangi yöne kıvrıldığına bak: çarpışma noktasından dışarı doğru giderken saat yönünde mi, tersine mi dönüyor?</div>' +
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
      if (ex.checked) { ctx.fillStyle = C.warn; ctx.font = font(C, 12, 'bold'); ctx.textAlign = 'right'; ctx.fillText('Eğrilik ×10 büyütüldü', w - 8, 32); }
      var ptS = fmt(p, p < 5 ? 2 : 1);
      q$(el, 'ptv').textContent = ptS;
      sl.setAttribute('aria-valuetext', 'pT = ' + ptS + ' GeV');
      var html = 'r = p<sub>T</sub> / (0,3·B) = ' + ptS + ' / (0,3 × 3,8) = <b>' + fmt(r, r < 10 ? 3 : 1) + ' m</b><br>';
      var sReal = sagitta(r, GEO.trk);
      html += sReal === null
        ? '2r = ' + fmt(2 * r, 2) + ' m &lt; 1,1 m: iz, iz sürücüden çıkamaz ve dönüp durur. 1,1 m uzunluğunda bir kiriş bu çembere sığmaz.'
        : 'Sagitta s = düz kirişten (uzunluk L = 1,1 m, kesikli) yaya olan en büyük uzaklık: s = r − √(r² − (L/2)²) = <b>' + fmtLen(sReal) + '</b>';
      if (ex.checked) html += '<br><span style="color:var(--warn)">Çizimde r/10 = ' + fmt(r / 10, 3) + ' m kullanıldı (yalnızca görmek için).</span>';
      html += '<br>Kural: B ekrandan dışarıyken pozitif iz saat yönünde, negatif iz saat yönünün tersine kıvrılır.';
      out.innerHTML = html;
    }
    function newTrack() {
      game.t = { pt: 0.7 * Math.pow(8, grng()), q: grng() < 0.5 ? 1 : -1, phi: 2 * Math.PI * grng() };
      game.answered = false; bPos.disabled = bNeg.disabled = false;
      fb.className = 'wg-fb'; fb.textContent = 'Bu iz pozitif mi negatif mi?';
      drawGame();
    }
    function drawGame() {
      var C = colors(el), w = cv2.clientWidth; if (!w || !game.t) return;
      var size = Math.min(w, 300), ctx = fitCanvas(cv2, w, size);
      var R0 = size * 0.42, s = R0 / GEO.trk, cx = w / 2, cy = size / 2;
      drawTracker(ctx, C, w, size, R0);
      var pts = trackPath(game.t.pt, game.t.q, game.t.phi, GEO.trk, { exag: ex.checked ? 10 : 1, minR: 0.6 }); // oyunda döngüye girmesin
      drawTrackOn(ctx, pts, function (pp) { return [cx + pp[0] * s, cy - pp[1] * s]; }, C.had, 2.5);
      if (ex.checked) { ctx.fillStyle = C.warn; ctx.font = font(C, 11, 'bold'); ctx.textAlign = 'right'; ctx.fillText('Eğrilik büyütüldü (en çok ×10)', w - 8, 32); }
    }
    function answer(q) {
      if (game.answered || !game.t) return;
      game.answered = true; game.n++; bPos.disabled = bNeg.disabled = true;
      var right = q === game.t.q; if (right) game.ok++;
      var why = game.t.q > 0 ? 'iz saat yönünde kıvrılıyor → pozitif' : 'iz saat yönünün tersine kıvrılıyor → negatif';
      fb.className = 'wg-fb ' + (right ? 'good' : 'bad');
      fb.textContent = (right ? 'Doğru: ' : 'Yanlış: ') + why + ' (pT = ' + fmt(game.t.pt, 1) + ' GeV, r = ' + fmt(radius(game.t.pt), 2) + ' m). "Yeni iz" ile devam et.';
      score.textContent = 'Skor: ' + game.ok + ' / ' + game.n;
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
    free: [{ n: 'Müon', c: 'mu', pt: 35, phi: 30 }, { n: 'Elektron', c: 'e', pt: 20, phi: 250 }, { n: 'Hadron izi', c: 'had', pt: 12, phi: 150 }],
    W: [{ n: 'Müon', c: 'mu', pt: 40, phi: 20 }, { n: 'Hadron izi (geri tepme)', c: 'had', pt: 6, phi: 150 }],
    Z: [{ n: 'Müon (+)', c: 'mu', pt: 42, phi: 35 }, { n: 'Müon (−)', c: 'mu', pt: 41, phi: 213 }]
  };
  function mountMet(el) {
    var id = 'wgm' + (++uid);
    el.innerHTML =
      '<div class="wg-row"><button type="button" data-k="pW">W olayı örneği</button><button type="button" data-k="pZ">Z olayı örneği</button><button type="button" data-k="pF">Serbest (3 ok)</button></div>' +
      '<div class="wg-split"><div><canvas class="wg-touch" data-k="cv" role="img" aria-label="Enine düzlem: görünen parçacıkların momentum okları, toplamları ve kayıp enine momentum oku"></canvas></div><div>' +
      '<p class="wg-note">Okların uçlarını sürükle ya da aşağıdan bir ok seçip kaydırıcılarla değiştir.</p>' +
      '<div class="wg-row"><label for="' + id + 's">Ok</label><select id="' + id + 's" data-k="sel"></select></div>' +
      '<label for="' + id + 'p" style="display:block">p<sub>T</sub> = <output data-k="pv" class="wg-mono"></output> GeV</label><input type="range" id="' + id + 'p" data-k="p" min="1" max="60" step="0.5">' +
      '<label for="' + id + 'f" style="display:block">φ = <output data-k="fv" class="wg-mono"></output>°</label><input type="range" id="' + id + 'f" data-k="f" min="-180" max="180" step="1">' +
      '<div class="wg-out" data-k="out" aria-live="polite"></div></div></div>' +
      '<p class="wg-note">Görünen parçacıkların enine momentum vektörlerini topla. Toplamın tersi kayıp enine momentum vektörüdür, <b>p</b><sub>T</sub><sup>kayıp</sup>; bunun büyüklüğüne MET denir. Çarpışmadan önce toplam enine momentum sıfırdır; bu dengesizliği nötrino gibi görünmeyen bir parçacık oluşturabilir, ama dedektör etkileri (hatalı ölçüm, eksik kapsama) da katkı verebilir.</p>';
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
        tipLabel(ctx, 'Σ görünen', sxp, syp + (syp < cy ? 22 : -22), cx, cy, w, size);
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
        else { ctx.textAlign = 'left'; ctx.fillText('MET = ' + fmt(met, 1) + ' GeV (kısa mor ok)', 8, size - 10); }
      } else {
        ctx.fillStyle = C.met; ctx.font = font(C, 13, 'bold'); ctx.fillText('MET ≈ 0', cx + 8, cy + 18);
      }
      var metPhi = deg(Math.atan2(-sm.sy, -sm.sx));
      out.innerHTML = 'Σp<sub>x</sub> = ' + fmt(sm.sx, 1) + ' GeV, Σp<sub>y</sub> = ' + fmt(sm.sy, 1) + ' GeV<br>' +
        'MET = |−Σ<b>p</b><sub>T</sub>| = <b>' + fmt(met, 1) + ' GeV</b>' + (met > 0.05 ? ', φ = ' + fmt(metPhi, 0) + '°' : '') + '<br>' +
        (met >= 20 ? 'MET ≥ 20 GeV: belirgin MET. Tek bir elektron ya da müonla birlikte bu, W → ℓν olduğunu düşündürür; görünmeyen bozunma ürünü nötrinodur. 20 GeV civarında sınıflandırmana olayın geri kalanı yol göstersin.' : 'MET &lt; 20 GeV: kayıp enine momentum az; Z adaylarında genellikle böyledir.');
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
        '<td><select data-f="type" aria-label="ℓ' + (i + 1) + ' türü"><option value="mu">μ</option><option value="e">e</option></select></td>' +
        '<td><input type="text" inputmode="decimal" class="wg-num" data-f="pt" aria-label="ℓ' + (i + 1) + ' pT (GeV)"></td>' +
        '<td><input type="text" inputmode="decimal" class="wg-num" data-f="eta" aria-label="ℓ' + (i + 1) + ' η"></td>' +
        '<td><input type="text" inputmode="decimal" class="wg-num" data-f="phi" aria-label="ℓ' + (i + 1) + ' φ (derece)"></td></tr>';
    }
    el.innerHTML =
      '<div class="wg-row"><fieldset><legend>Kip</legend>' +
      '<label><input type="radio" name="' + id + 'm" value="2" checked> 2 lepton</label>' +
      '<label><input type="radio" name="' + id + 'm" value="4"> 4 lepton</label></fieldset></div>' +
      '<div class="wg-row" role="group" aria-label="Hazır örnekler"><button type="button" data-ps="Z">Z → μμ</button><button type="button" data-ps="Jpsi">J/ψ → μμ</button>' +
      '<button type="button" data-ps="Ups">Υ → μμ</button><button type="button" data-ps="W">W\'den tek lepton</button><button type="button" data-ps="H">H → 4ℓ</button></div>' +
      '<div class="wg-scroll"><table><thead><tr><th></th><th>tür</th><th>p<sub>T</sub> (GeV)</th><th>η</th><th>φ (°)</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="wg-note">Birimler: p<sub>T</sub> GeV; η birimsiz; φ derece olarak girilir ve hesapta radyana çevrilir: φ[rad] = φ[°] · π / 180. Ondalık ayırıcı olarak virgül ya da nokta kullanılabilir.</p>' +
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
        if (pt <= 0 || Math.abs(eta) > 6) bad = 'p<sub>T</sub> pozitif, |η| en fazla 6 olmalı.';
        L.push({ i: i, type: t, pt: pt, eta: eta, phi: rad(ph), phiDeg: ph, m: lepMass(t) });
      });
      if (bad) { mid.innerHTML = ''; out.innerHTML = bad; return; }
      if (L.length < n) {
        mid.innerHTML = '';
        out.innerHTML = L.length === 1 && lastPreset === 'W'
          ? 'Yalnızca bir görünür lepton var: nötrino görünmediği için değişmez kütle <b>hesaplanamaz</b>. W adayında bunun yerine kayıp enine momentuma (MET) bakılır.'
          : L.length === 1 ? 'Bir satır tamam. Birleşik kütleyi hesaplamak için kalan leptonları da gir.'
          : 'Kütle için ' + n + ' leptonun da p<sub>T</sub>, η ve φ değerlerini gir (' + missing + ' satır eksik).';
        return;
      }
      var v0 = [], vg = [];
      var tb = '<table><thead><tr><th></th><th class="n">E (GeV)</th><th class="n">p<sub>x</sub></th><th class="n">p<sub>y</sub></th><th class="n">p<sub>z</sub></th><th class="n">E kütlesiz</th></tr></thead><tbody>';
      L.forEach(function (l) {
        var g = p4FromPtEtaPhi(l.pt, l.eta, l.phi, l.m), z = p4FromPtEtaPhi(l.pt, l.eta, l.phi, 0);
        vg.push(g); v0.push(z);
        tb += '<tr><th>ℓ' + (l.i + 1) + '</th><td class="n">' + fmtA(g.E) + '</td><td class="n">' + fmtA(g.px) + '</td><td class="n">' + fmtA(g.py) + '</td><td class="n">' + fmtA(g.pz) + '</td><td class="n">' + fmtA(z.E) + '</td></tr>';
      });
      var sg = sum4(vg), s0 = sum4(v0);
      tb += '<tr><th>Σ</th><td class="n"><b>' + fmtA(sg.E) + '</b></td><td class="n"><b>' + fmtA(sg.px) + '</b></td><td class="n"><b>' + fmtA(sg.py) + '</b></td><td class="n"><b>' + fmtA(sg.pz) + '</b></td><td class="n"><b>' + fmtA(s0.E) + '</b></td></tr></tbody></table>';
      tb += '<p class="wg-note">E = √(p² + m²), p<sub>x</sub> = p<sub>T</sub> cos φ, p<sub>y</sub> = p<sub>T</sub> sin φ, p<sub>z</sub> = p<sub>T</sub> sinh η; "E kütlesiz" = p<sub>T</sub> cosh η. Kütleler: m<sub>e</sub> = 0,511 MeV, m<sub>μ</sub> = 105,7 MeV.</p>';
      mid.innerHTML = tb;
      var Mg = mass4(sg), M0, html = '';
      if (n === 2) {
        var a = L[0], b = L[1], de = a.eta - b.eta, dp = a.phi - b.phi;
        M0 = massMassless2(a, b);
        html += 'Δη = ' + fmt(de, 3) + ', Δφ = ' + fmt(dp, 4) + ' rad; cosh Δη = ' + fmt(Math.cosh(de), 4) + ', cos Δφ = ' + fmt(Math.cos(dp), 4) + '<br>' +
          'Kütlesiz yaklaşım (E ≫ m): M² ≈ 2 p<sub>T1</sub> p<sub>T2</sub> [cosh(η₁ − η₂) − cos(φ₁ − φ₂)] → <b>M ≈ ' + fmtA(M0) + ' GeV</b><br>';
      } else {
        M0 = mass4(s0);
        html += 'Kütlesiz yaklaşım (her lepton için E = |p|): M² ≈ (ΣE)² − [(Σp<sub>x</sub>)² + (Σp<sub>y</sub>)² + (Σp<sub>z</sub>)²] → <b>M ≈ ' + fmtA(M0) + ' GeV</b><br>';
      }
      html += 'Genel formül (lepton kütleleriyle): M² = (ΣE)² − [(Σp<sub>x</sub>)² + (Σp<sub>y</sub>)² + (Σp<sub>z</sub>)²] → <b>M = ' + fmtA(Mg) + ' GeV</b> (her momentum bileşenini önce topla, sonra karesini al)<br>' +
        'Fark: ' + fmt((Mg - M0) * 1000, 3) + ' MeV (göreli %' + fmt(100 * (Mg - M0) / Mg, 3) + '); fark lepton kütlelerinden gelir. Kütleleri ihmal etmek birbirinden ayrık, enerjik leptonlar için iyi çalışır; neredeyse paralel izlerde iki sonucu karşılaştır.';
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
  var LEP_N = { e: 'elektron', mu: 'müon', had: 'iz' };
  function EXTRA_T(ty, n) {
    if (ty === 'had') return n === 1 ? 'Seçiminde fazladan bir iz var: lepton olmayan (sarımsı) bir iz.' : 'Seçiminde fazladan ' + n + ' iz var: lepton olmayan (sarımsı) izler.';
    return n === 1 ? 'Seçiminde adaya ait olmayan fazladan bir ' + LEP_N[ty] + ' izi var.' : 'Seçiminde adaya ait olmayan fazladan ' + n + ' ' + LEP_N[ty] + ' izi var.';
  }
  function MISS_T(ty, n) { return n === 1 ? 'Seçiminde adayın bir ' + LEP_N[ty] + ' izi eksik.' : 'Seçiminde adayın ' + n + ' ' + LEP_N[ty] + ' izi eksik.'; }
  var SEL_TAIL = ' Bu yüzden kütle yalnızca adayın leptonlarından hesaplanmadı. Seçimi düzeltip yeniden m\'ye bas.';
  var STORE_KEY = 'cms-mc-eventlab-v1';
  function lsGet() { try { return JSON.parse(WIN.localStorage.getItem(STORE_KEY)); } catch (e) { return null; } }
  function lsSet(v) { try { WIN.localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch (e) { /* depolama yoksa yalnız bellekte */ } }
  function chargeWhy(q) { return q > 0 ? 'iz saat yönünde kıvrılıyor → pozitif (W+)' : 'iz saat yönünün tersine kıvrılıyor → negatif (W−)'; }
  function explain(ev) {
    var t = ev.truth, met = fmt(ev.met.pt, 0);
    var s = ev.objs.filter(function (o) { return o.sig; }), x = ev.objs.filter(function (o) { return o.extra; })[0];
    var L = s[0];
    switch (ev.kind) {
      case 'Wenu': case 'Wmunu':
        return 'MET ' + met + ' GeV ve tek ' + LEP_N[L.type] + ' → W adayı; ' + chargeWhy(L.q) + '.';
      case 'Zee': case 'Zmumu': case 'Jpsi': case 'Ups':
        return 'İki zıt yüklü ' + LEP_N[L.type] + ', MET ' + met + ' GeV → NP adayı; kütle ' + fmtA(t.mass) + ' GeV, ' + t.label + ' ile uyumlu.';
      case 'H': case 'ZZ': case 'Z4l':
        return 'Dört lepton (' + FINAL_L[t.final] + ') → NP adayı; kütle ' + fmtA(t.mass) + ' GeV, ' + t.label + ' ile uyumlu.';
      case 'zoo-emu':
        return 'Bir elektron ve bir müon var: kural gereği düşük p<sub>T</sub>\'li ' + LEP_N[x.type] + ' (' + fmt(x.pt, 1) + ' GeV) atılır; kalan tek ' + LEP_N[L.type] + ' + MET ' + met + ' GeV → W adayı; ' + chargeWhy(L.q) + '.';
      case 'zoo-noecal':
        return 'Yeşil iz (' + fmt(x.pt, 1) + ' GeV) ECAL\'de birikim bırakmıyor → elektron sayılmaz, atılır; kalan tek müon + MET ' + met + ' GeV → W adayı; ' + chargeWhy(L.q) + '.';
      default:
        return 'Tek lepton var ama MET yalnızca ' + met + ' GeV: W için çok küçük, Z için ikinci lepton yok → zoo.';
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
    if (rec.final !== t.final) { ok = false; msgs.push('Son durum ' + FINAL_L[t.final] + ' olmalıydı (senin seçimin: ' + FINAL_L[rec.final] + ').'); }
    if (rec.primary !== t.primary) {
      if (rec.primary === 'W±' && (t.primary === 'W+' || t.primary === 'W-')) {
        msgs.push('Bir W adayı belirledin. W±, yükü çözemediğini kaydeder. \'İz sürücüye yakın\' görünümünü seç ve kıvrımı solenoidin içinde okuyarak üretilen yükle karşılaştır.');
      } else { ok = false; msgs.push('Birincil durum ' + PRIM_L[t.primary] + ' olmalıydı (senin seçimin: ' + PRIM_L[rec.primary] + ').'); }
    }
    if (t.primary === 'NP' && rec.primary === 'NP') {
      if (rec.mass == null) { partial = true; msgs.push('NP adayı için kütleyi m ile hesaplamayı unutma.'); }
      else if (rec.sel != null && rec.sel !== sigSel(ev)) { partial = true; msgs.push(selMsg(ev, rec.sel)); }
      else if (Math.abs(rec.mass - t.mass) / t.mass > 0.03) { partial = true; msgs.push('Girdiğin kütle ' + fmtA(rec.mass) + ' GeV, leptonlarınki ' + fmtA(t.mass) + ' GeV: yanlış izleri seçmiş olabilirsin.'); }
    }
    var cls = !ok ? 'bad' : partial ? 'warn' : 'good';
    return { cls: cls, text: '<b>Olay ' + ev.id + ': ' + (!ok ? 'Yanlış.' : partial ? 'Kısmen doğru.' : 'Doğru.') + '</b> ' + explain(ev) + (msgs.length ? ' ' + msgs.join(' ') : '') };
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
    ctx.save(); ctx.translate(11, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('Olay sayısı', 0, 0); ctx.restore();
    ctx.textAlign = 'center'; ctx.font = font(C, 11);
    ctx.fillText(log ? 'Değişmez kütle M (GeV), logaritmik eksen' : 'Dört lepton kütlesi M (GeV), 10 GeV\'lik kutular', L + pw / 2, h - 8);
    ctx.font = font(C, 10); ctx.fillStyle = C.muted; ctx.strokeStyle = C.muted;
    marks.forEach(function (m) {
      var x = X(m[0]); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(x, T + 12); ctx.lineTo(x, T + ph); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillText(m[1], x, T + 9);
    });
    if (!vals.length) { ctx.fillStyle = C.muted; ctx.font = font(C, 12); ctx.fillText('Henüz kütle kaydı yok', L + pw / 2, T + ph / 2); }
  }

  function mountEventlab(el) {
    var id = 'wge' + (++uid);
    var finOpts = '<option value="">seç…</option>' + Object.keys(FINAL_L).map(function (k) { return '<option value="' + k + '">' + FINAL_L[k] + '</option>'; }).join('');
    var priOpts = '<option value="">seç…</option>' + Object.keys(PRIM_L).map(function (k) { return '<option value="' + k + '">' + PRIM_L[k] + '</option>'; }).join('');
    el.innerHTML =
      '<div class="wg-row"><label for="' + id + 'f">Veri dosyası no</label><input type="number" id="' + id + 'f" data-k="file" min="1" max="100" step="1" style="width:5em">' +
      '<button type="button" data-k="load">Yükle</button>' +
      '<button type="button" data-k="prev" aria-label="Önceki olay">◀ Önceki</button><span data-k="pos" class="wg-mono" aria-live="polite"></span><button type="button" data-k="next" aria-label="Sonraki olay">Sonraki ▶</button></div>' +
      '<div class="wg-split"><div>' +
      '<canvas class="wg-touch" data-k="cv" tabindex="0" role="img" aria-label="Olay ekranı, enine görünüm. İzleri dokunarak ya da tablodaki kutularla seç; m tuşu seçili izlerin kütlesini hesaplar."></canvas>' +
      '<div class="wg-row"><label for="' + id + 'v">Görünüm</label><select id="' + id + 'v" data-k="view"><option value="full">Tüm dedektör</option><option value="zoom">İz sürücüye yakın</option></select>' +
      '<label><input type="checkbox" data-k="ex"> eğriliği ×10 büyüt</label></div>' +
      '<p class="wg-note">B = 3,8 T ekrandan dışarı: pozitif iz saat yönünde, negatif iz saat yönünün tersine kıvrılır. Kıvrımı solenoidin içinde oku (\'İz sürücüye yakın\' görünümü); solenoidin dışında, dönüş boyunduruğunda müon izi ters yöne kıvrılır. Yeşil: elektron (ECAL kulesinde biter), kırmızı: müon (müon odalarına ulaşır), sarımsı: diğer izler, mor ok: MET.</p>' +
      '</div><div>' +
      '<div class="wg-scroll"><table><thead><tr><th>Seç</th><th>#</th><th>tür</th><th class="n">p<sub>T</sub> (GeV)</th><th class="n">η</th><th class="n">φ (°)</th><th class="n">ECAL (GeV)</th></tr></thead><tbody data-k="tb"></tbody></table></div>' +
      '<p class="wg-mono" data-k="met"></p><p class="wg-note">MET, olayın tamamı için benzetimle üretilmiştir. Tablo her parçacığı değil, yalnızca ekranda çizilen izleri listeler; bu yüzden momentumlarını toplamak genellikle bu oku vermez.</p>' +
      '<div class="wg-row"><button type="button" data-k="m">m: seçili izlerin kütlesi</button><output data-k="mo" class="wg-mono" aria-live="polite"></output></div>' +
      '<div class="wg-row"><label for="' + id + 'fs">Son durum</label><select id="' + id + 'fs" data-k="fin">' + finOpts + '</select>' +
      '<label for="' + id + 'ps">Birincil durum</label><select id="' + id + 'ps" data-k="pri">' + priOpts + '</select></div>' +
      '<div class="wg-row"><label for="' + id + 'ms">Kütle, NP için (GeV)</label><input type="text" id="' + id + 'ms" data-k="mass" readonly class="wg-num" placeholder="m ile">' +
      '<button type="button" class="wg-primary" data-k="save">Kaydet ve sonraki</button></div>' +
      '<div class="wg-fb" data-k="fb" aria-live="polite"></div>' +
      '</div></div>' +
      '<p class="wg-sub" data-k="rh">Sonuçlar</p>' +
      '<div class="wg-scroll"><table data-k="cnt"></table></div><p data-k="ratio"></p>' +
      '<div class="wg-split"><div><p class="wg-sub">İki lepton kütleleri (ee, μμ)</p><canvas class="wg-plain" data-k="h2" role="img" aria-label="İki lepton değişmez kütle histogramı, logaritmik eksen"></canvas></div>' +
      '<div><p class="wg-sub">Dört lepton kütleleri (4e, 4μ, 2e2μ)</p><canvas class="wg-plain" data-k="h4" role="img" aria-label="Dört lepton değişmez kütle histogramı"></canvas></div></div>' +
      '<div class="wg-row"><button type="button" data-k="auto">Tüm dosyayı otomatik doldur (öğretmen gösterimi)</button><button type="button" data-k="reset">Sıfırla</button></div>';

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
      if (r && r.text) { fb.className = 'wg-fb ' + r.cls; fb.innerHTML = (r.auto ? '(otomatik dolduruldu) ' : '') + r.text; }
      q$(el, 'pos').textContent = 'Olay ' + (st.idx + 1) + ' / ' + EVENTS_PER_FILE + (r ? ' ✓' : '');
      renderTable(); draw();
    }
    function ev() { return events[st.idx]; }
    function renderTable() {
      var e = ev();
      q$(el, 'tb').innerHTML = e.objs.map(function (o, i) {
        var tn = o.type === 'e' ? 'e (yeşil)' : o.type === 'mu' ? 'μ (kırmızı)' : 'iz';
        return '<tr><td><input type="checkbox" data-i="' + i + '" aria-label="' + (i + 1) + '. izi seç"' + (sel.indexOf(i) >= 0 ? ' checked' : '') + '></td><td>' + (i + 1) + '</td><td>' + tn + '</td>' +
          '<td class="n">' + fmt(o.pt, 1) + '</td><td class="n">' + fmt(o.eta, 2) + '</td><td class="n">' + fmt(deg(o.phi), 1) + '</td><td class="n">' + (o.type === 'e' && o.ecal > 0 ? fmt(o.ecal, 1) : '—') + '</td></tr>';
      }).join('');
      q$(el, 'met').textContent = 'MET = ' + fmt(e.met.pt, 1) + ' GeV, φ = ' + fmt(deg(e.met.phi), 1) + '°';
    }
    function toggle(i) {
      var k = sel.indexOf(i);
      if (k >= 0) sel.splice(k, 1); else sel.push(i);
      var cb = el.querySelector('input[data-i="' + i + '"]'); if (cb) cb.checked = sel.indexOf(i) >= 0;
      if (massIn.dataset.v || q$(el, 'mo').textContent) { massIn.value = ''; massIn.dataset.v = ''; massIn.dataset.sel = ''; q$(el, 'mo').textContent = 'Seçim değişti. Bu izlerin kütlesini hesaplamak için m\'ye bas.'; }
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
      ctx.fillText('Dosya ' + fileNo + ' · olay ' + e.id, 8, 16);
      ctx.textAlign = 'right'; ctx.fillText('B = 3,8 T ⊙', w - 8, 16);
      ctx.textAlign = 'left'; ctx.fillStyle = C.sol; ctx.strokeStyle = C.sol; ctx.lineWidth = 2;
      var bar = (zoom ? 0.5 : 1) * sc;
      ctx.beginPath(); ctx.moveTo(10, h - 12); ctx.lineTo(10 + bar, h - 12); ctx.stroke();
      ctx.fillText(zoom ? '0,5 m' : '1 m', 14 + bar, h - 8);
      ctx.fillStyle = '#e8eaf0'; ctx.font = font(C, 10); ctx.textAlign = 'right';
      ctx.fillText('MET ok boyu: logaritmik ölçek', w - 8, h - 8);
      if (exag) { ctx.fillStyle = C.warn; ctx.font = font(C, 12, 'bold'); ctx.fillText('Eğrilik ×10 büyütüldü', w - 8, 32); ctx.font = font(C, 10); ctx.fillText('(pT < 7 GeV izlerde daha az)', w - 8, 46); }
    }
    function computeMass() {
      var out = q$(el, 'mo');
      if (sel.length < 2) { out.textContent = 'En az iki iz seç.'; return; }
      var objs = sel.map(function (i) { return ev().objs[i]; });
      var M = invariantMass(objs.map(function (o) { return p4FromPtEtaPhi(o.pt, o.eta, o.phi, o.m); }));
      out.textContent = 'M = ' + fmtA(M) + ' GeV (' + sel.length + ' iz)';
      massIn.value = fmtA(M); massIn.dataset.v = String(M);
      massIn.dataset.sel = sel.slice().sort(function (a, b) { return a - b; }).join(',');
    }
    function record() {
      if (!fin.value || !pri.value) { fb.className = 'wg-fb warn'; fb.textContent = 'Önce son durumu ve birincil durumu seç.'; return; }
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
      q$(el, 'rh').textContent = 'Sonuçlar (dosya ' + fileNo + ', ' + c.total + ' / ' + EVENTS_PER_FILE + ' olay kaydedildi)';
      q$(el, 'cnt').innerHTML = '<thead><tr><th class="n">e (W)</th><th class="n">μ (W)</th><th class="n">W+</th><th class="n">W−</th><th class="n">W±</th><th class="n">NP</th><th class="n">zoo</th><th class="n">toplam</th></tr></thead>' +
        '<tbody><tr>' + [c.e, c.mu, c.Wp, c.Wm, c.W, c.NP, c.zoo, c.total].map(function (v) { return '<td class="n">' + v + '</td>'; }).join('') + '</tr></tbody>';
      function r(x) { return !x ? '— (payda sıfır)' : x[1] == null ? fmt(x[0], 2) + ' (sıfır sayım: aşağıdaki formül ± vermez)' : fmt(x[0], 2) + ' ± ' + fmt(x[1], 2); }
      q$(el, 'ratio').innerHTML = 'e/μ (W adaylarında) = ' + r(s.eMu) + ' &nbsp;·&nbsp; W+/W− = ' + r(s.WpWm) +
        '<br><span class="wg-note">e (W) ve μ (W) sütunları yalnızca W adaylarındaki lepton türünü sayar. Yaklaşık istatistiksel belirsizlik (büyük sayılar için): σ(a/b) ≈ (a/b)·√(1/a + 1/b). Sınıf sonucu için sana verilen analiz aracındaki sayıları kullan.' +
        (s.graded ? ' Kendi sınıflandırmaların: ' + s.correct + ' / ' + s.graded + ' tam doğru.' : '') + '</span>';
      drawHist(q$(el, 'h2'), el, s.m2, true, [[M_JPSI, 'J/ψ'], [M_UPS, 'Υ'], [M_Z, 'Z']]);
      drawHist(q$(el, 'h4'), el, s.m4, false, [[M_Z, 'Z'], [M_H, 'H'], [2 * M_Z, 'ZZ eşiği']]);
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
        resetArmed = Date.now(); b.textContent = 'Silmek için tekrar tıklayın';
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
    if (!f) { el.textContent = 'Bilinmeyen bileşen: ' + name; return; }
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
