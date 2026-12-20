/* Month-view calendar for /events/. Reads the event list embedded in the page (#events-data); no external libraries.
   Dates are club-local (Central) strings, so they are never converted to the visitor's time zone. */
(function () {
  var root = document.querySelector("[data-cal]");
  var dataEl = document.getElementById("events-data");
  if (!root || !dataEl) return;

  var events = JSON.parse(dataEl.textContent || "[]");
  var byDay = {};
  function add(e) { (byDay[e.day] = byDay[e.day] || []).push(e); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function key(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

  // Weekly series are stored once; expand them into one entry per date (two years ahead of today, or until the end date).
  var horizon = new Date(); horizon.setFullYear(horizon.getFullYear() + 2);
  events.forEach(function (e) {
    if (!e.repeat) { add(e); return; }
    var p = e.day.split("-");
    var y = +p[0], m = +p[1] - 1, d0 = +p[2];
    var wd = new Date(y, m, d0).getDay();
    var last = e.until ? e.until : key(horizon);
    var skip = e.skip || [];
    var step = e.interval || 1;
    for (var i = 0; i < 600; i++) {
      var d;
      if (e.freq === "monthly") {
        var first = new Date(y, m + i * step, 1);
        d = new Date(first.getFullYear(), first.getMonth(), 1 + ((wd - first.getDay() + 7) % 7) + 7 * ((e.nth || 1) - 1));
      } else {
        d = new Date(y, m, d0 + i * 7 * step);
      }
      var k = key(d);
      if (k > last) break;
      if (skip.indexOf(k) === -1) add(Object.assign({}, e, { day: k, start: k + e.start.slice(10), end: k + e.end.slice(10) }));
    }
  });

  var grid = root.querySelector("[data-cal-grid]");
  var titleEl = root.querySelector("[data-cal-title]");
  var dialog = document.querySelector("[data-cal-dialog]");
  var body = document.querySelector("[data-cal-dialog-body]");
  var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  var DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : s; return d.innerHTML; }
  function todayStr() {
    try { return new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" }); }
    catch (e) { var n = new Date(); return n.getFullYear() + "-" + pad(n.getMonth() + 1) + "-" + pad(n.getDate()); }
  }
  function time12(s) {
    var h = parseInt(s.slice(11, 13), 10), m = s.slice(14, 16);
    return ((h + 11) % 12 + 1) + ":" + m + " " + (h < 12 ? "AM" : "PM");
  }
  function longDate(day) {
    var p = day.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  }

  var t = todayStr().split("-");
  var cur = { y: +t[0], m: +t[1] - 1 };
  var hash = /^#(\d{4})-(\d{2})$/.exec(location.hash);
  if (hash && +hash[2] >= 1 && +hash[2] <= 12) cur = { y: +hash[1], m: +hash[2] - 1 };

  function render() {
    var first = new Date(cur.y, cur.m, 1);
    var days = new Date(cur.y, cur.m + 1, 0).getDate();
    var today = todayStr();
    titleEl.textContent = MONTHS[cur.m] + " " + cur.y;
    var html = DOW.map(function (d) { return '<div class="cal-dow" role="columnheader">' + d + "</div>"; }).join("");
    for (var i = 0; i < first.getDay(); i++) html += '<div class="cal-cell is-empty" role="gridcell"></div>';
    for (var d = 1; d <= days; d++) {
      var key = cur.y + "-" + pad(cur.m + 1) + "-" + pad(d);
      var list = byDay[key] || [];
      var cls = "cal-cell" + (key === today ? " is-today" : "") + (key < today ? " is-past" : "") + (list.length ? " has-events" : "");
      html += '<div class="' + cls + '" role="gridcell" data-day="' + key + '"><span class="cal-num">' + d + "</span>";
      if (list.length) {
        html += '<span class="cal-chips">';
        list.slice(0, 3).forEach(function (e) {
          html += '<button type="button" class="cal-chip cat-' + esc(e.category.toLowerCase()) + (e.cancelled ? " is-cancelled" : "") + (e.repeat ? " is-repeat" : "") +
                  '" data-id="' + esc(e.id) + '"><span class="cal-chip-time">' + time12(e.start).replace(":00", "").replace(" ", "").toLowerCase() +
                  "</span> " + esc(e.title) + "</button>";
        });
        if (list.length > 3) html += '<span class="cal-more">+' + (list.length - 3) + " more</span>";
        html += "</span>";
        html += '<span class="cal-dots" aria-hidden="true">' + list.map(function () { return "<i></i>"; }).join("") + "</span>";
      }
      html += "</div>";
    }
    grid.innerHTML = html;
  }

  function find(id, day) { return (byDay[day] || []).filter(function (e) { return e.id === id; })[0]; }

  function detail(e, backDay) {
    var when = (e.repeat ? esc(e.recur) + "<br>" : "") + longDate(e.day) + "<br>" + time12(e.start) + " &ndash; " + time12(e.end) + " Central";
    var where = e.where ? "<dt>Where</dt><dd>" + esc(e.location) + (e.location && e.address ? "<br>" : "") + esc(e.address) +
      (e.map ? '<br><a href="' + esc(e.map) + '" target="_blank" rel="noopener">Open in Maps</a>' : "") + "</dd>" : "";
    body.innerHTML =
      (backDay ? '<button type="button" class="cal-back" data-back="' + backDay + '">&larr; All events that day</button>' : "") +
      '<p class="ev-cat"><span class="ev-badge">' + esc(e.category) + "</span>" + (e.repeat ? ' <span class="ev-badge">' + esc(e.badge) + "</span>" : "") + (e.cancelled ? ' <span class="ev-badge ev-badge-cancelled">Cancelled</span>' : "") + "</p>" +
      '<h2 id="cal-dialog-title">' + esc(e.title) + "</h2>" +
      (e.note ? '<p class="ev-banner" role="note">' + esc(e.note) + "</p>" : "") +
      '<dl class="ev-facts"><dt>When</dt><dd>' + when + "</dd>" + where + "</dl>" +
      '<div class="cal-dialog-text">' + e.html + "</div>" +
      '<p class="cal-actions"><span class="cal-actions-label">Add to calendar:</span>' +
      '<a class="cal-action" href="' + esc(e.gcal) + '" target="_blank" rel="noopener">Google</a>' +
      '<a class="cal-action" href="' + esc(e.outlook) + '" target="_blank" rel="noopener">Outlook.com</a>' +
      '<a class="cal-action" href="' + esc(e.o365) + '" target="_blank" rel="noopener">Microsoft 365</a>' +
      (e.ics ? '<a class="cal-action" href="' + esc(e.ics) + '" download>Apple / .ics</a>' : "") + "</p>" +
      '<p class="cal-dialog-foot"><a href="' + esc(e.url) + '">Open the full event page</a></p>' +
      '<button type="button" class="cal-close" data-close aria-label="Close" autofocus>&times;</button>';
  }

  function dayList(day) {
    var list = byDay[day] || [];
    body.innerHTML = '<h2 id="cal-dialog-title">' + esc(longDate(day)) + '</h2><ul class="cal-daylist">' +
      list.map(function (e) {
        return '<li><button type="button" data-id="' + esc(e.id) + '" data-from="' + day + '"><span class="cal-chip-time">' + time12(e.start) +
               "</span> " + esc(e.title) + (e.cancelled ? " (cancelled)" : "") + "</button></li>";
      }).join("") + '</ul><button type="button" class="cal-close" data-close aria-label="Close" autofocus>&times;</button>';
  }

  function open() { if (!dialog.open) { dialog.showModal(); } }

  grid.addEventListener("click", function (ev) {
    var chip = ev.target.closest(".cal-chip");
    if (chip) { detail(find(chip.getAttribute("data-id"), chip.closest(".cal-cell").getAttribute("data-day"))); open(); return; }
    var cell = ev.target.closest(".cal-cell.has-events");
    if (!cell) return;
    var list = byDay[cell.getAttribute("data-day")];
    if (list.length === 1) detail(list[0]); else dayList(cell.getAttribute("data-day"));
    open();
  });
  dialog.addEventListener("click", function (ev) {
    if (ev.target === dialog || ev.target.closest("[data-close]")) { dialog.close(); return; }
    var back = ev.target.closest("[data-back]");
    if (back) { dayList(back.getAttribute("data-back")); return; }
    var pick = ev.target.closest(".cal-daylist button");
    if (pick) detail(find(pick.getAttribute("data-id"), pick.getAttribute("data-from")), pick.getAttribute("data-from"));
  });

  function go(delta) { var d = new Date(cur.y, cur.m + delta, 1); cur = { y: d.getFullYear(), m: d.getMonth() }; render(); }
  root.querySelector("[data-cal-prev]").addEventListener("click", function () { go(-1); });
  root.querySelector("[data-cal-next]").addEventListener("click", function () { go(1); });
  root.querySelector("[data-cal-today]").addEventListener("click", function () { var n = todayStr().split("-"); cur = { y: +n[0], m: +n[1] - 1 }; render(); });

  // Hide upcoming-list rows that ended since the site was last built.
  var now = todayStr() + "T" + new Date().toLocaleTimeString("en-GB", { timeZone: "America/Chicago", hour: "2-digit", minute: "2-digit" });
  document.querySelectorAll(".ev-row[data-end]").forEach(function (r) { if (r.getAttribute("data-end") < now) r.hidden = true; });

  render();
})();
