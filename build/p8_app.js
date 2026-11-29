
// ---------- durum (localStorage isteğe bağlı) ----------
var KEY = "cms-mc-akademi-v1";
var state = {done:{}, ans:{}, name:"", theme:"auto"};
try { var raw = localStorage.getItem(KEY); if (raw) { var p = JSON.parse(raw); if (p && typeof p === "object") { state.done = p.done || {}; state.ans = p.ans || {}; state.name = p.name || ""; state.theme = p.theme || "auto"; } } } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function el(tag, attrs, html) { var e = document.createElement(tag); if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
var STUDENT = MODULES.filter(function (m) { return m.id !== "teacher"; });
var BYID = {}; MODULES.forEach(function (m) { BYID[m.id] = m; });

// ---------- tema ----------
var themeBtn = $("#themeBtn");
var THEME_TXT = {auto:"otomatik", light:"açık", dark:"koyu"};
function applyTheme() {
  if (state.theme === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", state.theme);
  themeBtn.setAttribute("aria-label", "Tema: " + THEME_TXT[state.theme] + ". Değiştirmek için tıklayın");
  themeBtn.title = "Tema: " + THEME_TXT[state.theme];
}
themeBtn.addEventListener("click", function () {
  state.theme = state.theme === "auto" ? "light" : state.theme === "light" ? "dark" : "auto";
  save(); applyTheme();
});
applyTheme();

// ---------- modül başlıkları, sınav, tamamla, sayfalama ----------
function label(m) { return m.id === "teacher" ? "Öğretmen yolu" : m.id === "final" ? "Final" : "Modül " + m.n; }

MODULES.forEach(function (m) {
  var sec = $('.view[data-view="' + m.id + '"]');
  if (!sec) return;
  sec.setAttribute("aria-labelledby", "h-" + m.id);
  var head = el("div", {"class":"mhead"},
    '<span class="kicker">' + label(m) + '</span>' +
    '<h1 id="h-' + m.id + '" tabindex="-1">' + m.t + '</h1>' +
    '<div class="meta"><span>Süre ≈ ' + m.min + ' dk</span><span>' + (QUIZ[m.id] ? QUIZ[m.id].length + ' soru' : '') + '</span>' + (SHORT.indexOf(m.id) >= 0 ? '<span class="sbadge">Kısa yol</span>' : '') + '<span class="st" data-status="' + m.id + '"></span></div>');
  sec.insertBefore(head, sec.firstChild);

  var quiz = buildQuiz(m.id);
  if (m.id === "final") { sec.insertBefore(quiz, $("#finalResult")); }
  else {
    sec.appendChild(quiz);
    var box = el("div", {"class":"complete"},
      '<button class="btn primary" type="button" data-complete="' + m.id + '" disabled>Modülü tamamla</button>' +
      '<p data-complete-msg="' + m.id + '">Sınavdaki bütün soruları yanıtlayınca bu düğme etkinleşir.</p>');
    sec.appendChild(box);
  }
  sec.appendChild(buildPager(m.id));
});

function buildPager(id) {
  var order = STUDENT.map(function (m) { return m.id; });
  var i = order.indexOf(id), prev, next;
  if (id === "teacher") { prev = "home"; next = "m0"; }
  else { prev = i > 0 ? order[i - 1] : "home"; next = i < order.length - 1 ? order[i + 1] : "home"; }
  function link(target, cls, dir) {
    var t = target === "home" ? "Ana sayfa" : label(BYID[target]) + ": " + BYID[target].t;
    return '<a class="' + cls + '" href="#' + target + '"><small>' + dir + '</small>' + t + '</a>';
  }
  return el("nav", {"class":"pager", "aria-label":"Modüller arası gezinme"}, link(prev, "prev", "← Önceki") + link(next, "next", "Sonraki →"));
}

function buildQuiz(mid) {
  var qs = QUIZ[mid] || [];
  var wrap = el("section", {"class":"quiz", "data-quiz":mid, "aria-labelledby":"qh-" + mid});
  wrap.appendChild(el("h2", {id:"qh-" + mid}, mid === "final" ? "Final sınavı" : "Kısa sınav"));
  qs.forEach(function (q, qi) {
    var fs = el("fieldset", {"class":"qitem", id:"q-" + mid + "-" + qi});
    fs.appendChild(el("legend", null, '<span class="qn">' + (qi + 1) + '/' + qs.length + '</span>' + q.q));
    var ul = el("ul", {"class":"opts"});
    q.o.forEach(function (o, oi) {
      var li = el("li");
      var b = el("button", {"class":"opt", type:"button", "data-q":qi, "data-o":oi},
        '<span class="tag"></span><span class="txt">' + o[0] + '</span><span class="why" hidden>' + o[1] + '</span>');
      b.addEventListener("click", function () { answer(mid, qi, oi); });
      li.appendChild(b); ul.appendChild(li);
    });
    fs.appendChild(ul);
    fs.appendChild(el("p", {"class":"qfb", "aria-live":"polite"}));
    wrap.appendChild(fs);
  });
  var qbar = el("div", {"class":"qactions"}, '<span class="score" data-score="' + mid + '"></span>');
  var rb = el("button", {"class":"btn small", type:"button"}, "Sınavı yeniden başlat");
  rb.addEventListener("click", function () { delete state.ans[mid]; if (mid === "final") delete state.done.final; save(); paintQuiz(mid); refresh(); var f = $("#q-" + mid + "-0 .opt"); if (f) f.focus(); });
  qbar.appendChild(rb);
  wrap.appendChild(qbar);
  return wrap;
}

function answer(mid, qi, oi) {
  state.ans[mid] = state.ans[mid] || {};
  if (state.ans[mid][qi] != null) return;
  state.ans[mid][qi] = oi;
  if (mid === "final" && answeredAll("final")) state.done.final = true;
  save(); paintQuiz(mid); refresh();
}
function answeredAll(mid) { var a = state.ans[mid] || {}; return (QUIZ[mid] || []).every(function (_, i) { return a[i] != null; }); }
function scoreOf(mid) { var a = state.ans[mid] || {}, s = 0; (QUIZ[mid] || []).forEach(function (q, i) { if (a[i] === q.a) s++; }); return s; }

function paintQuiz(mid) {
  var a = state.ans[mid] || {};
  QUIZ[mid].forEach(function (q, qi) {
    var fs = $("#q-" + mid + "-" + qi), chosen = a[qi], done = chosen != null;
    $$(".opt", fs).forEach(function (b, oi) {
      b.disabled = done;
      b.classList.toggle("right", done && oi === q.a);
      b.classList.toggle("wrong", done && oi === chosen && oi !== q.a);
      $(".tag", b).textContent = !done ? "" : oi === q.a ? "Doğru" : oi === chosen ? "Seçiminiz" : "";
      $(".why", b).hidden = !done;
      if (done && oi === chosen) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
    $(".qfb", fs).innerHTML = !done ? "" : chosen === q.a ? "Doğru." : "Yanlış. Doğru cevap: " + q.o[q.a][0] + (/[?.”"]$/.test(q.o[q.a][0]) ? "" : ".");
  });
  var n = QUIZ[mid].length, k = Object.keys(a).length;
  $('[data-score="' + mid + '"]').textContent = k ? scoreOf(mid) + " / " + n + " doğru" + (k < n ? " (" + k + " yanıtlandı)" : "") : "";
}

// tamamla düğmeleri
$$("[data-complete]").forEach(function (b) {
  b.addEventListener("click", function () { state.done[b.dataset.complete] = true; save(); refresh(); });
});

// ---------- ilerleme ve haritalar ----------
function ringSvg() { return '<svg class="ring" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9.5"/><circle cx="11" cy="11" r="5.5"/><circle class="core" cx="11" cy="11" r="3.2"/></svg>'; }
function buildMap(list, target) {
  target.innerHTML = "";
  list.forEach(function (m) {
    var li = el("li", {"data-map":m.id});
    li.innerHTML = '<a href="#' + m.id + '"><span class="n">' + (m.id === "teacher" ? "Ö" : m.id === "final" ? "F" : m.n.padStart(2, "0")) + '</span><span class="t">' + m.t + '</span><span class="d">' + m.min + ' dk</span>' + ringSvg() + '<span class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"></span></a>';
    target.appendChild(li);
  });
}
buildMap(STUDENT, $("#mapStudent"));
buildMap([BYID.teacher], $("#mapTeacher"));
buildMap(SHORT.map(function (id) { return BYID[id]; }), $("#mapShort"));
$("#shortN").textContent = SHORT.length;
$("#shortMin").textContent = SHORT.reduce(function (a, id) { return a + BYID[id].min; }, 0);

// ---------- side navigation ----------
var navList = $("#navList"), navBtn = $("#navBtn");
[{id:"home", n:"", t:"Ana sayfa"}].concat(MODULES).forEach(function (m) {
  var cls = m.id === "home" ? "home" : m.id === "final" ? "sep" : SHORT.indexOf(m.id) >= 0 ? "onshort" : "";
  navList.appendChild(el("li", {"data-nav": m.id, "class": cls}, '<a href="#' + m.id + '"><span class="n">' + m.n + '</span><span class="t">' + m.t + '</span></a>'));
});
function setNav(open) { document.body.classList.toggle("nav-open", open); navBtn.setAttribute("aria-expanded", open ? "true" : "false"); }
navBtn.addEventListener("click", function () { setNav(!document.body.classList.contains("nav-open")); });
$("#main").addEventListener("click", function () { setNav(false); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape") setNav(false); });

function refresh() {
  var n = STUDENT.filter(function (m) { return state.done[m.id]; }).length;
  var pct = Math.round(100 * n / STUDENT.length);
  $("#topMeter i").style.width = pct + "%"; $("#topMeter").setAttribute("aria-valuenow", pct); $("#topPct").textContent = "%" + pct;
  $("#homeMeter").style.width = pct + "%"; $("#homePct").textContent = "%" + pct + " · " + n + "/" + STUDENT.length;
  MODULES.forEach(function (m) {
    $$('[data-map="' + m.id + '"]').forEach(function (li) { li.classList.toggle("done", !!state.done[m.id]); $(".sr", li).textContent = state.done[m.id] ? ", tamamlandı" : ", tamamlanmadı"; });
    var nv = $('[data-nav="' + m.id + '"]'); if (nv) nv.classList.toggle("done", !!state.done[m.id]);
    var st = $('[data-status="' + m.id + '"]'); if (st) st.textContent = state.done[m.id] ? "Tamamlandı" : "";
    var b = $('[data-complete="' + m.id + '"]');
    if (b) {
      var ok = answeredAll(m.id);
      b.disabled = !ok || !!state.done[m.id];
      b.textContent = state.done[m.id] ? "Tamamlandı" : "Modülü tamamla";
      $('[data-complete-msg="' + m.id + '"]').textContent = state.done[m.id] ? "Bu modül tamamlandı. Sonraki modüle geçebilirsiniz." :
        ok ? "Sınav " + scoreOf(m.id) + "/" + QUIZ[m.id].length + " ile bitti. Modülü tamamlandı olarak işaretleyebilirsiniz." : "Sınavdaki bütün soruları yanıtlayınca bu düğme etkinleşir.";
    }
  });
  var nextM = STUDENT.filter(function (m) { return !state.done[m.id]; })[0];
  var rb = $("#resumeBtn");
  if (nextM) { rb.href = "#" + nextM.id; rb.textContent = (n ? "Devam et: " : "Başla: ") + label(nextM); }
  else { rb.href = "#final"; rb.textContent = "Tamamlama belgesini gör"; }
  var nS = SHORT.filter(function (id) { return state.done[id]; }).length, sp = Math.round(100 * nS / SHORT.length);
  $("#shortMeter").style.width = sp + "%"; $("#shortPct").textContent = "%" + sp + " · " + nS + "/" + SHORT.length;
  var nextS = SHORT.filter(function (id) { return !state.done[id]; })[0], sb = $("#shortBtn");
  if (nextS) { sb.href = "#" + nextS; sb.textContent = nS ? "Devam et: " + label(BYID[nextS]) : "Kısa yola başla"; }
  else { sb.href = rb.href; sb.textContent = "Kısa yol tamamlandı"; }
  paintFinal();
}

// ---------- final ve belge ----------
var certName = $("#certName");
certName.value = state.name;
certName.addEventListener("input", function () { state.name = certName.value.slice(0, 60); save(); paintFinal(); });
function paintFinal() {
  var all = answeredAll("final"), s = scoreOf("final"), n = QUIZ.final.length;
  $("#finalResult").innerHTML = all ? '<div class="callout info"><b class="lbl">Sonuç</b><span class="score">' + s + " / " + n + "</span> doğru (" + Math.round(100 * s / n) + "%). " +
    (s >= 9 ? "Masterclass gününe iyi hazırlanmışsınız." : "Yanlış yaptığınız soruların açıklamalarını okuyun ve ilgili modüllere dönün.") + "</div>" : "";
  $("#certBox").hidden = !all;
  var mods = STUDENT.filter(function (m) { return m.id !== "final" && state.done[m.id]; }).length;
  $("#certWho").textContent = state.name.trim() || "Adınızı yazın";
  $("#certStats").textContent = "Final sınavı " + s + "/" + n + " · Tamamlanan modül " + mods + "/12 · " + new Date().toLocaleDateString("tr-TR", {day:"numeric", month:"long", year:"numeric"});
}

// ---------- tümünü sıfırla (iki adımlı) ----------
var resetBtn = $("#resetAll"), resetArm = 0;
resetBtn.addEventListener("click", function () {
  if (!resetArm) { resetArm = setTimeout(function () { resetArm = 0; resetBtn.textContent = "Tüm ilerlemeyi sıfırla"; }, 5000); resetBtn.textContent = "Emin misiniz? Sıfırlamak için tekrar tıklayın"; return; }
  clearTimeout(resetArm); resetArm = 0;
  state.done = {}; state.ans = {}; save();
  Object.keys(QUIZ).forEach(paintQuiz); refresh();
  resetBtn.textContent = "Tüm ilerlemeyi sıfırla"; $("#resetMsg").textContent = "İlerleme sıfırlandı.";
});

// ---------- Standart Model tablosu ----------
(function () {
  var grid = $("#smGrid"), det = $("#smDetail"), CLS = {q:"Kuark", l:"Lepton", b:"Ayar bozonu", h:"Skaler bozon"};
  SM.forEach(function (p) {
    if (!p) { grid.appendChild(el("span", {"class":"gap", "aria-hidden":"true"})); return; }
    var b = el("button", {type:"button", "class":p.c, "aria-pressed":"false", "aria-label":p.n + ", " + CLS[p.c]},
      '<span class="s" aria-hidden="true">' + p.s + '</span><span class="nm" aria-hidden="true">' + p.n.split(" (")[0] + '</span>');
    b.addEventListener("click", function () {
      $$("button", grid).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", "true");
      det.innerHTML = '<h4>' + p.s + ' · ' + p.n + '</h4><dl><dt>Grup</dt><dd>' + p.g + '</dd><dt>Kütle</dt><dd>' + p.m + '</dd><dt>Yük (e biriminde)</dt><dd>' + p.q + '</dd><dt>Spin (ℏ biriminde)</dt><dd>' + p.sp + '</dd></dl><p style="margin:.2rem 0 0">' + p.note + '</p>';
    });
    grid.appendChild(b);
  });
  var rows = SM.filter(Boolean).map(function (p) { return '<tr><td>' + p.s + ' ' + p.n + '</td><td>' + CLS[p.c] + '</td><td class="num">' + p.m + '</td><td class="num">' + p.q + '</td><td class="num">' + p.sp + '</td></tr>'; }).join("");
  $("#smTable").innerHTML = '<table><caption class="kicker" style="text-align:left;padding:.4rem .6rem">Standart Model parçacıkları (kütleler PDG; kuark kütleleri yaklaşık)</caption><thead><tr><th>Parçacık</th><th>Tür</th><th class="num">Kütle</th><th class="num">Yük (e biriminde)</th><th class="num">Spin (ℏ biriminde)</th></tr></thead><tbody>' + rows + '</tbody></table>';
})();

// ---------- bileşenler ----------
function mountWidgets(sec) {
  $$(".widget[data-widget]", sec).forEach(function (w) {
    if (w.dataset.mounted) return;
    var W = window.Widgets;
    if (!W || typeof W.mount !== "function") { w.innerHTML = '<p class="wnote">Etkileşimli bileşen yükleniyor…</p>'; return; }
    w.innerHTML = "";
    try { W.mount(w.dataset.widget, w); w.dataset.mounted = "1"; }
    catch (e) { w.innerHTML = '<p class="wnote">Bu etkileşimli bileşen yüklenemedi. Sayfayı yenilemeyi deneyin.</p>'; }
  });
}

// ---------- yönlendirme ----------
var VIEWS = ["home"].concat(MODULES.map(function (m) { return m.id; }));
function route() {
  var id = (location.hash || "").replace("#", "");
  if (VIEWS.indexOf(id) < 0) id = "home";
  $$(".view").forEach(function (v) { v.hidden = v.dataset.view !== id; });
  var sec = $('.view[data-view="' + id + '"]');
  mountWidgets(sec);
  window.scrollTo(0, 0);
  $$("[data-nav] a").forEach(function (a) { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  setNav(false);
  var h = id === "home" ? null : $("#h-" + id);
  if (h && route.ready) h.focus({preventScroll:true});
  route.ready = true;
}
window.addEventListener("hashchange", route);

Object.keys(QUIZ).forEach(paintQuiz);
refresh();
route();
