// node check_widgets.mjs — widgets_en.js içindeki fizik fonksiyonlarının öz-denetimi (bağımlılık yok).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const src = readFileSync(fileURLToPath(new URL('./widgets_en.js', import.meta.url)), 'utf8');
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(src, ctx); // yükleme anında DOM işi yapılmamalı
const P = ctx.window.Widgets._phys;
const K = P.CONST;

let fails = 0;
function check(name, ok, detail) {
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!ok) fails++;
}
const recoMass = (leps) => P.invariantMass(leps.map((l) => P.p4FromPtEtaPhi(l.pt, l.eta, l.phi, l.m)));
const sigs = (ev) => ev.objs.filter((o) => o.sig);

// 1. Eğrilik yarıçapı
const r10 = P.radius(10);
check('r(10 GeV, 3,8 T) ≈ 8,77 m', Math.abs(r10 - 8.77) < 0.01, 'r = ' + r10.toFixed(4) + ' m; r(1 GeV) = ' + P.radius(1).toFixed(4) + ' m');

// 2. Z olayları: (pT, η, φ)'den yeniden kurulan kütle = üretilen kütle
const rng = P.mulberry32(12345);
let maxRel = 0, maxRelMassless = 0, sumM = 0;
const N = 2000;
for (let i = 0; i < N; i++) {
  const ev = P.genEvent(rng, i % 2 ? 'Zee' : 'Zmumu');
  const L = sigs(ev);
  const m = recoMass(L), mt = ev.truth.mass;
  maxRel = Math.max(maxRel, Math.abs(m - mt) / mt);
  maxRelMassless = Math.max(maxRelMassless, Math.abs(P.massMassless2(L[0], L[1]) - mt) / mt);
  sumM += mt;
}
check('Z: genel formülle kütle = gerçek kütle (göreli < 1e-6)', maxRel < 1e-6, 'en büyük göreli fark ' + maxRel.toExponential(2));
check('Z: kütlesiz formül ≈ gerçek kütle (göreli < 1e-4)', maxRelMassless < 1e-4, 'en büyük göreli fark ' + maxRelMassless.toExponential(2));
const meanZ = sumM / N;
check('Z: 2000 olayda ortalama kütle 91,2 ± 0,5 GeV', Math.abs(meanZ - 91.2) <= 0.5, 'ortalama ' + meanZ.toFixed(3) + ' GeV');

// 3. Dosya bileşimi: W+:W−, e:μ
const kindCount = {};
let wp = 0, wm = 0, ne = 0, nm = 0, nev = 0, etaMax = 0, metViol = 0;
let jpsi = [], ups = [], h4 = [], zz = [];
for (let f = 1; f <= 100; f++) {
  for (const ev of P.genFile(f)) {
    nev++;
    kindCount[ev.kind] = (kindCount[ev.kind] || 0) + 1;
    if (ev.truth.primary === 'W+') wp++;
    if (ev.truth.primary === 'W-') wm++;
    if (['Wenu', 'Wmunu', 'Zee', 'Zmumu'].includes(ev.kind)) {
      if (ev.truth.final === 'enu' || ev.truth.final === 'ee') ne++; else nm++;
    }
    for (const l of sigs(ev)) etaMax = Math.max(etaMax, Math.abs(l.eta));
    if (ev.nu && Math.abs(ev.met.pt - ev.nu.pt) > 1e-9) metViol++;
    if (ev.kind === 'Jpsi') jpsi.push(recoMass(sigs(ev)));
    if (ev.kind === 'Ups') ups.push(recoMass(sigs(ev)));
    if (ev.kind === 'ZZ') zz.push(recoMass(sigs(ev)));
  }
}
check('100 dosya × 40 olay', nev === 4000, nev + ' olay');
const rW = wp / wm;
check('W+:W− 1,25–1,55 aralığında', rW >= 1.25 && rW <= 1.55, `W+ ${wp}, W− ${wm}, oran ${rW.toFixed(3)}`);
const rEM = ne / nm;
check('e:μ (W ve Z olayları) 0,85–1,15 aralığında', rEM >= 0.85 && rEM <= 1.15, `e ${ne}, μ ${nm}, oran ${rEM.toFixed(3)}`);
check('Sinyal leptonlarında |η| < 2,4', etaMax < 2.4, 'en büyük |η| = ' + etaMax.toFixed(3));
console.log('     bileşim: ' + Object.entries(kindCount).map(([k, v]) => `${k} ${(100 * v / nev).toFixed(1)}%`).join(', '));
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
check('J/ψ kütleleri ≈ 3,097 GeV (±%4)', jpsi.every((m) => Math.abs(m / K.M_JPSI - 1) < 0.04), `${jpsi.length} olay, ortalama ${mean(jpsi).toFixed(4)}`);
check('Υ kütleleri ≈ 9,46 GeV (±%4)', ups.every((m) => Math.abs(m / K.M_UPS - 1) < 0.04), `${ups.length} olay, ortalama ${mean(ups).toFixed(3)}`);
check('ZZ sürekliliği: hepsi > 180 GeV', zz.every((m) => m > 180), `${zz.length} olay, en küçük ${Math.min(...zz).toFixed(1)} GeV`);

// 4. H → ZZ* → 4ℓ
const r2 = P.mulberry32(777);
let hMin = 1e9, hMax = 0, hRel = 0;
for (let i = 0; i < 500; i++) {
  const ev = P.genEvent(r2, 'H');
  const L = sigs(ev);
  const m = recoMass(L);
  hMin = Math.min(hMin, m); hMax = Math.max(hMax, m);
  hRel = Math.max(hRel, Math.abs(m - ev.truth.mass) / ev.truth.mass);
  if (L.length !== 4 || L.reduce((s, l) => s + l.q, 0) !== 0) { hMin = -1; }
}
check('H → 4ℓ: 500 olayın hepsi 125 ± 3 GeV, 4 lepton, toplam yük 0', hMin >= 122 && hMax <= 128, `aralık ${hMin.toFixed(2)}–${hMax.toFixed(2)} GeV; kütle tutarlılığı ${hRel.toExponential(1)}`);

// 5. W: MET büyüklüğü = nötrino pT
const r3 = P.mulberry32(99);
let wDiff = 0, metLow = 0;
for (let i = 0; i < 1000; i++) {
  const ev = P.genEvent(r3, i % 2 ? 'Wenu' : 'Wmunu');
  wDiff = Math.max(wDiff, Math.abs(ev.met.pt - ev.nu.pt), Math.abs(Math.cos(ev.met.phi - ev.nu.phi) - 1));
  if (ev.met.pt < 20) metLow++;
}
check('W: |MET| = nötrino pT ve aynı yön', wDiff < 1e-12 && metViol === 0, `en büyük fark ${wDiff.toExponential(1)}; MET < 20 GeV olan W: ${metLow}/1000`);

// 6. Yük ↔ eğrilik yönü (y yukarı ekran koordinatı): pozitif → saat yönünde
function turnSum(pts) {
  let s = 0;
  for (let i = 2; i < pts.length; i++) {
    const ax = pts[i - 1][0] - pts[i - 2][0], ay = pts[i - 1][1] - pts[i - 2][1];
    const bx = pts[i][0] - pts[i - 1][0], by = pts[i][1] - pts[i - 1][1];
    s += ax * by - ay * bx; // z bileşeni: < 0 saat yönü
  }
  return s;
}
let signOK = true, circErr = 0;
for (const phi of [0, 1, 2.5, -2]) {
  for (const q of [1, -1]) {
    const pt = 5, R = P.radius(pt);
    const pts = P.trackPath(pt, q, phi, 1.1);
    if (Math.sign(turnSum(pts)) !== -q) signOK = false;
    const cx = q > 0 ? R * Math.sin(phi) : -R * Math.sin(phi), cy = q > 0 ? -R * Math.cos(phi) : R * Math.cos(phi);
    for (let i = 0; i < pts.length - 1; i++) circErr = Math.max(circErr, Math.abs(Math.hypot(pts[i][0] - cx, pts[i][1] - cy) - R));
    const last = pts[pts.length - 1];
    if (Math.abs(Math.hypot(last[0], last[1]) - 1.1) > 1e-9) signOK = false;
  }
}
check('Yük işareti ↔ dönüş yönü (pozitif saat yönünde), iz 1,1 m\'de kırpılıyor', signOK);
check('Çizilen iz noktaları r = pT/(0,3·B) çemberi üzerinde', circErr < 1e-9, 'en büyük sapma ' + circErr.toExponential(1) + ' m');
const sag = P.sagitta(P.radius(10), 1.1);
check('Sagitta(10 GeV, L = 1,1 m) ≈ L²/(8r)', Math.abs(sag - 1.21 / (8 * P.radius(10))) / sag < 1e-3, (sag * 100).toFixed(3) + ' cm');

// 7. Kütle bileşeni hazır örnekleri
const pr = P.massPresets();
const toL = (l) => ({ pt: l.pt, eta: l.eta, phi: l.phiDeg * Math.PI / 180, m: P.lepMass(l.type) });
const mZ = recoMass(pr.Z[0].map(toL)), mJ = recoMass(pr.Jpsi[0].map(toL)), mU = recoMass(pr.Ups[0].map(toL)), mH = recoMass(pr.H[0].map(toL));
check('Hazır örnekler (yuvarlanmış girdilerle): Z, J/ψ, Υ, H', Math.abs(mZ - 91.19) < 0.05 && Math.abs(mJ - 3.097) < 0.01 && Math.abs(mU - 9.46) < 0.02 && Math.abs(mH - 125.1) < 0.1,
  `Z ${mZ.toFixed(3)}, J/ψ ${mJ.toFixed(4)}, Υ ${mU.toFixed(3)}, H ${mH.toFixed(3)} GeV`);

// 8. Doğruluk değerlendirmesi: gerçeğe eşit kayıt "doğru" çıkmalı
let gradeOK = true;
for (const ev of P.genFile(3)) {
  const t = ev.truth;
  if (P.grade(ev, { final: t.final, primary: t.primary, mass: t.mass }).cls !== 'good') gradeOK = false;
}
check('Gerçeğe eşit kayıtlar "Doğru" olarak değerlendiriliyor', gradeOK);

// 9. W olaylarında (zoo-emu ve zoo-noecal dahil) MET > 20 GeV; düşük MET'li zoo-single ile karışmasın
let wN = 0, wBad = 0, wMin = Infinity, zooMax = 0;
for (let f = 1; f <= 100; f++) {
  for (const ev of P.genFile(f)) {
    if (ev.truth.label === 'W') { wN++; wMin = Math.min(wMin, ev.met.pt); if (!(ev.met.pt > 20)) wBad++; }
    if (ev.kind === 'zoo-single') zooMax = Math.max(zooMax, ev.met.pt);
  }
}
check('W olaylarının hepsinde MET > 20 GeV (100 dosya)', wN > 0 && wBad === 0, `${wN} W olayı, MET ≤ 20 GeV: ${wBad}, en küçük MET ${wMin.toFixed(2)} GeV; zoo-single en büyük MET ${zooMax.toFixed(2)} GeV`);

// 10. Gerçek W için W± tam puan alıyor
let wpmN = 0, wpmBad = 0;
for (let f = 1; f <= 10; f++) {
  for (const ev of P.genFile(f)) {
    const t = ev.truth;
    if (t.primary !== 'W+' && t.primary !== 'W-') continue;
    wpmN++;
    if (P.grade(ev, { final: t.final, primary: 'W±', mass: null }).cls !== 'good') wpmBad++;
  }
}
check('Gerçek W olayında W± seçimi "Doğru" (tam puan)', wpmN > 0 && wpmBad === 0, `${wpmN} olay, tam puan almayan: ${wpmBad}`);

// 11. NP kütlesi: yalnızca adayın sinyal izleri tam puan alır; sinyal + fazladan bir hadron izi tam puan almamalı (100 dosya)
let npN = 0, npExactBad = 0, npWrongN = 0, npWrongGood = 0;
for (let f = 1; f <= 100; f++) {
  for (const ev of P.genFile(f)) {
    const t = ev.truth;
    if (t.primary !== 'NP') continue;
    npN++;
    const want = ev.objs.map((o, i) => (o.sig ? i : -1)).filter((i) => i >= 0);
    const massOf = (idx) => recoMass(idx.map((i) => ev.objs[i]));
    const recFor = (idx) => ({ final: t.final, primary: 'NP', mass: massOf(idx), sel: idx.slice().sort((a, b) => a - b).join(',') });
    if (P.grade(ev, recFor(want)).cls !== 'good') npExactBad++;
    ev.objs.forEach((o, i) => {
      if (o.type !== 'had') return;
      npWrongN++;
      if (P.grade(ev, recFor(want.concat([i]))).cls === 'good') npWrongGood++;
    });
  }
}
check('NP: tam sinyal izi seçimi "Doğru" (tam puan)', npN > 0 && npExactBad === 0, `${npN} NP olayı, tam puan almayan: ${npExactBad}`);
check('NP: sinyal + fazladan hadron izi tam puan almıyor', npWrongN > 0 && npWrongGood === 0, `${npWrongN} yanlış seçim, tam puan alan: ${npWrongGood}`);

{
  const bad = [];
  for (const k of ['photon', 'electron', 'muon', 'pion', 'neutron', 'neutrino']) {
    const rt = P.sigRoute(k, 0, {});
    rt.blobs.filter((b) => b.kind === 'shower').forEach((b) => { if ((rt.L - b.at) / P.SHOWER_L < 1 - 1e-9) bad.push(k); });
  }
  check('Signatures: every shower reaches full size by the end of the animation (single particle)', bad.length === 0, bad.length ? 'yarım kalan: ' + bad.join(', ') : '');
}

console.log(fails ? `\n${fails} denetim BAŞARISIZ` : '\nTüm denetimler geçti.');
process.exit(fails ? 1 : 0);
