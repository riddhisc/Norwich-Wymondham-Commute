/* Norwich Bus Ledger app code */
/* Lay the page out: scene banner on top, then a grid of cards. Only moves existing elements. */
(function () {
  var w = document.querySelector(".wrap"); if (!w) return;
  function q(s) { return w.querySelector(s); }
  function mk(t, c) { var d = document.createElement(t); d.className = c; return d; }
  var hero = q(".hero-head"), clocks = q("#clocks"), tabs = q("#tabs");
  var fam = q("#famCard"), j = q("#jCard"), loc = q("#locCard"), wx = q("#wxCard"), fun = q("#funCard");
  var ride = q("#ride"), rb = q("#routebar"), dir = q(".dirrow"), sc = q(".scenectl"), wn = q("#sceneWxNote"), hb = q("#homeBanner");
  var rem = q(".remind-set"), blind = q("#blind");
  if (!(hero && clocks && tabs && fam && j && loc && wx && fun && ride && rem && blind && rb && dir && sc)) return;
  var hdr = mk("div", "hdr"), cols = mk("div", "cols"), stack = mk("div", "stack"), stage = mk("div", "ridegrp"), board = mk("div", "board");
  var bar = mk("div", "ridebar"), set = mk("details", "scene-set"), sum = mk("summary", "");
  sum.textContent = "Scene settings";
  w.insertBefore(hdr, tabs); hdr.appendChild(hero); hdr.appendChild(clocks);
  if (hb) stage.appendChild(hb);
  stage.appendChild(ride);
  var pause = ride.querySelector(".btns"), rideHint = pause && pause.querySelector(".hint"), dirHint = dir.querySelector(".hint");
  if (pause) bar.appendChild(pause);
  bar.appendChild(rb); bar.appendChild(dir); stage.appendChild(bar);
  set.appendChild(sum); set.appendChild(sc);
  if (rideHint) set.appendChild(rideHint);
  if (dirHint) set.appendChild(dirHint);
  if (wn) set.appendChild(wn);
  stage.appendChild(set);
  [wx, fun, blind, rem].forEach(function (e) { stack.appendChild(e); });
  [stage, fam, j, loc, stack].forEach(function (e) { cols.appendChild(e); });
  w.insertBefore(cols, tabs);
  w.insertBefore(board, tabs); board.appendChild(tabs);
  [].slice.call(w.querySelectorAll(":scope > section.panel")).forEach(function (p) { board.appendChild(p); });
})();

(function () {
  "use strict";
  var KEY = "norwichBusLedger.v1";
  /* Stop codes checked 28 Nov 2026 against bustimes.org (built from the government's Bus Open Data and NaPTAN stop data).
     ok:0 means the code was not found in that check; it is kept so older log entries still show a name. */
  var PRESET = [
    { id: "2900N12248", name: "Norwich, Upper King Street (Stop CP)", ok: 1 },
    { id: "2900N1210", name: "Norwich, St Stephens Street (Stop BT)", ok: 1 },
    { id: "2900N12100", name: "Norwich, St Stephens Street (Stop BS)", ok: 1 },
    { id: "2900N12235", name: "Norwich, Anglia Square (Stand C)", ok: 1 },
    { id: "2900N12216", name: "Norwich, Railway Station (Stop DE)", ok: 1 },
    { id: "2900N12902", name: "Norwich, Bus Station (Stand B)", ok: 1 },
    { id: "2900W581", name: "Wymondham, adjacent Cross", ok: 1 },
    { id: "2900W5821", name: "Wymondham, outside Cross", ok: 1 },
    { id: "2900W5852", name: "Wymondham, adjacent Waitrose", ok: 1 },
    { id: "2900W5873", name: "Wymondham, opposite Waitrose", ok: 1 },
    { id: "2900W5847", name: "Wymondham, adjacent Kimberley Street", ok: 1 },
    { id: "2900W5849", name: "Wymondham, adjacent Vimy Ridge", ok: 1 },
    { id: "2900W5881", name: "Wymondham, opposite Tuttles Lane", ok: 1 },
    { id: "2900W5883", name: "Wymondham, opposite Orchard Way", ok: 1 },
    { id: "2900W5886", name: "Wymondham, opposite Oakwood Drive", ok: 1 },
    { id: "2900W5850", name: "Wymondham, opposite Garage", ok: 1 },
    { id: "2900W5812", name: "Wymondham, opposite Elm Farm Business Park", ok: 1 },
    { id: "2900N12218", name: "Railway Station (Stop DD)", ok: 0 },
    { id: "2900N12903", name: "Bus Station (Stand C)", ok: 0 },
    { id: "2900N12909", name: "Bus Station (Stand F)", ok: 0 },
    { id: "2900N12234", name: "Anglia Square (Stand C, old code)", ok: 0 },
    { id: "2900W5846", name: "Wymondham, opposite Kimberley Street", ok: 0 },
    { id: "2900W5848", name: "Wymondham, opposite Vimy Ridge", ok: 0 },
    { id: "2900W5884", name: "Wymondham, adjacent Orchard Way", ok: 0 },
    { id: "2900W5885", name: "Wymondham, adjacent Oakwood Drive", ok: 0 }
  ];
  function defSet() { return { homeStop: "", officeStop: "", workDays: [1, 2, 3, 4, 5], daysOff: [], sharing: false }; }
  var state = { entries: [], watch: [], stops: [], commutes: [], journeys: [], settings: defSet(), spot: null };
  var storeOK = true;
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) { var p = JSON.parse(raw); state.entries = p.entries || []; state.watch = p.watch || []; state.stops = p.stops || []; state.commutes = p.commutes || []; state.journeys = p.journeys || []; state.spot = p.spot || null; var ds = defSet(), ps = p.settings || {}; Object.keys(ds).forEach(function (k) { state.settings[k] = ps[k] !== undefined && ps[k] !== null ? ps[k] : ds[k]; }); if (!Array.isArray(state.settings.workDays)) state.settings.workDays = ds.workDays; if (!Array.isArray(state.settings.daysOff)) state.settings.daysOff = []; }
    localStorage.setItem(KEY + ".probe", "1"); localStorage.removeItem(KEY + ".probe");
  } catch (e) { storeOK = false; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { storeOK = false; renderStoreNote(); } }

  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function toMin(t) { var a = String(t).split(":"); return (+a[0]) * 60 + (+a[1]); }
  function fromMin(m) { m = ((m % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
  function diff(a, b) { return ((((toMin(b) - toMin(a)) % 1440) + 1440 + 720) % 1440) - 720; }
  function dtxt(d) { return d > 0 ? "+" + d : d < 0 ? "−" + Math.abs(d) : "0"; }
  function dateStr(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  /* ---------- UK time helpers (everything is logged in Europe/London) ---------- */
  function ukOffsetMin(ms) {
    var o = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(ms)).forEach(function (p) { o[p.type] = p.value; });
    return Math.round((Date.UTC(+o.year, +o.month - 1, +o.day, (+o.hour) % 24, +o.minute) - Math.floor(ms / 60000) * 60000) / 60000);
  }
  function ukToMs(day, hm) { var a = day.split("-"), t = hm.split(":"), g = Date.UTC(+a[0], +a[1] - 1, +a[2], +t[0], +t[1]), ms = g - ukOffsetMin(g) * 60000; return g - ukOffsetMin(ms) * 60000; }
  function ukHM(ms) { var t = ukNow(ms); return pad(t.h) + ":" + pad(t.m); }
  function nowHM() { return ukHM(Date.now()); }
  function ukToday() { return ukNow().day; }
  function ukDayShift(day, n) { var a = day.split("-"); return new Date(Date.UTC(+a[0], +a[1] - 1, +a[2] + n)).toISOString().slice(0, 10); }
  function dowOf(day) { var a = day.split("-"); return new Date(Date.UTC(+a[0], +a[1] - 1, +a[2])).getUTCDay(); }
  var UKTZ = "Europe/London", INTZ = "Asia/Kolkata";
  function fmtZ(ms, tz) { try { return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(ms)).replace(/\s?([ap])m/i, function (m, c) { return " " + c.toUpperCase() + "M"; }); } catch (e) { return ""; } }
  function dayZ(ms, tz) { try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms)); } catch (e) { return ""; } }
  function shortDayZ(ms, tz) { try { return new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(new Date(ms)); } catch (e) { return ""; } }
  function fmt12hm(hm) { var t = String(hm).split(":"), h = +t[0]; return ((h % 12) || 12) + ":" + t[1] + (h < 12 ? " AM" : " PM"); }
  function normRoute(r) { return String(r || "").replace(/\s+/g, "").toUpperCase(); }
  function prettyDate(s) { var a = s.split("-"); return new Date(+a[0], +a[1] - 1, +a[2]).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }); }
  function uid() { return "e" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  /* UK punctuality standard: on time is up to 1 minute early and up to 5 minutes 59 seconds late */
  function cat(d) { return d < -1 ? "early" : d > 5 ? "late" : "ok"; }
  function chip(d) {
    var c = cat(d);
    return '<span class="chip ' + (c === "ok" ? "c-good" : c === "early" ? "c-early" : d > 10 ? "c-bad" : "c-warn") + '">' + dtxt(d) + " min</span>";
  }
  function allStops() { return PRESET.concat(state.stops); }
  function stopName(id) { var s = allStops().filter(function (x) { return x.id === id; })[0]; return s ? s.name : id; }
  function median(a) { if (!a.length) return 0; var s = a.slice().sort(function (x, y) { return x - y; }); var m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function pct(a, p) { if (!a.length) return 0; var s = a.slice().sort(function (x, y) { return x - y; }); return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p / 100 * s.length) - 1))]; }
  function avg(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function fixMsg(m) { var e = $("#jFixMsg"); e.textContent = m; clearTimeout(fixMsg.h); fixMsg.h = setTimeout(function () { e.textContent = ""; }, 6000); }
  var lastPrev = {};
  function toastUndo(msg, fn) {
    var t = $("#toast"); t.textContent = msg + " ";
    var b = document.createElement("button"); b.type = "button"; b.className = "toast-undo"; b.textContent = "Undo";
    b.addEventListener("click", function () { t.hidden = true; clearTimeout(toast.h); fn(); });
    t.appendChild(b); t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 9000);
  }
  function toast(msg) { var t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 3200); }

  function data() { return state.entries; }

  /* ---------- stats ---------- */
  function analyse(rows) {
    var ok = rows.filter(function (e) { return !e.missed && e.actual; });
    var d = ok.map(function (e) { return diff(e.sched, e.actual); });
    var o = { n: ok.length, miss: rows.filter(function (e) { return e.missed; }).length, d: d };
    o.on = d.filter(function (x) { return cat(x) === "ok"; }).length;
    o.early = d.filter(function (x) { return cat(x) === "early"; }).length;
    o.late = d.filter(function (x) { return cat(x) === "late"; }).length;
    o.avg = avg(d); o.med = median(d); o.p80 = pct(d, 80); o.p10 = pct(d, 10);
    o.worst = d.length ? Math.max.apply(null, d) : 0;
    var withPred = ok.filter(function (e) { return e.pred; });
    o.pn = withPred.length;
    o.appErr = avg(withPred.map(function (e) { return Math.abs(diff(e.pred, e.actual)); }));
    o.ttErr = avg(withPred.map(function (e) { return Math.abs(diff(e.sched, e.actual)); }));
    o.appCloser = withPred.filter(function (e) { return Math.abs(diff(e.pred, e.actual)) < Math.abs(diff(e.sched, e.actual)); }).length;
    o.appTie = withPred.filter(function (e) { return Math.abs(diff(e.pred, e.actual)) === Math.abs(diff(e.sched, e.actual)); }).length;
    o.appWithin2 = withPred.filter(function (e) { return Math.abs(diff(e.pred, e.actual)) <= 2; }).length;
    o.appBias = avg(withPred.map(function (e) { return diff(e.pred, e.actual); }));
    return o;
  }
  function pc(a, b) { return b ? Math.round(a / b * 100) : 0; }

  /* ---------- selects ---------- */
  function fillStops() {
    var html = allStops().map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + (s.ok === 0 ? " (unchecked code)" : "") + "</option>"; }).join("");
    ["#wStop", "#lStop", "#pStop", "#cStop"].forEach(function (id) { var el = $(id), v = el.value; el.innerHTML = html; if (v) el.value = v; });
    if (typeof boardStop === "function") { var bs = boardStop(); if (bs && !$("#wStop").dataset.touched) $("#wStop").value = bs; }
    updateLive();
  }
  function updateLive() { $("#wLive").href = "https://bustimes.org/stops/" + encodeURIComponent($("#wStop").value); }
  function fillRoutes() {
    var set = {};
    data().forEach(function (e) { set[e.route] = 1; });
    var el = $("#fRoute"), v = el.value || "ALL";
    el.innerHTML = '<option value="ALL">All routes</option>' + Object.keys(set).sort().map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + "</option>"; }).join("");
    el.value = set[v] || v === "ALL" ? v : "ALL";
  }

  /* ---------- renderers ---------- */
  function renderBlind() {
    var el = $("#blind");
    var w = state.watch.slice().sort(function (a, b) { return toMin(a.sched) - toMin(b.sched); })[0];
    if (!w) {
      el.className = "blind idle";
      el.innerHTML = '<div><div class="dest">Not in service</div><div class="where">Add a bus below to start watching it</div></div>';
      return;
    }
    el.className = "blind";
    var gap = w.pred ? diff(w.sched, w.pred) : null;
    el.innerHTML = '<div class="rt">' + esc(w.route) + "</div>" +
      '<div><div class="dest">' + esc(w.dest || "Waiting") + '</div><div class="where">' + esc(stopName(w.stop)) + "</div></div>" +
      '<div class="times"><span>Timetable <b>' + esc(w.sched) + "</b></span>" +
      (w.pred ? "<span>App <b>" + esc(w.pred) + "</b> (" + dtxt(gap) + ")</span>" : "<span>No app time</span>") + "</div>";
  }
  function renderWatch() {
    var el = $("#watchlist");
    if (!state.watch.length) { el.innerHTML = '<div class="empty">Nothing being watched. Add the next bus above.</div>'; return; }
    el.innerHTML = state.watch.slice().sort(function (a, b) { return toMin(a.sched) - toMin(b.sched); }).map(function (w) {
      return '<div class="card" data-id="' + esc(w.id) + '"><div class="head"><span class="route">' + esc(w.route) + "</span><span><b>" + esc(w.dest || "") +
        '</b><div class="meta">' + esc(stopName(w.stop)) + '</div></span></div><div class="t"><span>Timetable ' + esc(w.sched) + "</span>" +
        (w.pred ? "<span>App " + esc(w.pred) + "</span>" : "") + '</div><div class="btns">' +
        '<button class="btn" data-act="here">It\'s here</button>' +
        '<input type="time" aria-label="Actual arrival time" data-field="t" style="width:auto">' +
        '<button class="btn ghost small" data-act="set">Save that time</button>' +
        '<button class="btn danger small" data-act="miss">Never came</button>' +
        '<button class="btn ghost small" data-act="drop">Stop watching</button></div></div>';
    }).join("");
  }
  function entryRow(e) {
    if (e.missed) return '<div class="card"><div class="head"><span class="route">' + esc(e.route) + '</span><span><b>Did not turn up</b><div class="meta">' + esc(prettyDate(e.date)) + " · " + esc(stopName(e.stop)) + " · due " + esc(e.sched) + "</div></span></div></div>";
    var d = diff(e.sched, e.actual);
    return '<div class="card"><div class="head"><span class="route">' + esc(e.route) + "</span><span><b>" + esc(e.dest || "") + '</b><div class="meta">' + esc(prettyDate(e.date)) + " · " + esc(stopName(e.stop)) + "</div></span> " + chip(d) +
      '</div><div class="t"><span>Timetable ' + esc(e.sched) + "</span>" + (e.pred ? "<span>App " + esc(e.pred) + "</span>" : "") + "<span>Actual " + esc(e.actual) + "</span></div></div>";
  }
  function renderRecent() {
    var rows = state.entries.slice().sort(function (a, b) { return (b.date + b.actual) < (a.date + a.actual) ? -1 : 1; }).slice(0, 4);
    $("#recent").innerHTML = rows.length ? rows.map(entryRow).join("") : '<div class="empty">Nothing logged yet. Your first real bus will appear here.</div>';
  }
  function bar(label, n, total, cls) {
    var w = total ? Math.round(n / total * 100) : 0;
    return '<div class="bar"><span>' + esc(label) + '</span><span class="track"><span class="fill ' + cls + '" style="display:block;width:' + w + '%"></span></span><span class="n">' + w + "%</span></div>";
  }
  function renderStats() {
    var range = $("#fRange").value, route = $("#fRoute").value;
    var rows = data();
    if (range !== "all") { var ls = ukDayShift(ukToday(), -(+range)); rows = rows.filter(function (e) { return e.date >= ls; }); }
    if (route !== "ALL") rows = rows.filter(function (e) { return e.route === route; });
    var a = analyse(rows), out = "";
    if (!state.entries.length) { $("#statsBody").innerHTML = '<div class="empty"><b>No buses logged yet.</b><br>Watch a bus on the Today tab and tap "It\'s here" when it arrives, or log an earlier one. Reliability figures appear here once there are real arrivals. Nothing on this tab is example data.</div>'; return; }
    if (!a.n) { $("#statsBody").innerHTML = out + '<div class="empty">No arrivals logged for this period.</div>'; return; }
    out += '<div class="sum">' +
      '<div><div class="k">On time</div><div class="v">' + pc(a.on, a.n) + '%</div><div class="s">' + a.n + " buses</div></div>" +
      '<div><div class="k">Avg delay</div><div class="v">' + dtxt(r1(a.avg)) + '</div><div class="s">minutes, median ' + dtxt(a.med) + "</div></div>" +
      '<div><div class="k">Worst</div><div class="v">' + dtxt(a.worst) + '</div><div class="s">minutes late</div></div>' +
      '<div><div class="k">No-shows</div><div class="v">' + a.miss + '</div><div class="s">' + pc(a.miss, a.n + a.miss) + "% of trips</div></div></div>";
    out += '<div class="block"><h3>Is the app any better than the timetable?</h3>';
    if (a.pn >= 3) {
      var better = pc(a.appCloser, a.pn);
      out += '<p>Over <b>' + a.pn + "</b> buses with an app time, the app was off by <b>" + r1(a.appErr) + " min</b> on average. The printed timetable was off by <b>" + r1(a.ttErr) + " min</b>. " +
        (a.appErr < a.ttErr ? "The app is the better guide" : a.appErr > a.ttErr ? "The timetable beat the app" : "They are level") +
        ", closer on " + better + "% of buses" + (a.appTie ? " (tied on " + pc(a.appTie, a.pn) + "%)" : "") + ". The app was within 2 minutes " + pc(a.appWithin2, a.pn) + "% of the time" +
        (Math.abs(a.appBias) >= 0.5 ? " and tends to be " + (a.appBias > 0 ? "optimistic by about " : "pessimistic by about ") + r1(Math.abs(a.appBias)) + " min." : ".") + "</p>";
    } else out += '<p class="hint">Enter the app\'s time when you add a bus. After three or more, the comparison appears here.</p>';
    out += "</div>";
    out += '<div class="block"><h3>How late do they run?</h3><div class="bars">' +
      bar("Early (2+ min)", a.d.filter(function (x) { return x <= -2; }).length, a.n, "f-early") +
      bar("Spot on (−1 to 1)", a.d.filter(function (x) { return x >= -1 && x <= 1; }).length, a.n, "f-good") +
      bar("2 to 5 min late", a.d.filter(function (x) { return x >= 2 && x <= 5; }).length, a.n, "f-good") +
      bar("6 to 10 min late", a.d.filter(function (x) { return x >= 6 && x <= 10; }).length, a.n, "f-warn") +
      bar("11+ min late", a.d.filter(function (x) { return x >= 11; }).length, a.n, "f-bad") + "</div>" +
      '<p class="hint">On time follows the UK standard: no more than 1 minute early or 5 minutes 59 seconds late.</p></div>';
    var byH = {};
    rows.forEach(function (e) { if (e.missed || !e.actual) return; var h = Math.floor(toMin(e.sched) / 60); (byH[h] = byH[h] || []).push(diff(e.sched, e.actual)); });
    var hs = Object.keys(byH).map(Number).sort(function (x, y) { return x - y; });
    if (hs.length) {
      var mx = Math.max.apply(null, hs.map(function (h) { return Math.max(avg(byH[h]), 1); }));
      out += '<div class="block"><h3>Which times of day are worst?</h3><div class="hours" role="img" aria-label="Average delay in minutes by scheduled hour">' +
        hs.map(function (h) { var v = avg(byH[h]); var c = v > 5 ? "f-bad" : v > 2 ? "f-warn" : v < -1 ? "f-early" : "f-good";
          return '<div class="col" title="' + pad(h) + ':00, ' + byH[h].length + ' buses"><span>' + dtxt(Math.round(v)) + '</span><span class="b ' + c + '" style="height:' + Math.max(3, Math.round(Math.max(v, 0) / mx * 100)) + 'px"></span></div>'; }).join("") +
        '</div><div class="hours-labels">' + hs.map(function (h) { return "<span>" + pad(h) + "h</span>"; }).join("") + '</div><p class="hint">Average delay in minutes, grouped by the hour the bus was due.</p></div>';
    }
    var byR = {};
    rows.forEach(function (e) { (byR[e.route] = byR[e.route] || []).push(e); });
    var rt = Object.keys(byR).map(function (k) { return { r: k, a: analyse(byR[k]) }; }).sort(function (x, y) { return y.a.n - x.a.n; });
    out += '<div class="block"><h3>By route</h3><div class="scroll"><table><thead><tr><th>Route</th><th class="num">Buses</th><th class="num">On time</th><th class="num">Avg</th><th class="num">Worst</th><th class="num">No-show</th></tr></thead><tbody>' +
      rt.map(function (x) { return "<tr><td><b>" + esc(x.r) + '</b></td><td class="num">' + x.a.n + '</td><td class="num">' + pc(x.a.on, x.a.n) + '%</td><td class="num">' + dtxt(r1(x.a.avg)) + '</td><td class="num">' + dtxt(x.a.worst) + '</td><td class="num">' + x.a.miss + "</td></tr>"; }).join("") +
      "</tbody></table></div></div>";
    $("#statsBody").innerHTML = out;
  }
  function renderPlan() {
    var route = normRoute($("#pRoute").value), stop = $("#pStop").value, t = $("#pTime").value, walk = Math.max(0, +$("#pWalk").value || 0);
    var el = $("#planOut");
    if (!route || !t) { el.innerHTML = '<div class="empty">Enter a route and the timetable time to get a leave-home time.</div>'; return; }
    var rows = data().filter(function (e) { return e.route === route; });
    var scope = "this route";
    var atStop = rows.filter(function (e) { return e.stop === stop; });
    if (atStop.length >= 4) { rows = atStop; scope = "this route at this stop"; }
    var a = analyse(rows);
    var out = "";
    if (!a.n) {
      el.innerHTML = out + '<div class="plan"><h3>No history for ' + esc(route) + ' yet</h3><p>Going by the timetable: be at the stop by <b class="mono">' + fromMin(toMin(t) - 1) + "</b>, so leave home by <b class=\"mono\">" + fromMin(toMin(t) - 1 - walk) + "</b>.</p></div>";
      return;
    }
    var stopBy = toMin(t) + Math.min(a.p10, 0) - 1;
    var leave = stopBy - walk;
    var low = a.n < 5 ? '<p class="hint">Only ' + a.n + " logged so far, so treat this as a rough guide.</p>" : "";
    el.innerHTML = out + '<div class="plan"><div class="k hint">Leave home by</div><div class="big mono">' + fromMin(leave) + '</div>' +
      '<div class="steps"><div><div class="k">Be at the stop by</div><b class="mono">' + fromMin(stopBy) + '</b></div>' +
      '<div><div class="k">Usually arrives</div><b class="mono">' + fromMin(toMin(t) + Math.round(a.med)) + '</b> <span class="muted">(' + dtxt(Math.round(a.med)) + ")</span></div>" +
      '<div><div class="k">8 in 10 are here by</div><b class="mono">' + fromMin(toMin(t) + a.p80) + '</b> <span class="muted">(' + dtxt(a.p80) + ")</span></div>" +
      '<div><div class="k">Never showed up</div><b>' + pc(a.miss, a.n + a.miss) + "%</b></div></div>" +
      '<p class="hint">Based on ' + a.n + " logged buses on " + scope + ". The stop time allows for the earliest buses you have seen, plus a minute in hand.</p>" + low + "</div>";
  }
  function renderStops() {
    var rows = state.entries;
    $("#stopList").innerHTML = allStops().map(function (s) {
      var a = analyse(rows.filter(function (e) { return e.stop === s.id; }));
      var custom = state.stops.some(function (x) { return x.id === s.id; });
      return '<div class="card"><div class="head"><span><b>' + esc(s.name) + '</b><div class="meta mono">' + esc(s.id) + (s.ok === 0 ? ' · <span class="chip c-warn">unchecked</span>' : "") + "</div></span>" +
        (a.n ? '<span class="chip ' + (pc(a.on, a.n) >= 70 ? "c-good" : pc(a.on, a.n) >= 50 ? "c-warn" : "c-bad") + '">' + pc(a.on, a.n) + "% on time · " + a.n + " logged</span>" : '<span class="meta">No buses logged here</span>') +
        '</div><div class="btns"><a class="btn small" style="text-decoration:none" target="_blank" rel="noopener" href="https://bustimes.org/stops/' + encodeURIComponent(s.id) + '">Live times ↗</a>' +
        (custom ? '<button class="btn danger small" data-rm="' + esc(s.id) + '">Remove</button>' : "") + "</div></div>";
    }).join("");
  }
  var delArm = null;
  function renderHistory() {
    var rows = state.entries.slice().sort(function (a, b) { return (b.date + b.sched) < (a.date + a.sched) ? -1 : 1; });
    if (!rows.length) { $("#histBody").innerHTML = '<div class="empty">Nothing here yet. Your logged buses will list here, newest first.</div>'; return; }
    $("#histBody").innerHTML = '<div class="scroll"><table><thead><tr><th>Date</th><th>Route</th><th>Stop</th><th class="num">Timetable</th><th class="num">App</th><th class="num">Actual</th><th>Result</th><th></th></tr></thead><tbody>' +
      rows.map(function (e) {
        return "<tr><td>" + esc(prettyDate(e.date)) + "</td><td><b>" + esc(e.route) + "</b></td><td>" + esc(stopName(e.stop)) + '</td><td class="num">' + esc(e.sched) + '</td><td class="num">' + esc(e.pred || "–") + '</td><td class="num">' + esc(e.missed ? "–" : e.actual) + "</td><td>" +
          (e.missed ? '<span class="chip c-bad">No-show</span>' : chip(diff(e.sched, e.actual))) + '</td><td><button class="btn ghost small" data-del="' + esc(e.id) + '">' + (delArm === e.id ? "Sure?" : "Delete") + "</button></td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  function renderStoreNote() {
    $("#storeNote").textContent = storeOK ? "Saved automatically in this browser." : "This browser is not keeping data between visits. Copy an export before you close the page.";
  }
  function renderAll() { renderCommute(); renderBlind(); renderWatch(); renderRecent(); fillRoutes(); renderStats(); renderPlan(); renderStops(); renderHistory(); if (typeof renderTop === "function") renderTop(); }

  /* ---------- recording ---------- */
  function expireWatch(quiet) {
    var day = ukToday(), n = state.watch.length;
    state.watch = state.watch.filter(function (w) { return w.date === day; });
    var gone = n - state.watch.length;
    if (gone) { save(); renderBlind(); renderWatch(); if (!quiet) toast("Cleared " + gone + " watched bus" + (gone > 1 ? "es" : "") + " from earlier days"); }
  }
  function record(w, actual, missed) {
    if (w.date !== ukToday()) { expireWatch(); return; }
    state.entries.push({ id: uid(), date: w.date || ukToday(), route: w.route, dest: w.dest || "", stop: w.stop, sched: w.sched, pred: w.pred || "", actual: missed ? "" : actual, missed: !!missed });
    state.watch = state.watch.filter(function (x) { return x.id !== w.id; });
    save(); renderAll();
    toast(missed ? "Logged: " + w.route + " did not come" : "Logged " + w.route + ": " + dtxt(diff(w.sched, actual)) + " min vs timetable");
  }

  /* ---------- events ---------- */
  $("#watchForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    state.watch.push({ id: uid(), date: ukToday(), route: normRoute($("#wRoute").value), dest: $("#wDest").value.trim(), stop: $("#wStop").value, sched: $("#wSched").value, pred: $("#wPred").value });
    $("#wPred").value = ""; $("#wSched").value = "";
    save(); renderBlind(); renderWatch(); toast("Watching route " + state.watch[state.watch.length - 1].route);
  });
  $("#wStop").addEventListener("change", updateLive);
  $("#watchlist").addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b) return;
    var card = b.closest(".card"); var w = state.watch.filter(function (x) { return x.id === card.dataset.id; })[0]; if (!w) return;
    var act = b.dataset.act;
    if (act === "here") record(w, nowHM(), false);
    else if (act === "set") { var v = card.querySelector('[data-field="t"]').value; if (!v) { toast("Pick the time it arrived first"); return; } record(w, v, false); }
    else if (act === "miss") record(w, "", true);
    else if (act === "drop") { state.watch = state.watch.filter(function (x) { return x.id !== w.id; }); save(); renderBlind(); renderWatch(); }
  });
  $("#logForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var missed = $("#lMissed").checked, actual = $("#lActual").value;
    if (!missed && !actual) { toast("Enter when it came, or tick that it never came"); return; }
    state.entries.push({ id: uid(), date: $("#lDate").value, route: normRoute($("#lRoute").value), dest: $("#lDest").value.trim(), stop: $("#lStop").value, sched: $("#lSched").value, pred: $("#lPred").value, actual: missed ? "" : actual, missed: missed });
    ["#lRoute", "#lDest", "#lSched", "#lPred", "#lActual"].forEach(function (s) { $(s).value = ""; }); $("#lMissed").checked = false;
    save(); renderAll(); toast("Saved to history");
  });
  $("#stopForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var code = $("#sCode").value.trim();
    if (allStops().some(function (s) { return s.id === code; })) { toast("That stop is already in the list"); return; }
    state.stops.push({ id: code, name: $("#sName").value.trim() });
    $("#sName").value = ""; $("#sCode").value = "";
    save(); fillStops(); renderStops(); toast("Stop added");
  });
  $("#stopList").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-rm]"); if (!b) return;
    state.stops = state.stops.filter(function (s) { return s.id !== b.dataset.rm; });
    save(); fillStops(); renderStops();
  });
  $("#histBody").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-del]"); if (!b) return;
    var id = b.dataset.del;
    if (delArm === id) { state.entries = state.entries.filter(function (e) { return e.id !== id; }); delArm = null; save(); renderAll(); return; }
    delArm = id; renderHistory();
    setTimeout(function () { if (delArm === id) { delArm = null; renderHistory(); } }, 3000);
  });
  ["#fRange", "#fRoute"].forEach(function (s) { $(s).addEventListener("change", renderStats); });
  ["#pRoute", "#pStop", "#pTime", "#pWalk"].forEach(function (s) { $(s).addEventListener("input", renderPlan); });
  $("#btnExport").addEventListener("click", function () {
    var box = $("#dataBox"); box.value = JSON.stringify(state);
    box.focus(); box.select();
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(function () { toast("Copied to clipboard"); }, function () { toast("Select the text and copy it"); });
    else toast("Select the text and copy it");
  });
  $("#btnImport").addEventListener("click", function () {
    try {
      var p = JSON.parse($("#dataBox").value);
      var have = {}; state.entries.forEach(function (e) { have[e.id] = 1; });
      var added = 0;
      (p.entries || []).forEach(function (e) { if (e && e.id && e.route && e.sched && !have[e.id]) { state.entries.push(e); added++; } });
      (p.stops || []).forEach(function (s) { if (s && s.id && !allStops().some(function (x) { return x.id === s.id; })) state.stops.push(s); });
      (p.commutes || []).forEach(function (c) { if (c && c.id && c.route && c.time && !state.commutes.some(function (x) { return x.id === c.id; })) state.commutes.push(c); });
      (p.journeys || []).forEach(function (j) { if (j && j.id && j.date && !state.journeys.some(function (x) { return x.id === j.id; })) state.journeys.push(j); });
      save(); fillStops(); renderAll(); toast("Imported " + added + " buses");
    } catch (e) { toast("That text is not a valid export"); }
  });

  /* ---------- tabs ---------- */
  var TABS = ["today", "stats", "plan", "stops", "trips", "history"];
  function showTab(name) {
    if (TABS.indexOf(name) < 0) name = "today";
    TABS.forEach(function (t) { $("#tab-" + t).hidden = t !== name; });
    document.querySelectorAll("#tabs button").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.tab === name ? "true" : "false"); });
  }
  $("#tabs").addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (!b) return; location.hash = b.dataset.tab; showTab(b.dataset.tab); });
  window.addEventListener("hashchange", function () { showTab(location.hash.slice(1)); });

  /* ---------- commute ---------- */
  function renderCommute() {
    var el = $("#commuteList");
    if (!state.commutes.length) { el.innerHTML = '<div class="empty">No regular bus saved yet. Use "Save a regular bus" below.</div>'; return; }
    el.innerHTML = state.commutes.map(function (c) {
      var a = analyse(state.entries.filter(function (e) { return e.route === c.route && e.stop === c.stop; }));
      var info = a.n >= 3 ? '<span class="chip ' + (pc(a.on, a.n) >= 70 ? "c-good" : pc(a.on, a.n) >= 50 ? "c-warn" : "c-bad") + '">' + pc(a.on, a.n) + '% on time · usually ' + dtxt(Math.round(a.med)) + ' min</span>' : '<span class="meta">Stats appear after 3 logged buses</span>';
      return '<div class="card" data-cid="' + esc(c.id) + '"><div class="head"><span class="route">' + esc(c.route) + '</span><span><b>' + esc(c.name) + (c.dest ? ' · ' + esc(c.dest) : '') + '</b><div class="meta">' + esc(stopName(c.stop)) + ' · due ' + esc(c.time) + '</div></span>' + info + '</div><div class="btns"><button class="btn small" data-cact="watch">Watch today\'s bus</button><button class="btn danger small" data-cact="rm">Remove</button></div></div>';
    }).join("");
  }
  $("#commuteList").addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b) return;
    var id = b.closest(".card").dataset.cid;
    var c = state.commutes.filter(function (x) { return x.id === id; })[0]; if (!c) return;
    if (b.dataset.cact === "rm") { state.commutes = state.commutes.filter(function (x) { return x.id !== id; }); save(); renderCommute(); return; }
    var day = ukToday();
    if (state.watch.some(function (w) { return w.cid === id && w.date === day; })) { toast("Already watching today's " + c.route); return; }
    state.watch.push({ id: uid(), cid: id, date: day, route: c.route, dest: c.dest || "", stop: c.stop, sched: c.time, pred: "" });
    save(); renderBlind(); renderWatch(); toast("Watching " + c.name + " (" + c.route + " at " + c.time + ")");
  });
  $("#commuteForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    state.commutes.push({ id: uid(), name: $("#cName").value.trim(), route: normRoute($("#cRoute").value), dest: $("#cDest").value.trim(), stop: $("#cStop").value, time: $("#cTime").value });
    ["#cName", "#cRoute", "#cDest", "#cTime"].forEach(function (s) { $(s).value = ""; });
    save(); renderCommute(); toast("Regular bus saved");
  });
  $("#routeChips").addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b) return;
    $("#wRoute").value = b.dataset.route; $("#wSched").focus();
  });

  /* ---------- Scene and home-time reminders ---------- */
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function ukNow(ms) {
    var at = ms || Date.now();
    try {
      var o = {};
      new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false, year: "numeric", month: "2-digit", day: "2-digit" })
        .formatToParts(new Date(at)).forEach(function (p) { o[p.type] = p.value; });
      return { h: (+o.hour) % 24, m: +o.minute, wd: o.weekday, day: o.year + "-" + o.month + "-" + o.day, dnum: +o.day, mon: MONTHS[(+o.month) - 1] };
    } catch (e) {
      var d = new Date(at);
      return { h: d.getHours(), m: d.getMinutes(), wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()], day: dateStr(d), dnum: d.getDate(), mon: MONTHS[d.getMonth()] };
    }
  }
  var dirOverride = null;
  function lineColour(r) {
    r = String(r || "").toUpperCase();
    if (/^(10|10A|11|11A|12)$/.test(r)) return "#d6368f";
    if (/^(14|14A|15|15A|16|16A)$/.test(r)) return "#2e9a4d";
    if (/^(20|21)$/.test(r)) return "#e8801c";
    if (/^(28|29|X29)$/.test(r)) return "#e6b800";
    if (/^(36|36A|36B|37|38|38A|39)$/.test(r)) return "#7c3fa8";
    return "#2350d6";
  }

  // ---- Norwich weather snapshot: typed in when the page is published, NOT a live feed ----
  var WSNAP = {"at":"2026-11-29T18:52:00Z","cond":"clear","tempC":5.8,"hiC":8.7,"loC":4.6,"pop":25,"raining":false,"windy":false};
  function wxAgeMin() { return Math.max(0, Math.round((Date.now() - Date.parse(WSNAP.at)) / 60000)); }
  function wxFresh() { return wxAgeMin() < 180; }
  function ageTxt(m) { return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 2880 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; }
  function wxCondName() { return WSNAP.raining ? "rain" : (WSNAP.cond === "clear" ? "clear" : "cloudy"); }
  function wxWords() {
    var c = WSNAP.cond, b = [];
    b.push(c === "clear" ? "clear and dry" : /rain|drizzle|shower/.test(c) ? "wet" : c === "partly_cloudy" ? "partly cloudy" : c === "snow" ? "snowy" : c === "fog" ? "foggy" : c);
    if (WSNAP.windy) b.push("windy");
    if (WSNAP.loC <= 2) b.push("freezing at times"); else if (WSNAP.hiC <= 9) b.push("cold"); else if (WSNAP.hiC >= 22) b.push("warm");
    return b.join(", ");
  }
  var WX_ICONS = {
    sun: '<svg viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="20" r="8" fill="#ffb21c"/><g stroke="#ffb21c" stroke-width="3" stroke-linecap="round"><path d="M20 4v4M20 32v4M4 20h4M32 20h4M8.7 8.7l2.8 2.8M28.5 28.5l2.8 2.8M31.3 8.7l-2.8 2.8M11.5 28.5l-2.8 2.8"/></g></svg>',
    moon: '<svg viewBox="0 0 40 40" width="40" height="40"><path d="M27 6a14 14 0 1 0 8 24A12 12 0 0 1 27 6Z" fill="#c9d4f0"/><circle cx="31" cy="12" r="1.6" fill="#ffd36b"/><circle cx="35" cy="20" r="1.2" fill="#ffd36b"/></svg>',
    part: '<svg viewBox="0 0 40 40" width="40" height="40"><circle cx="14" cy="14" r="6.5" fill="#ffb21c"/><g stroke="#ffb21c" stroke-width="2.6" stroke-linecap="round"><path d="M14 2.5v3M2.5 14h3M5.9 5.9l2 2M22.1 5.9l-2 2"/></g><path d="M12 32a6 6 0 0 1 .6-12 8 8 0 0 1 15.3 1.8A5.2 5.2 0 0 1 28 32Z" fill="#c9d4f0"/></svg>',
    cloud: '<svg viewBox="0 0 40 40" width="40" height="40"><path d="M10 30a7 7 0 0 1 .8-13.9 9.5 9.5 0 0 1 18.2 2.1A5.9 5.9 0 0 1 29 30Z" fill="#b9c6ea"/></svg>',
    rain: '<svg viewBox="0 0 40 40" width="40" height="40"><path d="M10 26a7 7 0 0 1 .8-13.9 9.5 9.5 0 0 1 18.2 2.1A5.9 5.9 0 0 1 29 26Z" fill="#9fb0dc"/><g stroke="#4f78ff" stroke-width="3" stroke-linecap="round"><path d="M13 30l-2 5M21 30l-2 5M29 30l-2 5"/></g></svg>',
    snow: '<svg viewBox="0 0 40 40" width="40" height="40"><path d="M10 26a7 7 0 0 1 .8-13.9 9.5 9.5 0 0 1 18.2 2.1A5.9 5.9 0 0 1 29 26Z" fill="#c9d4f0"/><g fill="#8fb2ff"><circle cx="13" cy="32" r="2"/><circle cx="21" cy="34" r="2"/><circle cx="29" cy="32" r="2"/></g></svg>'
  };
  function wxIconKey() {
    var c = WSNAP.cond;
    if (WSNAP.raining || /rain|drizzle|shower|storm/.test(c)) return "rain";
    if (c === "snow") return "snow";
    if (c === "clear") { var hh = ukNow().h; return (hh >= 17 || hh < 7) ? "moon" : "sun"; }
    if (c === "partly_cloudy") return "part";
    return "cloud";
  }
  function wxAnswer() {
    var w = WSNAP, sky = wxWords(), rng = Math.round(w.loC) + "–" + Math.round(w.hiC) + "°C", rain;
    if (w.raining) rain = "It is raining in Norwich right now.";
    else if (w.pop >= 60) rain = "Rain is likely (" + w.pop + "%).";
    else if (w.pop >= 30) rain = "There is a chance of rain (" + w.pop + "%).";
    else rain = "Rain is unlikely (" + w.pop + "%).";
    var cap = sky.charAt(0).toUpperCase() + sky.slice(1);
    return { head: cap + " today, " + rng + ".", rain: rain };
  }
  function wxAdvice() {
    var w = WSNAP, bits = [];
    if (w.raining || w.pop >= 40) bits.push("Take an umbrella or a waterproof jacket.");
    if (w.windy) bits.push("It is gusty, so hold on to the umbrella.");
    if (w.loC <= 2) bits.push("Near freezing, so wrap up warm and watch for ice at the stop.");
    else if (w.hiC <= 9) bits.push("Wear a warm coat.");
    else if (w.hiC >= 22) bits.push("Warm day, so light clothes are fine.");
    if (!bits.length) bits.push("No special gear needed.");
    return bits.join(" ");
  }
  function wxCard() {
    var card = $("#wxCard"), fresh = wxFresh(), at = Date.parse(WSNAP.at), age = ageTxt(wxAgeMin()), ans = wxAnswer();
    card.hidden = false; card.classList.toggle("stale", !fresh);
    $("#wxIcon").innerHTML = WX_ICONS[wxIconKey()];
    $("#wxBadge").textContent = fresh ? (WSNAP.live ? "Live" : "Snapshot") : "Not live";
    $("#wxBadge").className = "wx-badge " + (fresh ? (WSNAP.live ? "live" : "snap") : "old");
    $("#wxBig").textContent = (fresh ? "" : "Last update " + age + ". ") + ans.head + " " + ans.rain;
    $("#wxTemp").textContent = Math.round(WSNAP.tempC) + "°C " + (fresh ? "right now" : "then") + " · " + WSNAP.pop + "% chance of rain today";
    $("#wxAdvice").textContent = wxAdvice();
    $("#wxRows").hidden = !(WSNAP.inTxt && WSNAP.homeTxt);
    if (WSNAP.inTxt) { $("#wxIn").textContent = WSNAP.inTxt; $("#wxHome").textContent = WSNAP.homeTxt || ""; }
    $("#wxAge").textContent = WSNAP.live
      ? "Live forecast from Open-Meteo, updated " + fmtZ(at, UKTZ) + " UK (" + age + "). It refreshes every 20 minutes while this page is open."
      : (fresh ? "Snapshot taken " : "Not live. Last update taken ") + shortDayZ(at, UKTZ) + ", " + fmtZ(at, UKTZ) + " UK (" + age + "). It only changes when this page is republished, and it covers the day overall, not hour by hour. Opened from GitHub Pages, this page fetches the live forecast itself.";
    $("#sceneWxNote").textContent = $("#sceneWx").value === "live" ? (fresh ? "Ride weather follows the last Norwich update (" + age + ")." : "The last Norwich update is " + age + ", too old to use, so the ride shows simulated weather.") : "Ride weather is simulated.";
    return true;
  }
  // Live forecast: works on a normal website (GitHub Pages). Inside Claude the page cannot reach other sites, so it keeps the snapshot.
  function wxCondFromCode(c) {
    if (c === 0 || c === 1) return "clear"; if (c === 2) return "partly_cloudy"; if (c === 3) return "cloudy";
    if (c === 45 || c === 48) return "fog"; if ((c >= 71 && c <= 77) || c === 85 || c === 86) return "snow";
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95) return "rain"; return "cloudy";
  }
  function wxWindow(h, h0, h1) {
    var idx = [], i;
    for (i = 0; i < h.time.length; i++) { var hr = +h.time[i].slice(11, 13); if (hr >= h0 && hr < h1) idx.push(i); }
    if (!idx.length) return "";
    var pop = 0, mm = 0, tmin = 99, tmax = -99, wet = [], worst = "clear", rank = { clear: 0, partly_cloudy: 1, cloudy: 2, fog: 2, snow: 3, rain: 4 };
    idx.forEach(function (k) {
      pop = Math.max(pop, h.precipitation_probability[k] || 0); mm += h.precipitation[k] || 0;
      tmin = Math.min(tmin, h.temperature_2m[k]); tmax = Math.max(tmax, h.temperature_2m[k]);
      var c = wxCondFromCode(h.weather_code[k]); if (rank[c] > rank[worst]) worst = c;
      if ((h.precipitation[k] || 0) >= 0.2) wet.push(h.time[k].slice(11, 16));
    });
    var kind = { clear: "Clear", partly_cloudy: "Partly cloudy", cloudy: "Cloudy", fog: "Foggy", snow: "Snowy", rain: "Rainy" }[worst];
    var t = kind + ", " + Math.round(tmin) + "–" + Math.round(tmax) + "°C. ";
    t += wet.length ? "Rain likely around " + wet[0] + "–" + wet[wet.length - 1] + " (up to " + pop + "%)." : (pop >= 30 ? pop + "% chance of rain." : "Looking dry.");
    return t;
  }
  function wxLive() {
    if (typeof fetch !== "function") return;
    var ac = typeof AbortController === "function" ? new AbortController() : null, to = ac ? setTimeout(function () { ac.abort(); }, 8000) : 0;
    var url = "https://api.open-meteo.com/v1/forecast?latitude=52.63&longitude=1.30&current=temperature_2m,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m&wind_speed_unit=mph&timezone=Europe%2FLondon&forecast_days=1";
    fetch(url, ac ? { signal: ac.signal } : {}).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (d) {
      clearTimeout(to);
      var h = d.hourly, cur = d.current; if (!h || !cur || !h.time || h.time.length < 20) return;
      var hrs = [], i, hi = -99, lo = 99, pop = 0, gust = 0, wind = 0, code = 0;
      for (i = 0; i < h.time.length; i++) {
        var hr = +h.time[i].slice(11, 13); if (hr < 6 || hr >= 22) continue;
        hi = Math.max(hi, h.temperature_2m[i]); lo = Math.min(lo, h.temperature_2m[i]);
        pop = Math.max(pop, h.precipitation_probability[i] || 0); gust = Math.max(gust, h.wind_gusts_10m[i] || 0); wind = Math.max(wind, h.wind_speed_10m[i] || 0);
      }
      WSNAP = { at: new Date().toISOString(), cond: wxCondFromCode(cur.weather_code), tempC: cur.temperature_2m, hiC: hi, loC: lo, pop: Math.round(pop),
        raining: (cur.precipitation || 0) > 0, windy: wind >= 20 || gust >= 30, live: true, inTxt: wxWindow(h, 8, 10), homeTxt: wxWindow(h, 17, 20) };
      wxCard(); if (typeof sceneTick === "function") sceneTick();
    }).catch(function () { clearTimeout(to); });
  }

  // ---- daily fun touch, changes each UK day ----
  var FUN = [
    ["Did you know", "Norwich Cathedral's spire is 96 m, the second tallest in England after Salisbury."],
    ["Did you know", "Wymondham Abbey has two towers because monks and townspeople once argued over who owned the church."],
    ["Did you know", "Norwich Market is one of the biggest open-air markets in the UK and has traded on the same spot for about 900 years."],
    ["Did you know", "Norwich has been called a city of 'a pub for every day of the year and a church for every Sunday'."],
    ["Did you know", "Norwich Castle keep was built in the 12th century and later served as a prison."],
    ["Did you know", "Elm Hill in Norwich is one of the best preserved medieval streets in the country."],
    ["Did you know", "Wymondham's Market Cross, built in 1617, is raised on timber legs."],
    ["Little challenge", "Spot three different bus colours on today's ride."],
    ["Little challenge", "Notice one thing on the way to work that you have never noticed before."],
    ["Little challenge", "Look up from your phone for one full stop and notice something you haven't seen before."],
    ["Today's thought", "A commute is a free 30 minutes. Podcast, playlist or nothing at all, it's yours."],
    ["Today's thought", "Small wins count. Making the bus is one."]
  ];
  function funTick() {
    var t = ukNow(), n = 0, i, d = String(t.day), di = dayInfoWith(state.settings, t.day);
    for (i = 0; i < d.length; i++) n = (n * 31 + d.charCodeAt(i)) % 9973;
    var f = FUN[n % FUN.length], eye = f[0], txt = f[1];
    if (di.type === "weekend") { eye = "Weekend"; txt = "No work bus to catch today. Enjoy it, Prasad."; }
    else if (di.type === "bank") { eye = "Bank holiday"; txt = di.label.replace("Bank holiday: ", "") + ". Buses usually run a reduced timetable, so check before travelling."; }
    else if (di.type === "off") { eye = "Day off"; txt = "Enjoy the day off, Prasad."; }
    else if (t.wd === "Fri" && t.h >= 15) { eye = "It's Friday"; txt = "Last bus home of the working week. Weekend starts at the next stop."; }
    else if (t.wd === "Mon" && t.h < 12) { eye = "Monday"; txt = "One bus at a time. You've got this, Prasad."; }
    $("#funEye").textContent = eye; $("#funTxt").textContent = txt;
  }

  // ---- work days, bank holidays and days off ----
  // England and Wales bank holidays, from https://www.gov.uk/bank-holidays (checked 28 Nov 2026). Later years must be added by hand as days off.
  var BANK = {
    "2026-12-25": "Christmas Day", "2026-12-28": "Boxing Day (substitute day)",
    "2027-01-01": "New Year's Day", "2027-03-26": "Good Friday", "2027-03-29": "Easter Monday", "2027-05-03": "Early May bank holiday",
    "2027-05-31": "Spring bank holiday", "2027-08-30": "Summer bank holiday", "2027-12-27": "Christmas Day (substitute day)", "2027-12-28": "Boxing Day (substitute day)",
    "2026-01-01": "New Year's Day", "2026-04-03": "Good Friday", "2026-04-06": "Easter Monday", "2026-05-04": "Early May bank holiday",
    "2026-05-25": "Spring bank holiday", "2026-08-31": "Summer bank holiday"
  };
  function dayInfoWith(set, day) {
    var off = (set && set.daysOff) || [], wd = (set && set.workDays) || [1, 2, 3, 4, 5];
    if (off.indexOf(day) >= 0) return { type: "off", label: "Day off" };
    if (BANK[day]) return { type: "bank", label: "Bank holiday: " + BANK[day] };
    var dw = dowOf(day);
    if (wd.indexOf(dw) < 0) return { type: "weekend", label: (dw === 0 || dw === 6) ? "Weekend" : "Not a work day" };
    return { type: "work", label: "Working day" };
  }
  function jdirDefault() { return ukNow().h < 13 ? "work" : "home"; }
  function ago(ms) { var m = Math.max(0, Math.round((Date.now() - ms) / 60000)); return m < 1 ? "just now" : m < 60 ? m + " min ago" : Math.round(m / 60) + " h ago"; }

  // ---- map, route geometry and location-based estimate ----
  var MAP = (function () {
    var PL = [["Wymondham Market Cross", 52.5703, 1.1169, "2900W581"], ["Wymondham station", 52.5667, 1.1190], ["Hethersett", 52.5995, 1.1650],
      ["Cringleford", 52.6100, 1.2400], ["Norwich rail station", 52.6270, 1.3068, "2900N12216"], ["Norwich bus station", 52.6244, 1.2894, "2900N12902"],
      ["Upper King Street, Norwich", 52.630154, 1.298828, "2900N12248"], ["Anglia Square, Norwich", 52.6358, 1.2995, "2900N12235"]];
    var ROUTE = [[52.5703, 1.1169], [52.5760, 1.1300], [52.5995, 1.1650], [52.6050, 1.2000], [52.6100, 1.2400], [52.6200, 1.2800], [52.6270, 1.3068]];
    var LAT0 = 52.66, LON0 = 1.08, LAT1 = 52.55, LON1 = 1.34, AVG = 18, R = Math.PI / 180;
    function px(lat, lon) { return [(lon - LON0) / (LON1 - LON0) * 300, (LAT0 - lat) / (LAT0 - LAT1) * 210]; }
    function xy(lat, lon) { return [lon * R * 6371 * Math.cos(52.6 * R), lat * R * 6371]; }
    function km(a, b, c, d) { var p = xy(a, b), q = xy(c, d); return Math.hypot(p[0] - q[0], p[1] - q[1]); }
    var cum = [0]; for (var i = 1; i < ROUTE.length; i++) cum.push(cum[i - 1] + km(ROUTE[i - 1][0], ROUTE[i - 1][1], ROUTE[i][0], ROUTE[i][1]));
    var TOTAL = cum[cum.length - 1];
    function along(lat, lon) {
      var best = { s: 0, off: 1e9 }, P = xy(lat, lon);
      for (var i = 1; i < ROUTE.length; i++) {
        var A = xy(ROUTE[i - 1][0], ROUTE[i - 1][1]), B = xy(ROUTE[i][0], ROUTE[i][1]), dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy;
        var t = Math.max(0, Math.min(1, ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / L2)), off = Math.hypot(P[0] - A[0] - t * dx, P[1] - A[1] - t * dy);
        if (off < best.off) best = { s: cum[i - 1] + t * Math.sqrt(L2), off: off };
      }
      return best;
    }
    function at(sKm) {
      sKm = Math.max(0, Math.min(TOTAL, sKm));
      for (var i = 1; i < ROUTE.length; i++) if (sKm <= cum[i]) { var t = (sKm - cum[i - 1]) / (cum[i] - cum[i - 1]); return [ROUTE[i - 1][0] + t * (ROUTE[i][0] - ROUTE[i - 1][0]), ROUTE[i - 1][1] + t * (ROUTE[i][1] - ROUTE[i - 1][1])]; }
      return ROUTE[ROUTE.length - 1];
    }
    function nearest(lat, lon) { var b = null, d = 1e9; PL.forEach(function (p) { var k = km(lat, lon, p[1], p[2]); if (k < d) { d = k; b = p; } }); return { p: b, d: d }; }
    // the travel direction is saved with each spot (sp.to). Older spots without it are guessed and labelled.
    function spotCalc(sp) {
      var cur = along(sp.lat, sp.lon), toN = sp.to ? sp.to === "Norwich" : null, speed = AVG, basis = "a typical bus speed of " + AVG + " km/h", dirNote = sp.to ? "" : " Direction was not saved with this spot, so it is a guess.";
      if (typeof sp.plat === "number" && typeof sp.pat === "number") {
        var pr = along(sp.plat, sp.plon), dt = (sp.at - sp.pat) / 3600000, dd = cur.s - pr.s;
        if (dt > 0.01 && dt < 0.5 && Math.abs(dd) > 0.15) {
          if (toN === null) { toN = dd > 0; dirNote = " Direction worked out from his last two updates."; }
          var v = Math.abs(dd) / dt; if (v >= 6 && v <= 60) { speed = v; basis = "his last two updates (" + Math.round(v) + " km/h)"; }
        }
      }
      if (toN === null) { toN = jdirDefault() === "home"; dirNote = " Direction was guessed from the time of day."; }
      var left = toN ? TOTAL - cur.s : cur.s, mins = (left + cur.off) / speed * 60;
      return { s: cur.s, toN: toN, speed: speed, basis: basis, dirNote: dirNote, left: left + cur.off, mins: mins, dest: toN ? "Norwich" : "Wymondham" };
    }
    return { PL: PL, ROUTE: ROUTE, px: px, at: at, nearest: nearest, spotCalc: spotCalc, TOTAL: TOTAL };
  })();

  // ---- journeys (Prasad taps, family reads) ----
  var jdir = jdirDefault(), jdirChosen = false, armed = null, armTimer = 0;
  function stepLabels(d) { return d === "home" ? ["Left office", "On the bus", "Reached home"] : ["Left home", "On the bus", "Reached office"]; }
  function journeyFor(day, d, create) {
    var j = state.journeys.filter(function (x) { return x.date === day && x.dir === d; })[0];
    if (!j && create) { j = { id: uid(), date: day, dir: d, t1: 0, t2: 0, t3: 0, route: "" }; state.journeys.push(j); }
    return j;
  }
  function setStep(day, d, k, val, route) {
    var j = journeyFor(day, d, true); j[k] = val; if (route !== undefined) j.route = route;
    if (!(j.t1 || j.t2 || j.t3)) state.journeys = state.journeys.filter(function (x) { return x !== j; });
  }
  function lastStep(j) {
    var best = 0, bi = 0;
    for (var i = 1; i <= 3; i++) if (j && j["t" + i] && j["t" + i] >= best) { best = j["t" + i]; bi = i; }
    return bi;
  }
  function lastTs(j) { return Math.max(j.t1 || 0, j.t2 || 0, j.t3 || 0); }
  function inProgress(j) { return !!(j && (j.t1 || j.t2) && !j.t3); }
  function pickToday(m) {
    var day = ukToday(), best = null;
    m.journeys.forEach(function (j) { if (j.date === day && lastTs(j) && (!best || lastTs(j) > lastTs(best))) best = j; });
    return best;
  }
  function routeNow() { var j = pickToday(model()); return j && j.route && j.route !== "Other" ? j.route : ""; }
  function boardStop() { var st = state.settings; return jdir === "home" ? st.officeStop : st.homeStop; }
  function durs(js, dir, from, ex) {
    var out = [];
    js.forEach(function (j) {
      if (j.dir !== dir || j.id === ex || !j.t3) return;
      var st = from === "bus" ? j.t2 : j.t1; if (!st) return;
      var m = (j.t3 - st) / 60000; if (m >= 5 && m <= 240) out.push(m);
    });
    return out;
  }
  function usualClock(js, dir, key, ex) {
    var a = [];
    js.forEach(function (j) { if (j.dir !== dir || j.id === ex || !j[key]) return; var t = ukNow(j[key]); a.push(t.h * 60 + t.m); });
    return a.length >= 3 ? median(a) : null;
  }

  // ---- sharing state ----
  var SH = { mode: "pending", db: null, user: null, me: null, isOwner: false, prasadUid: null, prasadName: "", setupLoaded: false, docLoaded: false, doc: null, ref: null, unsub: null, imported: false };
  function isPrasad() { return SH.mode !== "doc" || !!(SH.me && SH.prasadUid === SH.me); }
  function realPrasad() { return SH.mode === "doc" && isPrasad(); }
  function sharingOn() { return realPrasad() && !!state.settings.sharing; }
  function defSettingsView() { return defSet(); }
  function model() {
    if (isPrasad()) return { sharing: sharingOn(), journeys: state.journeys, spot: state.spot, settings: state.settings };
    var d = SH.doc;
    if (!d || d.sharing === false) return { sharing: false, journeys: [], spot: null, settings: defSettingsView() };
    var st = d.settings || {};
    return { sharing: true, journeys: d.journeys || [], spot: d.spot || null, settings: { homeStop: (st.homeStop && st.homeStop.id) || "", officeStop: (st.officeStop && st.officeStop.id) || "", homeName: st.homeStop && st.homeStop.name, officeName: st.officeStop && st.officeStop.name, workDays: st.workDays || [1, 2, 3, 4, 5], daysOff: st.daysOff || [] } };
  }
  function recentJourneys() {
    var from = ukDayShift(ukToday(), -60);
    return state.journeys.filter(function (j) { return j.date >= from; }).map(function (j) { return { id: j.id, date: j.date, dir: j.dir, t1: j.t1 || 0, t2: j.t2 || 0, t3: j.t3 || 0, route: j.route || "" }; });
  }
  function stopObj(id) { return id ? { id: id, name: stopName(id) } : null; }
  function publish() {
    if (!realPrasad() || !SH.ref) return;
    clearTimeout(publish.h);
    publish.h = setTimeout(function () {
      var st = state.settings, doc;
      if (st.sharing) {
        doc = { sharing: true, updated: Date.now(), journeys: recentJourneys(), settings: { workDays: st.workDays, daysOff: st.daysOff.filter(function (d) { return d >= ukDayShift(ukToday(), -60); }) } };
        if (st.homeStop) doc.settings.homeStop = stopObj(st.homeStop);
        if (st.officeStop) doc.settings.officeStop = stopObj(st.officeStop);
        if (state.spot) doc.spot = state.spot;
      } else doc = { sharing: false, updated: Date.now() };
      SH.ref.set(doc).then(function () { shNote(st.sharing ? "Shared " + ago(Date.now()) + "." : "Sharing is off. Nothing is visible to family."); },
        function () { shNote("Couldn't save to the shared page. Check you are signed in and have been given permission to use the page."); });
    }, 400);
  }
  function shNote(m) { $("#shNote").textContent = m; $("#jShareNote").dataset.err = m; }
  function importFromDoc() {
    SH.imported = true;
    var d = SH.doc; if (!d || !isPrasad()) return;
    var added = false;
    (d.journeys || []).forEach(function (j) { if (j && j.id && j.date && !state.journeys.some(function (x) { return x.id === j.id; })) { state.journeys.push(j); added = true; } });
    var st = d.settings || {};
    if (!state.settings.homeStop && st.homeStop && st.homeStop.id) { state.settings.homeStop = st.homeStop.id; added = true; }
    if (!state.settings.officeStop && st.officeStop && st.officeStop.id) { state.settings.officeStop = st.officeStop.id; added = true; }
    if (!state.spot && d.spot) { state.spot = d.spot; added = true; }
    if (added) save();
  }
  function resub() {
    if (SH.unsub) { try { SH.unsub(); } catch (e) {} SH.unsub = null; }
    SH.doc = null; SH.ref = null; SH.docLoaded = false; SH.imported = false; SH.prasadName = "";
    if (!SH.prasadUid || !SH.db) return;
    SH.ref = SH.db.doc("live/" + SH.prasadUid);
    SH.unsub = SH.ref.onSnapshot(function (sn) {
      SH.doc = sn.exists ? sn.data() : null; SH.docLoaded = true;
      if (isPrasad() && !SH.imported) importFromDoc();
      renderTop();
    }, function () { SH.docLoaded = true; shNote("Couldn't load the shared journey."); renderTop(); });
  }
  function initShare() {
    if (!(window.claude && claude.use)) { SH.mode = "solo"; SH.setupLoaded = true; return; }
    Promise.all([claude.use("db"), claude.use("user")]).then(function (r) {
      var db = r[0], user = r[1];
      if (!db || !user) { SH.mode = "solo"; SH.setupLoaded = true; renderTop(); return; }
      return Promise.all([user.id(), user.isOwner()]).then(function (v) {
        if (!v[0]) { SH.mode = "solo"; SH.setupLoaded = true; renderTop(); return; }
        SH.db = db; SH.user = user; SH.me = v[0]; SH.isOwner = !!v[1]; SH.mode = "doc";
        db.doc("settings/prasad").onSnapshot(function (sn) {
          var d = sn.exists ? sn.data() : null, uid = d && typeof d.uid === "string" ? d.uid : null;
          SH.setupLoaded = true;
          if (uid !== SH.prasadUid) { SH.prasadUid = uid; resub(); }
          renderTop();
        }, function () { SH.setupLoaded = true; shNote("Couldn't load the sharing set-up."); renderTop(); });
      });
    }, function () { SH.mode = "solo"; SH.setupLoaded = true; renderTop(); });
  }

  // ---- estimates (every one is labelled as an estimate on screen) ----
  function expectArrival(J, m) {
    var dest = J.dir === "home" ? "Norwich" : "Wymondham", sp = m.spot, start = J.t1 || J.t2;
    if (sp && sp.to === dest && Date.now() - sp.at < 30 * 60000 && sp.at >= start - 300000) {
      var c = MAP.spotCalc(sp);
      return { ms: sp.at + c.mins * 60000, basis: "his last shared location (" + ago(sp.at) + ") and " + c.basis };
    }
    var hist = durs(m.journeys, J.dir, J.t1 ? "left" : "bus", J.id);
    if (hist.length >= 3) { var md = median(hist); return { ms: start + md * 60000, basis: "his usual " + Math.round(md) + " min " + (J.t1 ? "journey" : "bus ride") + " from " + hist.length + " past trips" }; }
    var dm = J.t1 ? 50 : 45;
    return { ms: start + dm * 60000, basis: "an assumed " + dm + " min, because there are fewer than 3 past trips to learn from" };
  }
  function notices(m, J) {
    var out = [], now = Date.now();
    if (!inProgress(J)) return out;
    var st = J.t1 || J.t2, last = Math.max(lastTs(J), (m.spot && m.spot.at >= st - 300000) ? m.spot.at : 0);
    var exp = expectArrival(J, m), dest = J.dir === "home" ? "home" : "the office";
    if (now - last >= 30 * 60000) out.push({ k: "bad", t: "No update for 30 minutes. The last news was at " + fmtZ(last, UKTZ) + " UK (" + fmtZ(last, INTZ) + " India). He may be out of signal, or may not have tapped a button." });
    var usual = usualClock(m.journeys, J.dir, "t3", J.id), ec = ukNow(exp.ms), em = ec.h * 60 + ec.m;
    if (now > exp.ms + 5 * 60000) out.push({ k: "warn", t: "Running late. He should have reached " + dest + " by about " + fmtZ(exp.ms, UKTZ) + " UK (an estimate) and there is no arrival yet." });
    else if (usual !== null && em > usual + 10) out.push({ k: "warn", t: "Running late. Expected " + fmtZ(exp.ms, UKTZ) + " UK (an estimate), later than his usual " + fmt12hm(fromMin(usual)) + "." });
    return out;
  }

  // ---- renderers ----
  function renderFam() {
    var m = model(), day = ukToday(), di = dayInfoWith(m.settings, day), viewer = !isPrasad();
    var st = $("#famStatus"), badge = $("#famBadge"), last = $("#famLast"), eta = $("#famEta"), basis = $("#famBasis"), nt = $("#famNotices");
    eta.hidden = true; nt.textContent = ""; basis.textContent = ""; last.textContent = ""; badge.className = "fam-badge"; badge.textContent = "";
    if (viewer) {
      if (!SH.setupLoaded || (SH.prasadUid && !SH.docLoaded)) { st.textContent = "Checking for Prasad's updates..."; return; }
      if (!SH.prasadUid) { st.textContent = SH.isOwner ? "Choose who Prasad is in the Trips tab to see his journey here." : "Waiting for the page owner to choose Prasad's account."; return; }
      if (!m.sharing) { st.textContent = "Prasad isn't sharing his journey right now."; badge.textContent = "Not sharing"; badge.classList.add("warn"); last.textContent = "He can switch sharing on again at any time."; return; }
      badge.textContent = "Shared by Prasad"; badge.classList.add("ok");
    } else if (SH.mode === "doc") { badge.textContent = m.sharing ? "Shared with family" : "Not shared"; if (m.sharing) badge.classList.add("ok"); else badge.classList.add("warn"); }
    else { badge.textContent = SH.mode === "pending" ? "Checking sign-in" : "This phone only"; badge.classList.add("warn"); last.textContent = SH.mode === "solo" ? "Not signed in, so this shows only what is saved on this phone, not Prasad's live status." : ""; }
    var J = pickToday(m), L, ts = 0;
    if (J) {
      L = stepLabels(J.dir);
      var homeWord = J.dir === "home" ? "home" : "the office";
      if (J.t3) { st.textContent = "Reached " + homeWord + " at " + fmtZ(J.t3, UKTZ) + " UK"; badge.textContent = badge.textContent || "Arrived"; }
      else if (J.t2) st.textContent = "On the bus since " + fmtZ(J.t2, UKTZ) + " UK, heading " + (J.dir === "home" ? "home" : "to work") + (J.route && J.route !== "Other" ? " (bus " + J.route + ")" : "");
      else st.textContent = (J.dir === "home" ? "Left the office" : "Left home") + " at " + fmtZ(J.t1, UKTZ) + " UK";
      ts = lastTs(J);
    } else if (di.type !== "work") st.textContent = di.label + ". No trip expected today.";
    else {
      st.textContent = "No trip started yet today.";
      var us = usualClock(m.journeys, "home", "t1");
      if (us !== null) last.textContent = "He usually leaves the office around " + fmt12hm(fromMin(us)) + " UK.";
    }
    if (m.spot && m.spot.at > ts && Date.now() - m.spot.at < 12 * 3600000) ts = m.spot.at;
    if (ts) last.textContent = "Last update " + ago(ts) + " · " + fmtZ(ts, UKTZ) + " UK · " + fmtZ(ts, INTZ) + " India";
    var dest = J && J.dir === "home" ? "home" : "office";
    if (J && J.t3) {
      eta.hidden = false; $("#famEtaLbl").textContent = "Reached " + dest;
      $("#famEtaUk").textContent = fmtZ(J.t3, UKTZ); $("#famEtaIn").textContent = fmtZ(J.t3, INTZ);
      $("#famEtaInS").textContent = "India time" + (dayZ(J.t3, UKTZ) !== dayZ(J.t3, INTZ) ? " · " + shortDayZ(J.t3, INTZ) : "");
    } else if (inProgress(J)) {
      var ex = expectArrival(J, m);
      eta.hidden = false; $("#famEtaLbl").textContent = "Expected " + dest + " (estimate)";
      $("#famEtaUk").textContent = fmtZ(ex.ms, UKTZ); $("#famEtaIn").textContent = fmtZ(ex.ms, INTZ);
      $("#famEtaInS").textContent = "India time" + (dayZ(ex.ms, UKTZ) !== dayZ(ex.ms, INTZ) ? " · " + shortDayZ(ex.ms, INTZ) : "");
      basis.textContent = "Estimate, based on " + ex.basis + ".";
      notices(m, J).forEach(function (n) { var d = document.createElement("div"); d.className = "notice " + n.k; d.textContent = n.t; nt.appendChild(d); });
    }
    if (m.settings.homeName || m.settings.homeStop) { /* stops are shown in the Trips tab */ }
  }
  function renderJ() {
    var card = $("#jCard"); card.hidden = !isPrasad();
    if (!isPrasad()) return;
    document.querySelectorAll("#jDir [data-jd]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.jd === jdir ? "true" : "false"); });
    var L = stepLabels(jdir), day = ukToday(), j = journeyFor(day, jdir, false), di = dayInfoWith(state.settings, day);
    document.querySelectorAll("#jBtns .bigbtn").forEach(function (b, i) {
      var v = j && j["t" + (i + 1)], ar = armed === i + 1;
      b.querySelector(".bl").textContent = ar ? "Update to now?" : L[i];
      b.querySelector(".bt").textContent = ar ? "Tap again to confirm" : (v ? fmtZ(v, UKTZ) + " UK" : "Tap to save the time");
      b.classList.toggle("done", !!v && !ar); b.classList.toggle("armed", ar);
      b.parentNode.querySelector(".bundo").hidden = !v;
    });
    var sum = [];
    if (j && j.t1 && j.t3 && j.t3 > j.t1) sum.push("Journey time " + Math.round((j.t3 - j.t1) / 60000) + " min (" + L[0].toLowerCase() + " to " + L[2].toLowerCase().replace("reached ", "arriving ") + ")");
    if (j && j.t2 && j.t3 && j.t3 > j.t2) sum.push("on the bus " + Math.round((j.t3 - j.t2) / 60000) + " min");
    if (di.type !== "work") sum.push(di.label + ", but you can still log a trip");
    $("#jSum").textContent = sum.join(" · ");
    var sb = $("#jShare"), sn = $("#jShareNote");
    if (SH.mode === "doc") { sb.disabled = false; sb.textContent = state.settings.sharing ? "Stop sharing" : "Share with family"; sn.textContent = state.settings.sharing ? "Family can see your status, spot and trips. Tap to stop at any time." : "Sharing is off. Nothing leaves this phone."; }
    else { sb.disabled = true; sb.textContent = "Share with family"; sn.textContent = SH.mode === "pending" ? "Checking sign-in..." : "Not signed in, so nothing is shared. Your taps are saved on this phone only."; }
    if (j && j.route && document.activeElement !== $("#jRoute")) $("#jRoute").value = j.route;
    ["#jT1", "#jT2", "#jT3"].forEach(function (id, i) { if (document.activeElement !== $(id)) $(id).value = j && j["t" + (i + 1)] ? ukHM(j["t" + (i + 1)]) : ""; });
  }
  function note(m) { $("#locNote").textContent = m; }
  var locOpen = false;
  function renderLoc() {
    var m = model(), sp = m.sharing || isPrasad() ? m.spot : null, svg = $("#locMap"), h = "";
    var pts = MAP.ROUTE.map(function (r) { return MAP.px(r[0], r[1]).map(function (v) { return v.toFixed(1); }).join(","); }).join(" ");
    h += '<polyline class="rt" points="' + pts + '"/>';
    var a = MAP.px(52.5703, 1.1169), b = MAP.px(52.6270, 1.3068);
    h += '<circle class="end" cx="' + a[0] + '" cy="' + a[1] + '" r="4"/><text x="' + (a[0] + 8) + '" y="' + (a[1] + 14) + '">Wymondham (office)</text>';
    h += '<circle class="end" cx="' + b[0] + '" cy="' + b[1] + '" r="4"/><text x="' + (b[0] - 6) + '" y="' + (b[1] - 8) + '" text-anchor="end">Norwich (home)</text>';
    var st = $("#locStatus"), links = $("#locLinks"), det = $("#locDetail");
    $("#locShareBox").hidden = !isPrasad();
    $("#locHint").textContent = "Tap the pin or the line above for details. The pin and the time left are estimates, not a live GPS track." + (isPrasad() ? "" : " Only Prasad can change his location.");
    if (sp) {
      var c = MAP.spotCalc(sp), el = (Date.now() - sp.at) / 3600000, moved = Math.min(c.left, c.speed * el), live = Date.now() - sp.at < 30 * 60000;
      var pos = [sp.lat, sp.lon];
      if (live && sp.to && moved > 0.05) pos = MAP.at(c.s + (c.toN ? moved : -moved));
      var q = MAP.px(pos[0], pos[1]), cx = Math.min(292, Math.max(8, q[0])), cy = Math.min(202, Math.max(8, q[1]));
      h += '<g id="locPin" style="cursor:pointer" tabindex="0" role="button" aria-label="Show details"><circle class="pulse" cx="' + cx + '" cy="' + cy + '" r="14"/><circle class="pin" cx="' + cx + '" cy="' + cy + '" r="6.5"/></g>';
      var n = MAP.nearest(pos[0], pos[1]), leftMin = Math.max(0, Math.round(c.mins - el * 60)), arrive = sp.at + c.mins * 60000;
      var etaTxt = !live ? "that was " + ago(sp.at) + ", too old to estimate" : leftMin <= 0 ? "should be arriving in " + c.dest + " now (estimate)" : "about " + leftMin + " min to " + c.dest + ", around " + fmtZ(arrive, UKTZ) + " UK / " + fmtZ(arrive, INTZ) + " India (estimate)";
      st.textContent = "Prasad" + (sp.route ? " (bus " + sp.route + ")" : "") + " is " + (n.d < 0.4 ? "at " : "near ") + n.p[0] + ": " + etaTxt + "." + (isPrasad() && !sharingOn() ? " Not shared." : "");
      st.classList.toggle("old", !live);
      links.hidden = false;
      var ll = sp.lat.toFixed(6) + "," + sp.lon.toFixed(6), cd = MAP.nearest(sp.lat, sp.lon).p[3];
      $("#locStreet").href = "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=" + ll;
      $("#locLive").href = "https://bustimes.org/map#16/" + sp.lat.toFixed(5) + "/" + sp.lon.toFixed(5);
      $("#locDeps").hidden = !cd; if (cd) $("#locDeps").href = "https://bustimes.org/stops/" + cd;
      $("#locMapLink").href = "https://www.google.com/maps/search/?api=1&query=" + ll;
      det.hidden = !locOpen;
      if (locOpen) {
        var rows = [["Last saved spot", sp.lat.toFixed(5) + ", " + sp.lon.toFixed(5) + " (" + ago(sp.at) + ")"],
          ["Nearest place", n.p[0] + ", " + n.d.toFixed(1) + " km"], ["Direction saved", sp.to ? "Yes, heading to " + sp.to : "No (older spot), guessed as " + c.dest],
          ["Bus", sp.route ? "Route " + sp.route + ", as Prasad said" : "not told"],
          ["Distance left", c.left.toFixed(1) + " km along the route"], ["Time left", !live ? "unknown" : (leftMin <= 0 ? "arriving now" : "about " + leftMin + " min")], ["Based on", c.basis + "." + c.dirNote]];
        det.textContent = "";
        rows.forEach(function (r) { var d1 = document.createElement("b"), d2 = document.createElement("span"); d1.textContent = r[0]; d2.textContent = r[1]; det.appendChild(d1); det.appendChild(d2); });
        var nt = document.createElement("span"); nt.className = "hint"; nt.style.gridColumn = "1 / -1"; nt.textContent = "The pin moves ahead on its own between updates and the time counts down. It corrects itself each time Prasad updates his spot. The viewer's animation buttons never change this."; det.appendChild(nt);
      }
    } else {
      st.textContent = isPrasad() ? "No spot saved yet." : (m.sharing ? "No location shared yet." : "Prasad isn't sharing."); st.classList.remove("old"); links.hidden = true; det.hidden = true;
    }
    svg.innerHTML = h;
  }
  function fillSel(el, items, val) {
    var sig = items.map(function (x) { return x[0]; }).join("|");
    if (el.dataset.sig !== sig) { el.textContent = ""; items.forEach(function (x) { var o = document.createElement("option"); o.value = x[0]; o.textContent = x[1]; el.appendChild(o); }); el.dataset.sig = sig; }
    if (document.activeElement !== el) el.value = val;
  }
  function renderShare() {
    var who = $("#shWho"), setup = $("#shSetup"), tog = $("#shToggle"), chg = $("#shChange");
    setup.hidden = true; chg.hidden = true; tog.hidden = true;
    if (SH.mode === "pending") { who.textContent = "Checking sign-in..."; return; }
    if (SH.mode !== "doc") { who.textContent = "You are not signed in here, so nothing is shared and the family view shows only what is saved on this phone. For family to follow his journey, share this page with them from the page's Share menu, and Prasad signs in on his own phone."; return; }
    if (!SH.setupLoaded) { who.textContent = "Loading..."; return; }
    if (!SH.prasadUid) {
      if (SH.isOwner) { who.textContent = "Nobody is set up as Prasad yet. Choose his account below."; setup.hidden = false; }
      else who.textContent = "The page owner hasn't chosen Prasad's account yet.";
      return;
    }
    if (!SH.prasadName && SH.user && SH.user.profiles) { SH.prasadName = "Prasad's account"; SH.user.profiles([SH.prasadUid]).then(function (r) { var pr = r && r[SH.prasadUid]; if (pr && pr.name) { SH.prasadName = pr.name; renderShare(); } }, function () {}); }
    var on = !!state.settings.sharing;
    if (isPrasad()) { who.textContent = "You are set up as Prasad. Only you can change your status, location and trip history. Sharing is " + (on ? "on" : "off") + ", and you can stop at any time."; tog.hidden = false; tog.textContent = on ? "Stop sharing" : "Start sharing"; }
    else who.textContent = "Prasad is " + SH.prasadName + ". You are viewing what he shares. Only he can change it, and he can stop sharing at any time.";
    if (SH.isOwner) chg.hidden = false;
  }
  function renderWeek(m) {
    var el = $("#wkBody"), today = ukToday(), from = ukDayShift(today, -6), all = m.journeys;
    if (!isPrasad() && !m.sharing) { el.innerHTML = '<div class="empty">Prasad isn\'t sharing right now, so there is no summary to show.</div>'; return; }
    var wk = all.filter(function (j) { return j.date >= from && j.date <= today && j.t1 && j.t3 && j.t3 > j.t1; });
    if (!wk.length) { el.innerHTML = '<div class="empty">No completed trips in the last 7 days yet. A trip needs a first step (left home or left the office) and an arrival. The summary fills in after the first one.</div>'; return; }
    function avgMin(a) { return a.length ? Math.round(avg(a.map(function (j) { return (j.t3 - j.t1) / 60000; }))) : null; }
    var work = wk.filter(function (j) { return j.dir === "work"; }), home = wk.filter(function (j) { return j.dir === "home"; });
    var hw = durs(all, "work", "left"), hh = durs(all, "home", "left"), mw = hw.length >= 3 ? median(hw) : null, mh = hh.length >= 3 ? median(hh) : null;
    var delayed = wk.filter(function (j) { var md = j.dir === "home" ? mh : mw; return md !== null && (j.t3 - j.t1) / 60000 > md + 10; });
    var uh = usualClock(all, "home", "t3"), ul = usualClock(all, "home", "t1");
    var homeArr = home.map(function (j) { var t = ukNow(j.t3); return t.h * 60 + t.m; });
    function tile(k, v, s2) { return '<div><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + '</div><div class="s">' + esc(s2 || "") + "</div></div>"; }
    el.innerHTML = '<div class="tgrid">' +
      tile("Trips (7 days)", String(wk.length), work.length + " to work, " + home.length + " home") +
      tile("Average to work", avgMin(work) === null ? "none yet" : avgMin(work) + " min", "left home to office") +
      tile("Average home", avgMin(home) === null ? "none yet" : avgMin(home) + " min", "left office to home") +
      tile("Delayed trips", (mw === null && mh === null) ? "needs 3 trips" : String(delayed.length), "10+ min over his usual") +
      tile("Usual home time", uh === null ? "needs 3 trips" : fmt12hm(fromMin(uh)), homeArr.length ? "this week avg " + fmt12hm(fromMin(Math.round(avg(homeArr)))) : "UK time") +
      tile("Usual leaving office", ul === null ? "needs 3 trips" : fmt12hm(fromMin(ul)), "UK time") + "</div>" +
      '<p class="hint">Delayed means a trip took 10 or more minutes longer than his usual (median) trip in that direction, once there are 3 past trips to compare. Times are UK time.</p>';
  }
  function renderRecentTrips(m) {
    var el = $("#trBody"), from = ukDayShift(ukToday(), -14);
    if (!isPrasad() && !m.sharing) { el.innerHTML = '<div class="empty">Prasad isn\'t sharing right now.</div>'; return; }
    var rows = m.journeys.filter(function (j) { return j.date >= from && lastTs(j); }).sort(function (x, y) { return lastTs(y) - lastTs(x); });
    if (!rows.length) { el.innerHTML = '<div class="empty">No trips saved yet. Use the three big buttons at the top of the Today page when he travels.</div>'; return; }
    function c(ms) { return ms ? esc(fmtZ(ms, UKTZ)) : "–"; }
    el.innerHTML = '<div class="scroll"><table><thead><tr><th>Date</th><th>Trip</th><th class="num">Left</th><th class="num">On bus</th><th class="num">Arrived</th><th class="num">Time</th></tr></thead><tbody>' +
      rows.map(function (j) { var d = j.t1 && j.t3 && j.t3 > j.t1 ? Math.round((j.t3 - j.t1) / 60000) + " min" : "–";
        return "<tr><td>" + esc(prettyDate(j.date)) + "</td><td>" + (j.dir === "home" ? "Home" : "To work") + (j.route && j.route !== "Other" ? " · " + esc(j.route) : "") + '</td><td class="num">' + c(j.t1) + '</td><td class="num">' + c(j.t2) + '</td><td class="num">' + c(j.t3) + '</td><td class="num">' + d + "</td></tr>"; }).join("") +
      '</tbody></table></div><p class="hint">All times are UK time.</p>';
  }
  function renderSettings(m) {
    var can = isPrasad(), st = m.settings;
    var items = [["", "Not chosen"]].concat(allStops().map(function (x) { return [x.id, x.name + (x.ok === 0 ? " (unchecked code)" : "")]; }));
    [["#stHome", st.homeStop, st.homeName], ["#stOffice", st.officeStop, st.officeName]].forEach(function (r) {
      var it = items.slice(); if (r[1] && !it.some(function (x) { return x[0] === r[1]; })) it.push([r[1], r[2] || r[1]]);
      fillSel($(r[0]), it, r[1] || ""); $(r[0]).disabled = !can;
    });
    $("#stNote").textContent = can ? "" : "Only Prasad can change these.";
    var names = [["1", "Mon"], ["2", "Tue"], ["3", "Wed"], ["4", "Thu"], ["5", "Fri"], ["6", "Sat"], ["0", "Sun"]], box = $("#wdBox");
    var sig = names.map(function (n) { return n[0] + (st.workDays.indexOf(+n[0]) >= 0 ? "1" : "0"); }).join("") + can;
    if (box.dataset.sig !== sig) {
      box.textContent = "";
      names.forEach(function (n) {
        var lab = document.createElement("label"), cb = document.createElement("input"); cb.type = "checkbox"; cb.value = n[0]; cb.checked = st.workDays.indexOf(+n[0]) >= 0; cb.disabled = !can;
        lab.appendChild(cb); lab.appendChild(document.createTextNode(n[1])); box.appendChild(lab);
      });
      box.dataset.sig = sig;
    }
    ["#doAdd", "#doToday", "#doDate"].forEach(function (id) { $(id).disabled = !can; });
    var dl = $("#doList"); dl.textContent = "";
    var upcoming = st.daysOff.slice().sort();
    if (!upcoming.length) { var e = document.createElement("span"); e.className = "hint"; e.textContent = "No days off marked."; dl.appendChild(e); }
    upcoming.forEach(function (d) {
      var b = document.createElement("button"); b.type = "button"; b.className = "btn ghost small"; b.dataset.rmoff = d; b.disabled = !can;
      b.textContent = prettyDate(d) + (can ? " ×" : ""); dl.appendChild(b);
    });
  }
  function renderTrips() { var m = model(); renderShare(); renderWeek(m); renderRecentTrips(m); renderSettings(m); }
  function renderTop() {
    if (!jdirChosen) jdir = jdirDefault();
    renderFam(); renderJ(); renderLoc(); renderTrips();
  }

  // ---- events: journey buttons ----
  function chg() { save(); publish(); renderTop(); }
  $("#jBtns").addEventListener("click", function (ev) {
    var b = ev.target.closest(".bigbtn"); if (!b || !isPrasad()) return;
    var step = +b.dataset.step, day = ukToday(), j = journeyFor(day, jdir, true), k = "t" + step;
    if (j[k] && armed !== step) {
      armed = step; clearTimeout(armTimer); armTimer = setTimeout(function () { armed = null; renderJ(); }, 3500); renderJ(); return;
    }
    armed = null; clearTimeout(armTimer);
    lastPrev[day + "|" + jdir + "|" + k] = j[k] || 0;
    j[k] = Date.now();
    var rt = $("#jRoute").value; if (rt) j.route = rt;
    chg();
  });
  $("#jBtns").addEventListener("click", function (ev) {
    var u = ev.target.closest(".bundo"); if (!u || !isPrasad()) return;
    var day = ukToday(), k = "t" + u.dataset.undo, key = day + "|" + jdir + "|" + k;
    setStep(day, jdir, k, lastPrev[key] || 0); delete lastPrev[key]; armed = null; clearTimeout(armTimer);
    chg();
  });
  $("#jDir").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-jd]"); if (!b) return;
    jdir = b.dataset.jd; jdirChosen = true; armed = null;
    var ws = $("#wStop"); if (!ws.dataset.touched) { var bs = boardStop(); if (bs) ws.value = bs; }
    renderTop();
  });
  $("#jRoute").addEventListener("change", function () { var j = journeyFor(ukToday(), jdir, false); if (j && this.value) { j.route = this.value; chg(); } });
  $("#wStop").addEventListener("change", function () { this.dataset.touched = "1"; });
  $("#jFix").addEventListener("click", function () {
    var day = ukToday(), dd = jdir, j0 = journeyFor(day, dd, false), before = j0 ? { t1: j0.t1 || 0, t2: j0.t2 || 0, t3: j0.t3 || 0, route: j0.route || "" } : { t1: 0, t2: 0, t3: 0, route: "" }, any = false, future = false;
    ["#jT1", "#jT2", "#jT3"].forEach(function (id, i) {
      var v = $(id).value, k = "t" + (i + 1);
      if (v) { var ms = ukToMs(day, v); if (ms > Date.now() + 60000) { future = true; return; } if (!before[k] || ukHM(before[k]) !== v) { setStep(day, dd, k, ms); any = true; } }
      else if (before[k]) { setStep(day, dd, k, 0); any = true; }
    });
    if (future) fixMsg("That time is in the future.");
    else if (any) { chg(); fixMsg("Times saved."); }
    else fixMsg("Nothing changed.");
  });
  $("#jClear").addEventListener("click", function () {
    var b = this;
    if (!b.dataset.arm) { b.dataset.arm = "1"; b.textContent = "Sure? Tap again"; setTimeout(function () { delete b.dataset.arm; b.textContent = "Clear this trip"; }, 3000); return; }
    delete b.dataset.arm; b.textContent = "Clear this trip";
    var day = ukToday(); state.journeys = state.journeys.filter(function (j) { return !(j.date === day && j.dir === jdir); });
    chg(); fixMsg("Trip cleared.");
  });
  $("#jShare").addEventListener("click", function () {
    if (SH.mode !== "doc") return;
    state.settings.sharing = !state.settings.sharing; chg(); toast(state.settings.sharing ? "Sharing with family is on" : "Sharing stopped");
  });
  $("#shToggle").addEventListener("click", function () { state.settings.sharing = !state.settings.sharing; chg(); });

  // ---- events: location ----
  var selPick = $("#locPick");
  (function () {
    var o0 = document.createElement("option"); o0.value = ""; o0.textContent = "Choose a place"; selPick.appendChild(o0);
    MAP.PL.forEach(function (pl, i) { var o = document.createElement("option"); o.value = String(i); o.textContent = pl[0]; selPick.appendChild(o); });
  })();
  function parseSpot() {
    var t = $("#locCoords").value.trim();
    if (t) { var mt = t.match(/(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)/); if (!mt) return null; var la = +mt[1], lo = +mt[2]; if (la < 49 || la > 61 || lo < -9 || lo > 2) return null; return { lat: la, lon: lo }; }
    if (selPick.value !== "") { var pl = MAP.PL[+selPick.value]; return { lat: pl[1], lon: pl[2] }; }
    return null;
  }
  $("#locShare").addEventListener("click", function () {
    if (!isPrasad()) return;
    var v = parseSpot(); if (!v) { note("Pick a place, or paste coordinates in the UK like 52.6309, 1.2974."); return; }
    var prev = state.spot && Date.now() - state.spot.at < 30 * 60000 ? state.spot : null;
    var d = { lat: v.lat, lon: v.lon, at: Date.now(), to: jdir === "home" ? "Norwich" : "Wymondham" };
    var rt = $("#jRoute").value || (journeyFor(ukToday(), jdir, false) || {}).route; if (rt) d.route = rt;
    if (prev) { d.plat = prev.lat; d.plon = prev.lon; d.pat = prev.at; }
    state.spot = d; chg();
    note(sharingOn() ? "Saved and shared, heading " + (jdir === "home" ? "home to Norwich" : "to work in Wymondham") + "." : "Saved on this phone only. Turn on sharing in My journey so family can see it.");
    $("#locCoords").value = "";
  });
  $("#locStop").addEventListener("click", function () { if (!isPrasad()) return; state.spot = null; chg(); note("Spot cleared."); });
  $("#locMap").addEventListener("click", function (ev) { if (ev.target.closest("#locPin")) { locOpen = !locOpen; renderLoc(); } });
  $("#locMap").addEventListener("keydown", function (ev) { if ((ev.key === "Enter" || ev.key === " ") && ev.target.closest("#locPin")) { ev.preventDefault(); locOpen = !locOpen; renderLoc(); } });
  $("#locStatus").addEventListener("click", function () { if (model().spot) { locOpen = !locOpen; renderLoc(); } });

  // ---- events: settings ----
  $("#stHome").addEventListener("change", function () { if (!isPrasad()) return; state.settings.homeStop = this.value; chg(); fillStops(); $("#stNote").textContent = "Saved."; });
  $("#stOffice").addEventListener("change", function () { if (!isPrasad()) return; state.settings.officeStop = this.value; chg(); fillStops(); $("#stNote").textContent = "Saved."; });
  $("#wdBox").addEventListener("change", function (ev) {
    if (!isPrasad()) return;
    var set = [];
    document.querySelectorAll("#wdBox input").forEach(function (cb) { if (cb.checked) set.push(+cb.value); });
    state.settings.workDays = set; chg(); sceneTick(); homeTick();
  });
  function addOff(d) { if (!d) { toast("Pick a date first"); return; } if (state.settings.daysOff.indexOf(d) < 0) state.settings.daysOff.push(d); chg(); sceneTick(); homeTick(); toast("Day off added"); }
  $("#doAdd").addEventListener("click", function () { addOff($("#doDate").value); $("#doDate").value = ""; });
  $("#doToday").addEventListener("click", function () { addOff(ukToday()); });
  $("#doList").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-rmoff]"); if (!b || !isPrasad()) return;
    state.settings.daysOff = state.settings.daysOff.filter(function (x) { return x !== b.dataset.rmoff; }); chg(); sceneTick(); homeTick();
  });

  // ---- events: who is Prasad (page owner only) ----
  function setPrasad(uid) {
    if (!SH.db) return;
    SH.db.doc("settings/prasad").set({ uid: uid }).then(function () { shNote("Saved."); }, function () { shNote("Couldn't save. Only the page owner can choose who Prasad is."); });
  }
  $("#shFind").addEventListener("click", function () {
    var q = $("#shQ").value.trim(), res = $("#shRes"); res.textContent = "";
    if (!q || !SH.user || !SH.user.search) { shNote("Type his name first."); return; }
    SH.user.search(q).then(function (list) {
      if (!list || !list.length) { shNote("Nobody found. He must be invited from the Share menu first."); return; }
      shNote("Choose his account:");
      list.slice(0, 8).forEach(function (pr) { var b = document.createElement("button"); b.type = "button"; b.className = "btn ghost small"; b.textContent = pr.name || "Unnamed account"; b.addEventListener("click", function () { setPrasad(pr.id); res.textContent = ""; }); res.appendChild(b); });
    }, function () { shNote("Search isn't available right now."); });
  });
  $("#shMe").addEventListener("click", function () { if (SH.me) setPrasad(SH.me); });
  $("#shChange").addEventListener("click", function () {
    if (!SH.db) return;
    SH.db.doc("settings/prasad").delete().then(function () { shNote("Cleared. Choose Prasad's account again."); }, function () { shNote("Couldn't change it."); });
  });
  initShare();

  function clockTick() {
    function f(tz) {
      try {
        var d = new Date(), t = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true }).format(d).replace(/\s?([ap])m/i, function (m, c) { return " " + c.toUpperCase() + "M"; });
        var dd = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(d);
        return [t, dd];
      } catch (e) { return ["--:--", ""]; }
    }
    var u = f("Europe/London"), n = f("Asia/Kolkata");
    $("#clUk").textContent = u[0]; $("#clUkD").textContent = u[1] + " · GMT/BST";
    $("#clIn").textContent = n[0]; $("#clInD").textContent = n[1] + " · IST";
  }
  clockTick(); setInterval(clockTick, 15000);
  function sceneTick() {
    var t = ukNow();
    var pick = $("#sceneTime").value;
    var real = t.h + t.m / 60;
    var dir = dirOverride || ((pick === "live" || pick === "dir" ? real : +pick) < 13 ? "rtl" : "ltr");
    ride.auto = pick === "dir";
    ride.hour = pick === "live" ? real : pick === "dir" ? (dir === "ltr" ? 17 : 7) : +pick; // rtl = Norwich to Wymondham (to work), ltr = Wymondham to Norwich (home)
    $("#ride").classList.toggle("rtl", dir === "rtl");
    if (ride.dir !== dir) { ride.dir = dir; ride.jt = 0; }
    var rb = $("#routebar");
    rb.classList.toggle("to-b", dir === "ltr"); rb.classList.toggle("to-a", dir === "rtl");
    $("#runArrow").textContent = dir === "ltr" ? "→" : "←";
    $("#greet").textContent = (t.h < 12 ? "Good morning" : t.h < 18 ? "Good afternoon" : "Good evening") + ", Prasad";
    wxCard(); funTick();
    if ($("#sceneWx").value === "live") { if (wxFresh()) { ride.wx.mode = "live"; wxPick(wxCondName()); } else { ride.wx.mode = "auto"; } }
    $("#runLabel").textContent = (dir === "rtl" ? "Heading to work" : "Heading home") + " · " + t.wd + " " + t.dnum + " " + t.mon + ", " + ((t.h % 12) || 12) + ":" + pad(t.m) + (t.h < 12 ? " AM" : " PM") + " UK";
    document.querySelectorAll("#dirBtns [data-dir]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.dir === dir ? "true" : "false"); });
    var route = (typeof routeNow === "function" && routeNow()) || (state.commutes[0] && state.commutes[0].route) || "11";
    var br = $("#busRoute"); br.textContent = route; br.setAttribute("x", dir === "ltr" ? 139 : 31);
    $("#busOv").style.setProperty("--lc", lineColour(route));
    if (!ride.raf) rideDraw();
  }
  $("#dirBtns").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-dir]"); if (!b) return;
    dirOverride = b.dataset.dir; sceneTick();
  });

  var rem = { on: true, from: 17, to: 20, weekdays: true };
  try {
    var rs = JSON.parse(localStorage.getItem(KEY + ".rem"));
    if (rs) { rem.on = rs.on !== false; rem.from = +rs.from === 18 ? 18 : 17; rem.to = +rs.to === 21 ? 21 : 20; rem.weekdays = rs.weekdays !== false; }
  } catch (e) {}
  function saveRem() { try { localStorage.setItem(KEY + ".rem", JSON.stringify(rem)); } catch (e) {} }
  var dismissed = "";
  try { dismissed = localStorage.getItem(KEY + ".dis") || ""; } catch (e) {}
  var previewing = false;
  var HOME = {
    17: ["Time to head home, Prasad.", "It's 5 pm. Tap \"Left office\" when you set off, and pick your bus below."],
    18: ["It's 6 pm. Time to head home.", "Buses are still running. Check the next one."],
    19: ["It's 7 pm. Head home when you can.", "Check the next bus to Norwich before it gets later."],
    20: ["It's 8 pm. Time to wrap up and head home.", "Services run less often this late, so check the next bus."],
    21: ["It's 9 pm. Last reminder tonight.", "Check the next bus and get home safely."]
  };
  function homeTick() {
    var t = ukNow(), b = $("#homeBanner");
    var key = t.day + "T" + t.h;
    var workDay = dayInfoWith(state.settings, t.day).type === "work";
    var hj = state.journeys.filter(function (j) { return j.date === t.day && j.dir === "home" && (j.t1 || j.t2 || j.t3); })[0];
    var due = rem.on && (!rem.weekdays || workDay) && !hj && t.h >= rem.from && t.h <= rem.to && dismissed !== key;
    if (previewing) due = true;
    b.hidden = !due;
    if (!due) return;
    var h = HOME[t.h] ? t.h : 17;
    $("#homeEye").textContent = "Home time · " + pad(h) + ":00";
    $("#homeMsg").textContent = HOME[h][0];
    $("#homeSub").textContent = HOME[h][1] + (!previewing && t.h < rem.to ? " Next reminder at " + pad(t.h + 1) + ":00." : "");
  }
  $("#homeOk").addEventListener("click", function () {
    if (previewing) { previewing = false; }
    else { var t = ukNow(); dismissed = t.day + "T" + t.h; try { localStorage.setItem(KEY + ".dis", dismissed); } catch (e) {} }
    homeTick();
  });
  $("#homeBuses").addEventListener("click", function () { location.hash = "today"; showTab("today"); $("#tab-today").scrollIntoView({ behavior: "smooth", block: "start" }); });
  $("#rPrev").addEventListener("click", function () { previewing = true; homeTick(); $("#homeBanner").scrollIntoView({ behavior: "smooth", block: "center" }); });
  $("#rFrom").value = String(rem.from); $("#rTo").value = String(rem.to); $("#rOn").checked = rem.on; $("#rWk").checked = rem.weekdays;
  $("#rFrom").addEventListener("change", function () { rem.from = +this.value; saveRem(); homeTick(); });
  $("#rTo").addEventListener("change", function () { rem.to = +this.value; saveRem(); homeTick(); });
  $("#rOn").addEventListener("change", function () { rem.on = this.checked; saveRem(); homeTick(); });
  $("#rWk").addEventListener("change", function () { rem.weekdays = this.checked; saveRem(); homeTick(); });
  setInterval(function () { expireWatch(); sceneTick(); homeTick(); renderTop(); }, 20000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { expireWatch(); sceneTick(); homeTick(); renderTop(); } });

  /* ---------- Ride: scenery engine ---------- */
  var T = 14000, DUR = 75;
  var STAGE_NAMES = ["Wymondham", "Open countryside", "Norwich outskirts", "Norwich city centre"];
  var PAL0 = {
    day:    { dark: 0,    skyA: "#7fb6ea", skyB: "#d6eaf9", far: "#b0c6dc", field1: "#a9c68f", field2: "#93b57c", tree: "#4e7d4f", tree2: "#608f5a", trunk: "#5b4636", hedge: "#3d6a44", hedge2: "#487850", brick: "#b8705c", brick2: "#a2604e", coping: "#d9d2c6", wall1: "#e4d6bf", wall2: "#d3b9a2", wall3: "#c9d3d9", roof: "#8f4f44", glass: "#9db6cb", door: "#4a5a6b", flint: "#a8aeb6", tower: "#a97a68", grass: "#86a86d", kerb: "#cfd5db", road: "#39414c", dash: "#e9edf2", lamp: "#4a5562", cloud: "#ffffff", sun: "#ffd9a0" },
    dawn:   { dark: 0.4,  skyA: "#9db0d8", skyB: "#f7cfc0", far: "#b4a9c0", field1: "#9fb594", field2: "#8aa387", tree: "#46695a", tree2: "#547a62", trunk: "#4a3b33", hedge: "#35584a", hedge2: "#3e6454", brick: "#a8706a", brick2: "#945f5c", coping: "#c8c0c4", wall1: "#d9c9c0", wall2: "#c6aaa4", wall3: "#bcc0cb", roof: "#7a4a4c", glass: "#cfc3b8", door: "#444a5c", flint: "#9aa0ae", tower: "#9c7870", grass: "#7a9a78", kerb: "#c0bcc4", road: "#333a46", dash: "#e4dcd8", lamp: "#434c5c", cloud: "#ffe0dc", sun: "#ffc49a" },
    golden: { dark: 0.12, skyA: "#8fb8e0", skyB: "#ffe2b0", far: "#c4b4a8", field1: "#b2b98a", field2: "#9aa878", tree: "#4e7448", tree2: "#5e8650", trunk: "#55402f", hedge: "#3b6240", hedge2: "#446d4a", brick: "#b46d58", brick2: "#9e5e4c", coping: "#d6c8b8", wall1: "#ead3b3", wall2: "#d8b394", wall3: "#d1c6c0", roof: "#8a4c42", glass: "#e8c88a", door: "#4a5060", flint: "#b0a8a8", tower: "#b07a62", grass: "#8aa468", kerb: "#d4c8b8", road: "#3a414b", dash: "#f0e2cc", lamp: "#4a5562", cloud: "#fff0d8", sun: "#ffbe66" },
    sunset: { dark: 0.55, skyA: "#5e63ad", skyB: "#f6a874", far: "#9a7f9f", field1: "#7f9a74", field2: "#6c8866", tree: "#3b5f48", tree2: "#46694f", trunk: "#3e322c", hedge: "#2e5039", hedge2: "#365a42", brick: "#8f5c58", brick2: "#7c4e4c", coping: "#a89aa0", wall1: "#c5a9a0", wall2: "#b08c88", wall3: "#a5a2b4", roof: "#6a4046", glass: "#ffcc7c", door: "#3c4054", flint: "#8a8898", tower: "#82645f", grass: "#628064", kerb: "#9c9498", road: "#2a303b", dash: "#e4c8b0", lamp: "#40485a", cloud: "#ffc9a8", sun: "#ffa24f" },
    night:  { dark: 1,    skyA: "#0c1330", skyB: "#27345e", far: "#1b2848", field1: "#1c3a38", field2: "#17312f", tree: "#16352f", tree2: "#1c4038", trunk: "#241c18", hedge: "#143229", hedge2: "#18392e", brick: "#4a3a42", brick2: "#3f3039", coping: "#566073", wall1: "#4b5368", wall2: "#434a5e", wall3: "#3e4659", roof: "#2b2a3c", glass: "#ffd68a", door: "#2a3040", flint: "#5c6378", tower: "#4a4558", grass: "#173028", kerb: "#4c586a", road: "#121820", dash: "#6b7a8f", lamp: "#8a96aa", cloud: "#7e88b8", sun: "#e6ebf7" }
  };
  var KF = [[0, "night"], [5.5, "night"], [6.6, "dawn"], [8, "day"], [16, "day"], [16.8, "golden"], [17.6, "sunset"], [18.7, "sunset"], [19.7, "night"], [24, "night"]];
  var GREYMIX = { skyA: 0.85, skyB: 0.8, far: 0.45, field1: 0.22, field2: 0.22, cloud: -1 };
  function hex2(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  var PALN = {};
  Object.keys(PAL0).forEach(function (n) { var o = {}; Object.keys(PAL0[n]).forEach(function (k) { o[k] = typeof PAL0[n][k] === "string" ? hex2(PAL0[n][k]) : PAL0[n][k]; }); PALN[n] = o; });
  function blendPal(h, cl, wet) {
    h = ((h % 24) + 24) % 24;
    var i = 0; while (i < KF.length - 2 && h >= KF[i + 1][0]) i++;
    var a = KF[i], b = KF[i + 1], t = (h - a[0]) / (b[0] - a[0]); t = t * t * (3 - 2 * t);
    var A = PALN[a[1]], B = PALN[b[1]], out = {}, dark = A.dark + (B.dark - A.dark) * t;
    var grey = [150 + (28 - 150) * dark, 158 + (34 - 158) * dark, 170 + (48 - 170) * dark];
    Object.keys(A).forEach(function (k) {
      if (k === "dark") return;
      var x = A[k], y = B[k], m = GREYMIX[k] !== undefined ? GREYMIX[k] : 0.12, r = [0, 0, 0];
      m = m < 0 ? 0.25 + 0.5 * wet : m * cl;
      for (var c = 0; c < 3; c++) { var v = x[c] + (y[c] - x[c]) * t; v = v + (grey[c] - v) * m; if (k !== "sun" && k !== "cloud") v *= 1 - 0.1 * wet; r[c] = Math.round(v); }
      out[k] = "rgb(" + r[0] + "," + r[1] + "," + r[2] + ")";
    });
    out.dark = dark; out.cl = cl; out.wet = wet; out.h = h;
    return out;
  }
  function hash(n) { n = Math.imul(n | 0, 0x27d4eb2d) ^ 0x165667b1; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
  function mod(a, m) { return ((a % m) + m) % m; }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
  function stageOf(F) { return F < 0.15 ? 0 : F < 0.66 ? 1 : F < 0.85 ? 2 : 3; }

  function drawWorld(g, W, H, u, t, P, o, ds) {
    var k = W / 800, sc = o.sc * k, hz = H * o.hz, nb = H * o.nb, rt = H * o.rt, rb = H * o.rb, mb = hz + (nb - hz) * 0.5, Fc = u / T;
    function offs(f) { return u * f * o.spd * k; }
    function Fx(x, f) { return Fc + (x - W / 2) / (f * o.spd * k * T); }
    function each(f, sp, pad, fn) {
      var off = offs(f), s = sp * k, i0 = Math.floor((off - pad * k) / s), i1 = Math.ceil((off + W + pad * k) / s);
      for (var i = i0; i <= i1; i++) { var x = i * s - off; fn(i, x, Fx(x, f), hash(i * 131 + Math.round(f * 100))); }
    }
    function tree(x, base, h, c) {
      g.fillStyle = P.trunk; g.fillRect(x - 1.5 * sc, base - h * 0.4, 3 * sc, h * 0.4);
      g.fillStyle = c; g.beginPath(); g.arc(x, base - h * 0.64, h * 0.34, 0, 6.2832); g.fill();
      g.beginPath(); g.arc(x - h * 0.22, base - h * 0.5, h * 0.22, 0, 6.2832); g.fill();
      g.beginPath(); g.arc(x + h * 0.22, base - h * 0.5, h * 0.22, 0, 6.2832); g.fill();
    }
    function house(x, base, w, h, wall, roof) {
      g.fillStyle = wall; g.fillRect(x, base - h, w, h);
      g.fillStyle = roof; g.beginPath(); g.moveTo(x - 4 * sc, base - h); g.lineTo(x + w / 2, base - h - w * 0.3); g.lineTo(x + w + 4 * sc, base - h); g.closePath(); g.fill();
      var cols = Math.max(1, Math.round(w / (24 * sc))), ww = 8 * sc, wh = 10 * sc;
      g.fillStyle = P.glass;
      for (var c = 0; c < cols; c++) { var wx = x + (c + 0.5) * w / cols - ww / 2; g.fillRect(wx, base - h * 0.74, ww, wh); if (h > 52 * sc) g.fillRect(wx, base - h * 0.4, ww, wh); }
      g.fillStyle = P.door; g.fillRect(x + w * 0.42, base - 15 * sc, 7 * sc, 15 * sc);
    }
    function tower(x, base, w, h, col) {
      g.fillStyle = col; g.fillRect(x, base - h, w, h);
      g.fillStyle = P.coping; g.fillRect(x - 2 * sc, base - h - 3 * sc, w + 4 * sc, 3 * sc);
      g.fillStyle = P.glass;
      for (var yy = base - h + 10 * sc; yy < base - 22 * sc; yy += 18 * sc) for (var xx = x + 6 * sc; xx < x + w - 10 * sc; xx += 15 * sc) g.fillRect(xx, yy, 8 * sc, 10 * sc);
      g.fillStyle = P.door; g.fillRect(x + w * 0.4, base - 14 * sc, 9 * sc, 14 * sc);
    }
    function barn(x, base) {
      g.fillStyle = P.wall2; g.fillRect(x, base - 26 * sc, 46 * sc, 26 * sc);
      g.fillStyle = P.roof; g.beginPath(); g.moveTo(x - 3 * sc, base - 26 * sc); g.lineTo(x + 23 * sc, base - 42 * sc); g.lineTo(x + 49 * sc, base - 26 * sc); g.closePath(); g.fill();
      g.fillStyle = P.door; g.fillRect(x + 17 * sc, base - 16 * sc, 12 * sc, 16 * sc);
    }
    function church(x, base) {
      g.fillStyle = P.flint; g.fillRect(x, base - 34 * sc, 14 * sc, 34 * sc); g.fillRect(x + 14 * sc, base - 18 * sc, 34 * sc, 18 * sc);
      g.fillStyle = P.roof; g.beginPath(); g.moveTo(x - 2 * sc, base - 34 * sc); g.lineTo(x + 7 * sc, base - 48 * sc); g.lineTo(x + 16 * sc, base - 34 * sc); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x + 12 * sc, base - 18 * sc); g.lineTo(x + 31 * sc, base - 30 * sc); g.lineTo(x + 50 * sc, base - 18 * sc); g.closePath(); g.fill();
    }
    function windpump(x, base, tt, ph) {
      g.fillStyle = P.lamp; g.beginPath(); g.moveTo(x - 4 * sc, base); g.lineTo(x - 2 * sc, base - 52 * sc); g.lineTo(x + 2 * sc, base - 52 * sc); g.lineTo(x + 4 * sc, base); g.closePath(); g.fill();
      g.strokeStyle = P.lamp; g.lineWidth = 2 * sc; var a0 = tt * 1.1 + ph;
      for (var q = 0; q < 4; q++) { var a = a0 + q * 1.5708; g.beginPath(); g.moveTo(x, base - 52 * sc); g.lineTo(x + Math.cos(a) * 20 * sc, base - 52 * sc + Math.sin(a) * 20 * sc); g.stroke(); }
    }
    function turbine(x, base, tt, ph) {
      g.strokeStyle = P.dark > 0.5 ? "#7d89a3" : "#f4f7fa"; g.lineWidth = 2 * sc;
      g.beginPath(); g.moveTo(x, base); g.lineTo(x, base - 64 * sc); g.stroke();
      for (var q = 0; q < 3; q++) { var a = tt + ph + q * 2.0944; g.beginPath(); g.moveTo(x, base - 64 * sc); g.lineTo(x + Math.cos(a) * 28 * sc, base - 64 * sc + Math.sin(a) * 28 * sc); g.stroke(); }
    }
    function lamp(x, base) {
      g.fillStyle = P.lamp; g.fillRect(x - sc, base - 58 * sc, 2 * sc, 58 * sc); g.fillRect(x - sc, base - 58 * sc, 12 * sc, 2 * sc);
      if (P.dark > 0.33) { g.globalAlpha = 0.25; g.fillStyle = "#ffe2a0"; g.beginPath(); g.arc(x + 11 * sc, base - 55 * sc, 14 * sc, 0, 6.2832); g.fill(); g.globalAlpha = 1; }
      g.fillStyle = P.dark > 0.33 ? "#ffe2a0" : P.lamp; g.fillRect(x + 8 * sc, base - 57 * sc, 7 * sc, 3 * sc);
    }
    function pole(x, base) {
      g.fillStyle = P.trunk; g.fillRect(x - sc, base - 70 * sc, 2 * sc, 70 * sc); g.fillRect(x - 9 * sc, base - 66 * sc, 18 * sc, 2 * sc);
    }
    function abbey(x, base, s2) {
      g.fillStyle = P.tower; g.fillRect(x, base - 72 * s2, 26 * s2, 72 * s2); g.fillRect(x - 3 * s2, base - 76 * s2, 32 * s2, 5 * s2); g.fillRect(x + 34 * s2, base - 40 * s2, 52 * s2, 40 * s2);
      g.fillRect(x + 66 * s2, base - 62 * s2, 18 * s2, 24 * s2);
      g.fillStyle = P.roof; g.beginPath(); g.moveTo(x + 31 * s2, base - 40 * s2); g.lineTo(x + 50 * s2, base - 54 * s2); g.lineTo(x + 66 * s2, base - 40 * s2); g.closePath(); g.fill();
      g.fillStyle = P.glass; g.fillRect(x + 9 * s2, base - 56 * s2, 7 * s2, 14 * s2); g.fillRect(x + 42 * s2, base - 28 * s2, 6 * s2, 14 * s2); g.fillRect(x + 58 * s2, base - 28 * s2, 6 * s2, 14 * s2);
    }
    function cathedral(x, base, s2) {
      g.fillStyle = P.tower; g.fillRect(x, base - 34 * s2, 84 * s2, 34 * s2); g.fillRect(x + 28 * s2, base - 64 * s2, 24 * s2, 32 * s2);
      g.fillStyle = P.flint; g.beginPath(); g.moveTo(x + 26 * s2, base - 64 * s2); g.lineTo(x + 40 * s2, base - 152 * s2); g.lineTo(x + 54 * s2, base - 64 * s2); g.closePath(); g.fill();
      g.fillStyle = P.glass; g.fillRect(x + 36 * s2, base - 52 * s2, 8 * s2, 16 * s2); g.fillRect(x + 10 * s2, base - 24 * s2, 6 * s2, 12 * s2); g.fillRect(x + 66 * s2, base - 24 * s2, 6 * s2, 12 * s2);
    }

    // sky, sun, moon, stars, clouds (all driven by the hour and the weather)
    var gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, P.skyA); gr.addColorStop(1, P.skyB);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    var hr = P.h, dk = P.dark, clr = 1 - P.cl * 0.88;
    if (dk > 0.25) {
      g.fillStyle = "#fff";
      for (var si = 0; si < 30; si++) { g.globalAlpha = (0.35 + 0.6 * Math.abs(Math.sin(t * 1.1 + si * 1.7))) * Math.min(1, (dk - 0.25) / 0.5) * clr; g.fillRect(hash(si * 7 + 1) * W, hash(si * 13 + 5) * hz * 0.85, 1.6 * k + 0.4, 1.6 * k + 0.4); }
      g.globalAlpha = 1;
    }
    var sph = (hr - 6.8) / 13.2, sx = W * (0.1 + 0.8 * Math.min(1, Math.max(0, sph))), sy = hz - Math.sin(Math.PI * sph) * hz * 0.78 + hz * 0.06;
    if (sph > -0.1 && sph < 1.1) {
      g.fillStyle = P.sun;
      g.globalAlpha = 0.3 * clr; g.beginPath(); g.arc(sx, sy, 30 * sc, 0, 6.2832); g.fill();
      g.globalAlpha = clr; g.beginPath(); g.arc(sx, sy, 16 * sc, 0, 6.2832); g.fill(); g.globalAlpha = 1;
    }
    var mph = ((hr >= 12 ? hr - 18.5 : hr + 5.5)) / 13;
    if (mph > 0 && mph < 1 && dk > 0.3) {
      var mx = W * (0.1 + 0.8 * mph), my = hz - Math.sin(Math.PI * mph) * hz * 0.7 + hz * 0.06;
      g.globalAlpha = Math.min(1, (dk - 0.3) / 0.4) * clr; g.fillStyle = "#e6ebf7"; g.beginPath(); g.arc(mx, my, 13 * sc, 0, 6.2832); g.fill();
      g.fillStyle = "#cdd5ea"; g.beginPath(); g.arc(mx - 4 * sc, my - 3 * sc, 3 * sc, 0, 6.2832); g.fill(); g.beginPath(); g.arc(mx + 4 * sc, my + 4 * sc, 2.2 * sc, 0, 6.2832); g.fill(); g.globalAlpha = 1;
    }
    g.fillStyle = P.cloud;
    for (var ci = 0; ci < 10; ci++) {
      var strength = ci < 3 ? 1 : Math.min(1, P.cl * 1.4);
      if (strength < 0.05) continue;
      var cw = (60 + 40 * hash(ci * 5 + 2)) * sc * (1 + P.cl * 0.7);
      var cxx = mod(hash(ci * 11 + 3) * W * 1.4 + t * (5 + ci * 1.5) * k - offs(0.04), W * 1.4 + cw) - cw;
      var cyy = hz * (0.1 + 0.55 * hash(ci * 17 + 9));
      g.globalAlpha = (0.85 - 0.55 * dk) * strength;
      rr(g, cxx, cyy, cw, 9 * sc, 4.5 * sc); rr(g, cxx + cw * 0.2, cyy - 8 * sc, cw * 0.5, 9 * sc, 4.5 * sc);
    }
    g.globalAlpha = 1;

    // far hills
    g.fillStyle = P.far; g.beginPath(); g.moveTo(0, hz + 2);
    var offH = offs(0.1);
    for (var hx = 0; hx <= W; hx += 8) { var hs = (hx + offH) / k; g.lineTo(hx, hz - (18 + 14 * Math.sin(hs * 0.006) + 7 * Math.sin(hs * 0.017 + 1.7)) * sc); }
    g.lineTo(W, hz + 2); g.closePath(); g.fill();

    // far objects: Wymondham Abbey at the start, Norwich Cathedral at the end, wind turbines in between
    var farF = 0.15, offF = offs(farF);
    abbey(0.2 * W - offF, hz + 2, sc * 1.1);
    cathedral(T * farF * o.spd * k + 0.74 * W - offF, hz + 2, sc * 1.1);
    each(farF, 260, 120, function (i, x, F, r) { if (stageOf(F) === 1 && r < 0.45) turbine(x, hz + 2, t * 1.4, r * 40); });

    // fields
    var fg = g.createLinearGradient(0, hz, 0, nb); fg.addColorStop(0, P.field1); fg.addColorStop(1, P.field2);
    g.fillStyle = fg; g.fillRect(0, hz, W, nb - hz);

    // mid layer: houses, trees, farms, city blocks
    each(0.4, 110, 190, function (i, x, F, r) {
      var st = stageOf(F), r2 = hash(i * 3 + 1), r3 = hash(i * 5 + 2), walls = [P.wall1, P.wall2, P.wall3];
      if (st === 0) {
        if (r < 0.8) house(x, mb, (62 + 40 * r2) * sc, (48 + 36 * r3) * sc, walls[Math.floor(r * 10) % 3], P.roof);
        else if (r < 0.92) tree(x + 20 * sc, mb, 60 * sc, P.tree);
      } else if (st === 1) {
        if (r < 0.42) { var n = 1 + Math.floor(r2 * 3); for (var q = 0; q < n; q++) tree(x + q * 26 * sc, mb, (44 + 40 * hash(i * 9 + q)) * sc, q % 2 ? P.tree2 : P.tree); }
        else if (r < 0.5) barn(x, mb);
        else if (r < 0.56) church(x, mb);
        else if (r < 0.61) windpump(x, mb, t, r2 * 6);
      } else if (st === 2) {
        if (r < 0.75) house(x, mb, (50 + 22 * r2) * sc, (40 + 16 * r3) * sc, walls[Math.floor(r * 10) % 3], P.roof);
        else tree(x + 12 * sc, mb, (44 + 26 * r2) * sc, P.tree2);
      } else {
        tower(x, mb, (54 + 40 * r2) * sc, (90 + 100 * r3) * sc, [P.brick, P.wall3, P.wall2][Math.floor(r * 10) % 3]);
      }
    });

    // near layer: lamp posts and poles, then hedge or low wall
    each(0.8, 46, 50, function (i, x, F, r) {
      var st = stageOf(F);
      if ((st >= 2 && r < 0.2) || (st === 0 && r < 0.14)) lamp(x, nb);
      else if (st === 1 && r < 0.05) pole(x, nb);
    });
    var offN = offs(0.8);
    for (var nx = 0; nx <= W; nx += 4) {
      var Fn = Fx(nx, 0.8), sn = nx + offN, stn = stageOf(Fn);
      if (stn === 1 || (stn === 2 && hash(Math.floor(sn / (90 * k))) < 0.7)) {
        var hh = (11 + 5 * Math.sin(sn / k * 0.07) + 3 * Math.sin(sn / k * 0.23)) * sc;
        g.fillStyle = (Math.floor(sn / (60 * k)) & 1) ? P.hedge : P.hedge2; g.fillRect(nx, nb - hh, 4, hh + 1);
      } else {
        g.fillStyle = P.brick; g.fillRect(nx, nb - 14 * sc, 4, 14 * sc + 1);
        if (mod(sn, 120 * k) < 8 * k) { g.fillStyle = P.brick2; g.fillRect(nx, nb - 19 * sc, 4, 5 * sc); }
        g.fillStyle = P.coping; g.fillRect(nx, nb - 14 * sc, 4, 2 * sc);
      }
    }

    // verge, kerb, road and moving lane markings
    g.fillStyle = P.grass; g.fillRect(0, nb, W, H - nb);
    g.fillStyle = P.kerb; g.fillRect(0, rt - 2 * sc, W, 2 * sc);
    g.fillStyle = P.road; g.fillRect(0, rt, W, rb - rt);
    var dl = 26 * sc, per = dl + 22 * sc, od = mod(u * o.roadSpd * k, per);
    g.fillStyle = P.dash;
    for (var dx = -od; dx < W; dx += per) g.fillRect(dx, (rt + rb) / 2 - sc, dl, 2.4 * sc);

    if (P.wet > 0.05) {
      g.fillStyle = "rgba(255,255,255," + (0.07 * P.wet).toFixed(3) + ")"; g.fillRect(0, rt, W, (rb - rt) * 0.4);
      g.fillStyle = "rgba(255,255,255," + (0.05 * P.wet).toFixed(3) + ")";
      for (var wi = 0; wi < 7; wi++) g.fillRect(mod(hash(wi * 19 + 3) * W - u * o.roadSpd * k * 0.6, W + 80 * k) - 40 * k, rt + (rb - rt) * (0.15 + 0.7 * hash(wi * 23 + 1)), 60 * k, 1.6 * k);
    }
    // passing traffic on the far lane, birds in the sky
    var cl = [["#c0392b", "#f4f4f4"], ["#2c3e50", "#d9d9d9"], ["#e8e8e8", "#555"], ["#1f6f8b", "#eee"], ["#b8860b", "#222"]];
    var lane = rt + (rb - rt) * 0.2, cw = 46 * sc, chh = 15 * sc, cyc = W + 400 * k, rs = u * o.roadSpd * k * 2.4;
    for (var ci = 0; ci < 3; ci++) {
      var cx = mod(hash(ci * 41 + 5) * cyc - rs - ci * 330 * k, cyc) - 200 * k, col = cl[Math.floor(hash(ci * 13 + 2) * cl.length)];
      g.fillStyle = col[0]; g.fillRect(cx, lane - chh, cw, chh * 0.65);
      g.fillRect(cx + cw * 0.22, lane - chh * 1.55, cw * 0.5, chh * 0.6);
      g.fillStyle = P.dark > 0.4 ? "rgba(255,230,160,.55)" : "rgba(180,210,235,.7)"; g.fillRect(cx + cw * 0.27, lane - chh * 1.45, cw * 0.4, chh * 0.4);
      g.fillStyle = "#15191d"; g.beginPath(); g.arc(cx + cw * 0.2, lane - chh * 0.3, chh * 0.3, 0, 6.2832); g.arc(cx + cw * 0.8, lane - chh * 0.3, chh * 0.3, 0, 6.2832); g.fill();
      if (P.dark > 0.33) { var hx = ds > 0 ? cx : cx + cw; g.fillStyle = "#fff6c8"; g.fillRect(hx - 2 * sc, lane - chh * 0.85, 4 * sc, 3 * sc);
        g.globalAlpha = 0.18; g.beginPath(); g.arc(hx, lane - chh * 0.7, 12 * sc, 0, 6.2832); g.fill(); g.globalAlpha = 1; }
    }
    if (P.wet < 0.5 && P.dark < 0.5) {
      g.strokeStyle = "rgba(40,50,60,.65)"; g.lineWidth = Math.max(1, 1.3 * k); g.lineCap = "round";
      for (var bi = 0; bi < 4; bi++) {
        var bx = mod(hash(bi * 7 + 1) * (W + 200 * k) + t * 18 * k * (0.6 + hash(bi)) - u * k * 0.35, W + 200 * k) - 100 * k;
        var by = hz * (0.25 + 0.5 * hash(bi * 5 + 3)) + Math.sin(t * 0.9 + bi) * 4 * k, fl = Math.sin(t * 7 + bi * 2) * 3 * k, bs = 7 * sc;
        g.beginPath(); g.moveTo(bx - bs, by + fl); g.quadraticCurveTo(bx - bs / 2, by - bs / 2, bx, by); g.quadraticCurveTo(bx + bs / 2, by - bs / 2, bx + bs, by + fl); g.stroke();
      }
    }
    // fast foreground posts seen from the window
    if (o.fg) each(2.2, 560, 80, function (i, x) { g.fillStyle = "rgba(10,14,20,.82)"; g.fillRect(x, 0, 9 * k * o.fg, H); });

    if (P.wet > 0.05) {
      g.globalAlpha = 0.14 * P.wet; g.fillStyle = P.skyB; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      var nr = Math.round(150 * P.wet * Math.min(2, W / 800 + 0.4)), slant = o.slant * (ds || 1);
      g.strokeStyle = P.dark > 0.4 ? "rgba(190,205,235,.5)" : "rgba(225,235,250,.6)"; g.lineWidth = Math.max(1, 1.2 * k); g.beginPath();
      for (var ri = 0; ri < nr; ri++) {
        var spd = (700 + 500 * hash(ri * 3 + 1)) * k, len = (14 + 16 * hash(ri * 5 + 2)) * k;
        var ry = mod(hash(ri * 7 + 3) * (H + len) + t * spd, H + len) - len, rx0 = hash(ri * 11 + 4) * (W + 240 * k) - 120 * k;
        var rx = mod(rx0 - slant * ry, W + 240 * k) - 120 * k;
        g.moveTo(rx + slant * len, ry - len); g.lineTo(rx, ry);
      }
      g.stroke();
      if (o.drops) {
        var nd = Math.round(18 * P.wet);
        for (var di = 0; di < nd; di++) {
          var dx = (0.06 + 0.88 * hash(di * 13 + 1)) * W, dy0 = (0.12 + 0.55 * hash(di * 17 + 2)) * H, trav = (30 + 60 * hash(di * 19 + 3)) * k;
          var fr = mod(t * (0.05 + 0.08 * hash(di * 23 + 4)) + hash(di * 29 + 5), 1), dy = dy0 + fr * trav, dr = (2.2 + 3 * hash(di * 31 + 6)) * k * 1.3;
          var da = Math.sin(Math.PI * fr);
          g.globalAlpha = 0.35 * da; g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = Math.max(1, k); g.beginPath(); g.moveTo(dx, dy - trav * 0.5 * fr - dr); g.lineTo(dx, dy - dr); g.stroke();
          g.globalAlpha = 0.5 * da; g.fillStyle = "rgba(235,242,255,.32)"; g.beginPath(); g.ellipse(dx, dy, dr * 0.8, dr, 0, 0, 6.2832); g.fill();
          g.fillStyle = "rgba(255,255,255,.8)"; g.beginPath(); g.arc(dx - dr * 0.25, dy - dr * 0.3, dr * 0.22, 0, 6.2832); g.fill();
        }
        g.globalAlpha = 1;
      }
    }

    // fade at the ends of the loop
    var fa = Math.max(0, (0.03 - Fc) / 0.03, (Fc - 0.97) / 0.03);
    if (fa > 0) { g.globalAlpha = Math.min(1, fa); g.fillStyle = P.skyB; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }

  var sideCv = $("#sideCv"), winCv = $("#winCv");
  var SIDE = { hz: 0.5, nb: 0.74, rt: 0.76, rb: 0.92, sc: 0.9, spd: 0.55, roadSpd: 2.6, fg: 0, slant: 0.22, drops: false };
  var WIN = { hz: 0.44, nb: 0.68, rt: 0.70, rb: 0.84, sc: 1.45, spd: 1, roadSpd: 5, fg: 1.6, slant: 0.38, drops: true };
  var ride = { hour: 12, dir: "rtl", jt: 0, clock: 0, playing: true, last: 0, raf: 0, vis: true, hudKey: "" };
  var WX = { clear: { c: 0.1, w: 0 }, cloudy: { c: 0.65, w: 0 }, rain: { c: 0.92, w: 1 } };
  ride.wx = { mode: "auto", name: "clear", c: 0.1, w: 0, tc: 0.1, tw: 0, next: 0 };
  function wxPick(name) { ride.wx.name = name; ride.wx.tc = WX[name].c; ride.wx.tw = WX[name].w; }
  function wxAutoPick() { var r = Math.random(); wxPick(r < 0.38 ? "clear" : r < 0.62 ? "cloudy" : "rain"); ride.wx.next = ride.clock + 40 + Math.random() * 50; }
  function wxStep(dt) {
    var w = ride.wx;
    if (w.mode === "auto" && ride.clock >= w.next) wxAutoPick();
    var a = Math.min(1, dt / 5); w.c += (w.tc - w.c) * a; w.w += (w.tw - w.w) * a;
  }
  wxAutoPick(); ride.wx.c = ride.wx.tc; ride.wx.w = ride.wx.tw;
  (function () { if (typeof wxFresh === 'function' && wxFresh()) { ride.wx.mode = 'live'; wxPick(wxCondName()); ride.wx.c = ride.wx.tc; ride.wx.w = ride.wx.tw; $('#sceneWx').value = 'live'; } else { $('#sceneWx').value = 'auto'; } })();
  var calmMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  function fit(cv) {
    var r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (w < 2 || h < 2) return null;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return cv.getContext("2d");
  }
  function rideDraw() {
    var f = ride.jt / DUR, u = (ride.dir === "ltr" ? f : 1 - f) * T, w = ride.wx;
    if (ride.auto) ride.hour = ride.dir === "ltr" ? 17 + 4.6 * f : 7 + 3 * f; // going home: evening turns to night; going to work: early morning to morning
    var P = blendPal(ride.hour, w.c, w.w), ds = ride.dir === "ltr" ? 1 : -1;
    var g1 = fit(sideCv), g2 = fit(winCv);
    if (g1) drawWorld(g1, sideCv.width, sideCv.height, u, ride.clock, P, SIDE, ds);
    if (g2) drawWorld(g2, winCv.width, winCv.height, u, ride.clock, P, WIN, ds);
    var st = stageOf(u / T), lab = w.w > 0.55 ? "Rain" : w.w > 0.12 ? "Drizzle" : w.c > 0.4 ? "Cloudy" : "Clear";
    var key = st + lab;
    key += ride.wx.mode;
    if (key !== ride.hudKey) { ride.hudKey = key; $("#hudStage").textContent = STAGE_NAMES[st] + " · " + lab ; }
    $("#prog").style.setProperty("--p", (u / T).toFixed(4));
  }
  function rideLoop(ts) {
    var dt = ride.last ? Math.min(0.1, (ts - ride.last) / 1000) : 0; ride.last = ts;
    if (ride.playing) { ride.jt = (ride.jt + dt) % DUR; ride.clock += dt; wxStep(dt); }
    rideDraw();
    ride.raf = requestAnimationFrame(rideLoop);
  }
  function rideStart() { if (calmMotion || ride.raf || !ride.vis || !ride.playing) return; ride.last = 0; ride.raf = requestAnimationFrame(rideLoop); }
  function rideStop() { if (ride.raf) { cancelAnimationFrame(ride.raf); ride.raf = 0; } }
  $("#rideToggle").addEventListener("click", function () {
    ride.playing = !ride.playing; this.textContent = ride.playing ? "Pause ride" : "Resume ride";
    if (ride.playing) rideStart(); else rideStop();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { ride.vis = en[0].isIntersecting; if (ride.vis) rideStart(); else rideStop(); }).observe($("#ride"));
  }
  window.addEventListener("resize", function () { if (!ride.raf) rideDraw(); });
  if (calmMotion) { ride.jt = DUR * 0.3; $("#rideToggle").hidden = true; }

  (function () {
    var sel = $("#sceneTime");
    function words(h) { return h < 5 ? "Night" : h < 7 ? "Early morning" : h < 12 ? "Morning" : h < 14 ? "Midday" : h < 16.5 ? "Afternoon" : h < 19 ? "Evening" : h < 21 ? "Dusk" : "Night"; }
    for (var hh = 0; hh < 24; hh++) { var op = document.createElement("option"); op.value = String(hh); op.textContent = pad(hh) + ":00 · " + words(hh); sel.appendChild(op); }
  })();
  $("#sceneTime").addEventListener("change", function () { sceneTick(); });
  $("#sceneWx").addEventListener("change", function () {
    ride.wx.mode = this.value;
    if (this.value === "live") { if (wxFresh()) wxPick(wxCondName()); else { ride.wx.mode = "auto"; wxAutoPick(); } }
    else if (this.value === "auto") wxAutoPick(); else wxPick(this.value);
    if (calmMotion) { ride.wx.c = ride.wx.tc; ride.wx.w = ride.wx.tw; }
    if (!ride.raf) rideDraw();
  });

  /* ---------- start ---------- */
  var today = ukToday();
  $("#lDate").value = today; $("#lDate").max = today;
  expireWatch(); fillStops(); renderStoreNote(); renderAll(); sceneTick(); homeTick(); showTab(location.hash.slice(1)); rideDraw(); rideStart();
  wxLive(); setInterval(wxLive, 20 * 60000);
})();
