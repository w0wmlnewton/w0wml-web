(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "w0wml-net-control-v1";
  var TZ = "America/Chicago";
  var PH = {A:"Alfa",B:"Bravo",C:"Charlie",D:"Delta",E:"Echo",F:"Foxtrot",G:"Golf",H:"Hotel",I:"India",J:"Juliett",K:"Kilo",L:"Lima",M:"Mike",N:"November",O:"Oscar",P:"Papa",Q:"Quebec",R:"Romeo",S:"Sierra",T:"Tango",U:"Uniform",V:"Victor",W:"Whiskey",X:"X-ray",Y:"Yankee",Z:"Zulu",0:"Zero",1:"One",2:"Two",3:"Three",4:"Four",5:"Five",6:"Six",7:"Seven",8:"Eight",9:"Nine","/":"Stroke"};

  function chicagoDate() { try { return new Date().toLocaleDateString("en-CA", { timeZone: TZ }); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function clock(ms) { try { return new Date(ms == null ? Date.now() : ms).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }); } catch (e) { return new Date(ms == null ? Date.now() : ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); } }
  /* Repeaters offered in the setup list. To add one, add a line here (the first is the default). */
  var REPEATERS = [
    { id: "newton", name: "Newton Repeater", freq: "147.030 MHz", pl: "114.8" }
  ];
  function repeater() {
    var id = S && S.setup && S.setup.repeater;
    return REPEATERS.filter(function (r) { return r.id === id; })[0] || REPEATERS[0];
  }
  function rptText() { var r = repeater(); return r.name + ", " + r.freq + ", PL tone " + r.pl; }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function isoOf(t) { return t.getFullYear() + "-" + pad2(t.getMonth() + 1) + "-" + pad2(t.getDate()); }
  function nextMeetingISO(from) {
    var p = (from || chicagoDate()).split("-"), y = +p[0], m = +p[1] - 1, d = +p[2];
    for (var i = 0; i < 3; i++) {
      var first = new Date(y, m + i, 1), day = 1 + ((1 - first.getDay() + 7) % 7) + 7;
      var t = new Date(first.getFullYear(), first.getMonth(), day);
      if (i > 0 || day > d) return isoOf(t);
    }
    return "";
  }
  function fmtDay(iso) { var q = iso.split("-"); return new Date(+q[0], +q[1] - 1, +q[2]).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }); }
  function fmtTime(hhmm) { var h = +hhmm.slice(0, 2), m = hhmm.slice(3, 5); return ((h % 12) || 12) + ":" + m + " " + (h < 12 ? "AM" : "PM"); }
  function clubText() { var d = nextMeetingISO(S.setup.date); return d ? fmtDay(d) + " at 6:00 PM" : ""; }
  /* the next net: the Tuesday after the chosen net date, unless the operator picks another */
  function nextTuesdayISO(from) {
    var p = (from || chicagoDate()).split("-"), t = new Date(+p[0], +p[1] - 1, +p[2]);
    t.setDate(t.getDate() + (((2 - t.getDay() + 7) % 7) || 7));
    return isoOf(t);
  }
  function nextNetText() { var s = S.setup, d = s.nextDate || nextTuesdayISO(s.date); return fmtDay(d) + " at " + fmtTime(s.nextTime || "20:00"); }
  function blank() {
    return { setup: { date: chicagoDate(), ncs: "", name: "", repeater: REPEATERS[0].id },
             rows: [], notes: "", done: {}, netStart: null, netEnd: null, lastId: null, seq: 0 };
  }
  var S = blank();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function load() { try { var v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && v.setup && v.rows) return v; } catch (e) {} return null; }
  function save() { persist(); }
  function idMinutes() { return 10; }

  /* ---------- script ---------- */
  var STEPS = [
    { id: "open", title: "Opening the net", parts: [
      ["say", ["Good evening. This is ", "ncs", ", ", "name", ", net control for the Newton Amateur Radio Association weekly net. The time is ", "now", " Central."]],
      ["say", ["This net meets every Tuesday at 8:00 PM on the ", "rpt", ". Its purpose is to practice good net procedure, share club news, and give everyone a chance to get on the air. It is an informal net. All licensed operators are welcome, including visitors and new operators."]],
      ["say", ["Is there any emergency or priority traffic for this net?"]],
      ["cue", ["Pause five seconds and listen. If you hear \u201cbreak, break,\u201d use the emergency steps in the guide above."]],
      ["say", ["Hearing none, we will proceed. Again, this is ", "ncs", "."]],
      ["cue", ["Press \u201cStart the net\u201d in Run the net below so the ID timer begins."]] ] },
    { id: "short", title: "Short-time and priority check-ins", parts: [
      ["say", ["We will begin with short-time check-ins, stations that have to leave early or have traffic for the net. Short-time stations, please call now with your callsign."]],
      ["cue", ["Log each one with the type \u201cShort-time.\u201d Acknowledge each: \u201cThank you, [name]. Callsign, thank you.\u201d"]] ] },
    { id: "general", title: "General check-ins", parts: [
      ["say", ["Now for general check-ins. Stations wishing to check in to the net, please call now with your callsign, using phonetics, and your first name. I will take stations in the order I hear them."]],
      ["cue", ["Log each station as you hear it. If you catch part of a callsign, say what you heard and ask for it again. Welcome visitors and new operators by name."]],
      ["say", ["Thank you. I have checked in so far: ", "count", " stations. Were there any stations I missed? Please call now."]],
      ["cue", ["Pause, take any late stations, then read the callsigns back from the log to confirm."]] ] },
    { id: "id", title: "Station identification", parts: [
      ["say", ["This is ", "ncs", ", net control for the Newton Amateur Radio Association weekly net."]],
      ["cue", ["Do this at least every ", "idmin", " minutes. The timer in Run the net counts down for you. Press \u201cI just identified\u201d afterward."]] ] },
    { id: "round", title: "Round table", parts: [
      ["say", ["We will now go around the net in the order of check-in. When I call your callsign, go ahead with a comment, a question, or a story from your week, or say \u201cpass.\u201d Please keep it short so everyone gets a turn."]],
      ["cue", ["Call each station from the log by callsign and name. Make a note of questions and announcements in the notes box."]] ] },
    { id: "news", title: "Club news and announcements", parts: [
      ["say", ["Here are a few announcements from the Newton Amateur Radio Association. Our next club meeting is ", "next", ", at the Salvation Army Loan Closet, 424 South 2nd Avenue East in Newton. Everyone is welcome, licensed or not, and you are welcome to bring a friend."]],
      ["cue", ["Read any other announcements from your notes. Invite new operators and GMRS users to a meeting."]] ] },
    { id: "last", title: "Last call", parts: [
      ["say", ["This is ", "ncs", ". Last call for check-ins and for any final traffic. Any station that has not yet checked in, or has something for the net, please call now."]],
      ["cue", ["Pause and listen."]] ] },
    { id: "close", title: "Closing the net", parts: [
      ["say", ["If there is no further business, this net is now closed. We had ", "count", " check-ins tonight. Thank you to everyone who took part, and a special welcome to our visitors and new operators."]],
      ["say", ["The Newton Amateur Radio Association weekly net meets every Tuesday. Our next net is ", "nextnet", ", on the ", "rpt", ". All are welcome. This is ", "ncs", ", ", "name", ", closing the net at ", "now", " Central. 73, and good night."]],
      ["cue", ["Press \u201cEnd the net\u201d in Run the net below, then build and send the report."]] ] }
  ];
  var KEYS = { ncs: "[your callsign]", name: "[your name]", next: "[next club meeting]", nextnet: "[next net]" };

  function fillValue(k) {
    var s = S.setup;
    if (k === "ncs") return (s.ncs || "").toUpperCase();
    if (k === "now") return clock();
    if (k === "count") return String(S.rows.length);
    if (k === "idmin") return String(idMinutes());
    if (k === "next") return clubText();
    if (k === "nextnet") return nextNetText();
    if (k === "rpt") return rptText();
    return s[k] || "";
  }
  function paintFills() {
    var rl = $("rpt-line"); if (rl) rl.textContent = repeater().name + ", " + repeater().freq + ", PL tone " + repeater().pl + " Hz";
    document.querySelectorAll(".fill[data-k]").forEach(function (el) {
      var v = fillValue(el.getAttribute("data-k"));
      el.textContent = v || KEYS[el.getAttribute("data-k")] || "";
      el.classList.toggle("empty", !v);
    });
  }
  function buildScript() {
    var host = $("script"); host.textContent = "";
    STEPS.forEach(function (st, i) {
      var sec = document.createElement("section"); sec.className = "step"; sec.id = "step-" + st.id;
      var head = document.createElement("div"); head.className = "step-head";
      var cb = document.createElement("input"); cb.type = "checkbox"; cb.id = "tick-" + st.id; cb.setAttribute("aria-label", "Mark step done: " + st.title);
      cb.checked = !!S.done[st.id];
      cb.addEventListener("change", function () { S.done[st.id] = cb.checked; sec.classList.toggle("done", cb.checked); save(); });
      var h = document.createElement("h3"); h.textContent = (i + 1) + ". " + st.title;
      head.appendChild(cb); head.appendChild(h); sec.appendChild(head);
      sec.classList.toggle("done", !!S.done[st.id]);
      st.parts.forEach(function (p) {
        var el = document.createElement("p"); el.className = p[0];
        p[1].forEach(function (piece) {
          if (piece === "ncs" || piece === "name" || piece === "next" || piece === "nextnet" || piece === "rpt" || piece === "now" || piece === "count" || piece === "idmin") {
            var sp = document.createElement("span"); sp.className = "fill"; sp.setAttribute("data-k", piece); el.appendChild(sp);
          } else { el.appendChild(document.createTextNode(piece)); }
        });
        sec.appendChild(el);
      });
      host.appendChild(sec);
    });
    paintFills();
  }

  /* ---------- setup ---------- */
  var SETUP = { "s-date": "date", "s-rpt": "repeater", "s-ncs": "ncs", "s-name": "name", "s-nextd": "nextDate", "s-nextt": "nextTime" };
  function fillRepeaters() {
    var sel = $("s-rpt"); sel.textContent = "";
    REPEATERS.forEach(function (r) { var o = document.createElement("option"); o.value = r.id; o.textContent = r.name + " \u2013 " + r.freq; sel.appendChild(o); });
    sel.value = repeater().id;
  }
  function syncSetup() {
    fillRepeaters(); Object.keys(SETUP).forEach(function (id) { $(id).value = S.setup[SETUP[id]] || ""; });
    $("s-rpt").value = repeater().id; syncNext(); }
  function syncNext() {
    $("s-nextd").value = S.setup.nextDate || nextTuesdayISO(S.setup.date);
    $("s-nextt").value = S.setup.nextTime || "20:00";
  }
  Object.keys(SETUP).forEach(function (id) {
    $(id).addEventListener("input", function () {
      S.setup[SETUP[id]] = $(id).value;
      if (id === "s-date" && !S.setup.nextDate) syncNext();   // the usual next Tuesday follows the net date
      paintFills(); save();
    });
  });
  $("b-nextreset").addEventListener("click", function () { S.setup.nextDate = ""; S.setup.nextTime = ""; syncNext(); paintFills(); save(); });

  /* ---------- clock and ID timer ---------- */
  function mmss(sec) { sec = Math.max(0, Math.floor(sec)); return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2); }
  function tick() {
    var el = $("clock-text"), alert = $("id-alert"), running = S.netStart && !S.netEnd;
    $("b-start").disabled = !!running; $("b-id").disabled = !running; $("b-end").disabled = !running;
    $("b-start").textContent = S.netStart && S.netEnd ? "Restart the net" : "Start the net";
    if (!S.netStart) { el.textContent = "Not started."; alert.hidden = true; }
    else if (S.netEnd) { el.textContent = "Net ran " + mmss((S.netEnd - S.netStart) / 1000) + " (started " + clock(S.netStart) + ", ended " + clock(S.netEnd) + ")."; alert.hidden = true; }
    else {
      var run = (Date.now() - S.netStart) / 1000, due = S.lastId + idMinutes() * 60 * 1000, left = (due - Date.now()) / 1000;
      el.textContent = "Net running " + mmss(run) + ". Next ID due in " + (left > 0 ? mmss(left) : "0:00") + ".";
      if (left <= 0) { alert.hidden = false; alert.className = "idalert now"; alert.textContent = "ID NOW: say your callsign, then press \u201cI just identified.\u201d"; }
      else if (left <= 60) { alert.hidden = false; alert.className = "idalert soon"; alert.textContent = "ID due in under a minute."; }
      else alert.hidden = true;
    }
    paintFills();
  }
  $("b-start").addEventListener("click", function () { S.netStart = Date.now(); S.netEnd = null; S.lastId = Date.now(); save(); tick(); });
  $("b-id").addEventListener("click", function () { S.lastId = Date.now(); save(); tick(); });
  $("b-end").addEventListener("click", function () { S.netEnd = Date.now(); save(); tick(); });
  setInterval(tick, 1000);

  /* ---------- log ---------- */
  function spell(call) { return call.toUpperCase().split("").map(function (c) { return PH[c] || ""; }).filter(Boolean).join(" "); }
  function cleanCall(v) { return v.toUpperCase().replace(/[^A-Z0-9\/]/g, ""); }
  $("a-call").addEventListener("input", function () { var c = cleanCall($("a-call").value); $("phon").textContent = c ? spell(c) : ""; $("dupmsg").hidden = true; });

  function renderLog() {
    var tb = $("log").querySelector("tbody"); tb.textContent = "";
    S.rows.forEach(function (r, i) {
      var tr = document.createElement("tr");
      function cell(cls) { var td = document.createElement("td"); if (cls) td.className = cls; tr.appendChild(td); return td; }
      cell("n").textContent = String(i + 1);
      function inp(td, key, label) { var x = document.createElement("input"); x.type = "text"; x.value = r[key] || ""; x.setAttribute("aria-label", label + " for check-in " + (i + 1)); x.addEventListener("input", function () { r[key] = key === "call" ? cleanCall(x.value) : x.value; save(); paintFills(); }); td.appendChild(x); }
      inp(cell(), "time", "Time"); inp(cell("call"), "call", "Callsign"); inp(cell(), "name", "Name"); inp(cell(), "loc", "Location");
      var td = cell(), sel = document.createElement("select"); sel.setAttribute("aria-label", "Type for check-in " + (i + 1));
      ["Regular", "Short-time", "Visitor", "New operator", "Late", "Listener"].forEach(function (t) { var o = document.createElement("option"); o.textContent = t; if (t === r.type) o.selected = true; sel.appendChild(o); });
      sel.addEventListener("change", function () { r.type = sel.value; save(); }); td.appendChild(sel);
      inp(cell(), "comment", "Comments");
      var rm = document.createElement("button"); rm.type = "button"; rm.textContent = "\u00d7"; rm.setAttribute("aria-label", "Remove check-in " + (i + 1) + ", " + r.call);
      rm.addEventListener("click", function () { S.rows.splice(i, 1); save(); renderLog(); });
      cell().appendChild(rm);
      tb.appendChild(tr);
    });
    $("log-empty").hidden = S.rows.length > 0;
    $("count").textContent = S.rows.length ? S.rows.length + " check-in" + (S.rows.length === 1 ? "" : "s") + " so far" : "";
    paintFills();
  }
  function addRow(force) {
    var call = cleanCall($("a-call").value);
    if (!call) { $("a-call").focus(); return; }
    if (!force && S.rows.some(function (r) { return r.call === call; })) {
      var m = $("dupmsg"); m.hidden = false; m.textContent = call + " is already in the log. Press \u201cAdd check-in\u201d again to add them anyway.";
      $("f-add").setAttribute("data-dup", call); return;
    }
    S.rows.push({ time: clock(), call: call, name: $("a-name").value.trim(), loc: $("a-loc").value.trim(), type: $("a-type").value, comment: $("a-comment").value.trim() });
    ["a-call", "a-name", "a-loc", "a-comment"].forEach(function (id) { $(id).value = ""; });
    $("phon").textContent = ""; $("dupmsg").hidden = true; $("f-add").removeAttribute("data-dup");
    save(); renderLog(); $("a-call").focus();
  }
  $("f-add").addEventListener("submit", function (e) { e.preventDefault(); addRow($("f-add").getAttribute("data-dup") === cleanCall($("a-call").value)); });

  /* ---------- notes and report ---------- */
  $("notes").addEventListener("input", function () { S.notes = $("notes").value; save(); });
  function reportText() {
    var s = S.setup, L = [];
    L.push("Newton Amateur Radio Association weekly net");
    L.push("Date: " + s.date + "    Repeater: " + rptText());
    L.push("Net control: " + ((s.ncs || "").toUpperCase() || "(not entered)") + (s.name ? ", " + s.name : ""));
    if (S.netStart) L.push("Started " + clock(S.netStart) + (S.netEnd ? ", ended " + clock(S.netEnd) : ""));
    L.push("Check-ins: " + S.rows.length);
    L.push("");
    S.rows.forEach(function (r, i) { L.push((i + 1) + ". " + [r.time, r.call, r.name, r.loc, r.type, r.comment].filter(Boolean).join(" | ")); });
    if (S.notes.trim()) { L.push(""); L.push("Notes:"); L.push(S.notes.trim()); }
    return L.join("\n");
  }
  function csvText() {
    function q(v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }
    var out = [["#", "Date", "Time", "Callsign", "Name", "Location", "Type", "Comments"].map(q).join(",")];
    S.rows.forEach(function (r, i) { out.push([i + 1, S.setup.date, r.time, r.call, r.name, r.loc, r.type, r.comment].map(q).join(",")); });
    return out.join("\r\n") + "\r\n";
  }
  function say(t) { $("msg").textContent = t; }
  $("b-report").addEventListener("click", function () { var r = $("report"); r.value = reportText(); r.hidden = false; $("b-copy").disabled = false; say("Report built. Copy it or save the log."); });
  $("b-copy").addEventListener("click", function () {
    var r = $("report"); r.hidden = false; r.value = reportText(); r.select();
    var p; try { p = navigator.clipboard && navigator.clipboard.writeText(r.value); } catch (e) {}
    if (p && p.then) p.then(function () { say("Copied to the clipboard."); }, function () { say("Press Ctrl+C (or Cmd+C) to copy the selected text."); });
    else say("Press Ctrl+C (or Cmd+C) to copy the selected text.");
  });
  $("b-print").addEventListener("click", function () { try { window.print(); } catch (e) {} say("If nothing opened, use your browser's Print command (Ctrl+P)."); });
  var armed = null;
  $("b-new").addEventListener("click", function () {
    var b = $("b-new");
    if (!armed) { armed = setTimeout(function () { armed = null; b.textContent = "Start a new net"; }, 4000); b.textContent = "Click again to clear everything"; return; }
    clearTimeout(armed); armed = null; b.textContent = "Start a new net";
    var keep = S.setup; S = blank(); S.setup.ncs = keep.ncs; S.setup.name = keep.name; 
    $("report").hidden = true; $("b-copy").disabled = true; say("Cleared. Your callsign and name were kept.");
    boot();
  });
  $("b-uncheck").addEventListener("click", function () { S.done = {}; save(); buildScript(); });

  (async function () {
    try { var d = window.claude && claude.use ? await claude.use("downloads") : null; if (!d) return;
      var b = $("b-csv"); b.hidden = false;
      b.addEventListener("click", function () { d.save({ filename: "net-log-" + S.setup.date + ".csv", data: csvText() }).then(function () { say("Saved."); }, function (e) { say(e && e.code === "declined" ? "Save cancelled." : "Could not save. Use Copy report instead."); }); });
    } catch (e) {}
  })();

  /* ---------- email the report (FormSubmit) ---------- */
  var TOK = "w0wml-net-report-to";
  try { $("r-to").value = localStorage.getItem(TOK) || ""; } catch (e) {}
  function smsg(t) { $("send-msg").textContent = t; }
  function sendTick() { $("b-send").classList.toggle("primary", !!S.netEnd); }
  $("b-end").addEventListener("click", function () { sendTick(); smsg("Net ended. Check the address below and press Send report."); });
  setInterval(sendTick, 1000);
  $("b-send").addEventListener("click", function () {
    var to = $("r-to").value.trim(), b = $("b-send");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) { smsg("Enter a valid email address first."); $("r-to").focus(); return; }
    if (!S.rows.length && !S.notes.trim() && !window.__sendEmpty) { smsg("There are no check-ins or notes yet. Press Send report again to send it anyway."); window.__sendEmpty = true; return; }
    window.__sendEmpty = false;
    try { localStorage.setItem(TOK, to); } catch (e) {}
    var s = S.setup;
    b.disabled = true; smsg("Sending\u2026");
    fetch("https://formsubmit.co/ajax/" + encodeURIComponent(to), {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        _subject: "W0WML net report \u2013 " + s.date + " \u2013 " + S.rows.length + " check-in" + (S.rows.length === 1 ? "" : "s"),
        _template: "box", _captcha: "false", _honey: "",
        "Net control": ((s.ncs || "").toUpperCase() + (s.name ? ", " + s.name : "")) || "(not entered)",
        Date: s.date, "Check-ins": String(S.rows.length),
        Report: reportText()
      })
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        var ok = x.ok && String(x.d.success) !== "false";
        if (ok) smsg("Sent to " + to + " at " + clock() + ". If it does not arrive, check the spam folder.");
        else smsg(/activat/i.test(x.d.message || "") ? "First time for this address: FormSubmit just emailed " + to + " a confirmation link. Open it once, then press Send report again." : ("Not sent. " + (x.d.message || "Try again in a minute.")));
      }, function () { smsg("Could not send. Check your connection, or press Copy report and send it by hand."); })
      .then(function () { b.disabled = false; });
  });

  /* ---------- boot ---------- */
  function boot() {
    syncSetup(); $("notes").value = S.notes || ""; buildScript(); renderLog(); tick();
    $("phonetics").textContent = "";
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("").forEach(function (c) { var s = document.createElement("span"); s.textContent = c + " \u2013 " + PH[c]; $("phonetics").appendChild(s); });
  }
  function start(d) {
    S = (d && d.setup && d.rows) ? d : (load() || blank());
    if (!S.setup.date || (!S.rows.length && S.setup.date < chicagoDate())) S.setup.date = chicagoDate();
    boot();
  }
  try { if (window.claude && claude.hot && claude.hot.snapshot) claude.hot.snapshot(function () { return S; }); } catch (e) {}
  if (window.claude && claude.hot && claude.hot.ready) claude.hot.ready(start); else start(null);
})();
