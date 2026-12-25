(function () {
  "use strict";
  var C = window.DayCore;
  var state = load();
  var timer = { totalSec: 25 * 60, leftSec: 25 * 60, running: false, startedAt: null, bankedSec: 0, tick: null };

  function sampleTasks() {
    var base = new Date(); base.setHours(8, 0, 0, 0);
    function at(h, m) { var d = new Date(base); d.setHours(h, m, 0, 0); return d.toISOString(); }
    return [
      { id: "t1", title: "Revise chapter 4 and answer past questions", category: "Study", plannedMinutes: 50, focusMinutes: 48, done: true, evidence: "Chapter 4 notes done, past questions scored 17 of 20", at: at(8, 5) },
      { id: "t2", title: "Build the build landing page", category: "Build", plannedMinutes: 60, focusMinutes: 60, done: true, evidence: "Landing page shipped, commit a1b2c3, link shared with the team https://example.com/dayproof", at: at(10, 0) },
      { id: "t3", title: "Write and edit the project update post", category: "Create", plannedMinutes: 25, focusMinutes: 20, done: false, evidence: "", at: at(12, 30) },
      { id: "t4", title: "Email the mentor the weekly summary", category: "Admin", plannedMinutes: 15, focusMinutes: 0, done: false, evidence: "", at: at(14, 0) },
      { id: "t5", title: "Evening run and stretch", category: "Health", plannedMinutes: 30, focusMinutes: 0, done: false, evidence: "", at: at(17, 30) }
    ];
  }
  function load() {
    try {
      var raw = localStorage.getItem("dayproof-v1");
      if (raw) { var p = JSON.parse(raw); if (p.tasks) return p; }
    } catch (e) { /* sample below */ }
    return { tasks: sampleTasks() };
  }
  function save() { try { localStorage.setItem("dayproof-v1", JSON.stringify(state)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function todayLabel() { return new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }

  function renderStats() {
    var s = C.daySummary(state.tasks);
    document.getElementById("stats").innerHTML =
      "<div><dt>Done</dt><dd>" + s.done + "/" + s.tasks + "</dd></div>" +
      "<div><dt>Proved</dt><dd>" + s.proved + "</dd></div>" +
      "<div><dt>Focus min</dt><dd>" + s.focusMinutes + "</dd></div>" +
      "<div><dt>Proof rate</dt><dd>" + s.proofRate + "%</dd></div>";
    document.getElementById("paperDate").textContent = todayLabel();
    document.getElementById("paperBody").textContent = C.receiptText(state.tasks, todayLabel());
    var open = state.tasks.find(function (t) { return !t.done; }) || state.tasks[0];
    document.getElementById("nextStep").textContent = open ? (open.title + ". " + C.nextStep(open)) : "Add a task to get a next step.";
  }

  function renderTimeline() {
    var entries = C.chainEntries(state.tasks);
    document.getElementById("timelineList").innerHTML = entries.length ? entries.map(function (t) {
      var pill = t.score >= 85 ? "pill strong" : t.score >= 60 ? "pill" : "pill weak";
      var time = new Date(t.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
      return '<li class="entry' + (t.done ? " done" : "") + '"><div class="entry-head"><h3>' + esc(t.title) + '</h3><span class="' + pill + '">' + t.label + " " + t.score + '</span></div>' +
        '<p class="entry-meta">' + time + " | " + esc(t.category) + " | focus " + (t.focusMinutes || 0) + " of " + t.plannedMinutes + ' planned minutes<br>Code <code>' + t.code + '</code> after <code>' + t.prev + "</code></p>" +
        '<div class="score-bar"><i style="width:' + t.score + '%"></i></div>' +
        (t.evidence ? '<p class="entry-meta">Evidence: ' + esc(t.evidence) + "</p>" : '<p class="entry-meta">No evidence yet. ' + esc(C.nextStep(t)) + "</p>") +
        '<div class="entry-actions"><input data-evidence="' + t.id + '" placeholder="Evidence line, for example: sent, page 42, score 17 of 20, or a link" value="' + esc(t.evidence || "") + '">' +
        '<button type="button" data-save="' + t.id + '">Save evidence</button>' +
        '<button type="button" data-toggle="' + t.id + '">' + (t.done ? "Reopen" : "Mark done") + "</button></div></li>";
    }).join("") : '<li class="entry"><h3>No tasks yet</h3><p class="entry-meta">Add one above, or load the sample day.</p></li>';

    document.querySelectorAll("[data-save]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-save");
        var input = document.querySelector('[data-evidence="' + id + '"]');
        var task = state.tasks.find(function (t) { return t.id === id; });
        if (task && input) { task.evidence = input.value.trim(); if (task.evidence) task.done = true; renderAll(); }
      });
    });
    document.querySelectorAll("[data-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var task = state.tasks.find(function (t) { return t.id === btn.getAttribute("data-toggle"); });
        if (task) { task.done = !task.done; renderAll(); }
      });
    });

    var sel = document.getElementById("focusTask");
    var current = sel.value;
    sel.innerHTML = state.tasks.filter(function (t) { return !t.done; }).map(function (t) {
      return '<option value="' + t.id + '">' + esc(t.title) + "</option>";
    }).join("") || '<option value="">All tasks done</option>';
    if (current) sel.value = current;
  }

  function renderAll() { renderStats(); renderTimeline(); save(); }

  document.getElementById("tTitle").addEventListener("input", function (e) {
    var guess = C.categorise(e.target.value);
    document.getElementById("tCategory").value = guess.category;
    document.getElementById("categoryHint").textContent = guess.hits.length
      ? "Suggested " + guess.category + " because your words matched: " + guess.hits.join(", ") + ". Matched words shown, tasks stay in this browser."
      : "No rule matched yet, so this stays as Focus. Keep typing and the matched words will show here.";
  });

  document.getElementById("taskForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var title = document.getElementById("tTitle").value.trim();
    if (!title) return;
    state.tasks.push({
      id: "t" + Date.now().toString(36), title: title,
      category: C.categorise(title).category,
      plannedMinutes: Number(document.getElementById("tPlanned").value) || 25,
      focusMinutes: 0, done: false, evidence: "", at: new Date().toISOString()
    });
    e.target.reset(); document.getElementById("tPlanned").value = 25; document.getElementById("tCategory").value = "Focus";
    renderAll();
  });

  document.getElementById("sampleBtn").addEventListener("click", function () { state.tasks = sampleTasks(); renderAll(); });

  document.getElementById("copyBtn").addEventListener("click", function () {
    var text = C.receiptText(state.tasks, todayLabel());
    var note = document.getElementById("verifyNote");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { note.textContent = "Receipt copied. Paste it anywhere."; },
        function () { note.textContent = "Copy was blocked by the browser. Select the receipt text manually."; });
    } else note.textContent = "Copy is not available here. Select the receipt text manually.";
  });

  document.getElementById("verifyBtn").addEventListener("click", function () {
    var res = C.verifyChain(C.chainEntries(state.tasks));
    document.getElementById("verifyNote").textContent = (res.ok ? "Chain verified. " : "Chain broken. ") + res.reason;
  });

  function fmt(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function paintTimer() {
    document.getElementById("timer").textContent = fmt(Math.max(0, timer.leftSec));
    document.getElementById("timerBar").style.width = Math.round((1 - timer.leftSec / timer.totalSec) * 100) + "%";
  }
  function elapsedSec() { return timer.bankedSec + (timer.running && timer.startedAt ? Math.floor((Date.now() - timer.startedAt) / 1000) : 0); }
  function bank() {
    var minutes = Math.floor(elapsedSec() / 60);
    var id = document.getElementById("focusTask").value;
    var task = state.tasks.find(function (t) { return t.id === id; });
    if (task && minutes > 0) task.focusMinutes = (task.focusMinutes || 0) + minutes;
    timer.running = false; timer.startedAt = null; timer.bankedSec = 0;
    timer.leftSec = timer.totalSec;
    if (timer.tick) clearInterval(timer.tick);
    paintTimer(); renderAll();
    return minutes;
  }
  document.getElementById("startBtn").addEventListener("click", function () {
    if (timer.running) return;
    var task = state.tasks.find(function (t) { return t.id === document.getElementById("focusTask").value; });
    if (task && timer.bankedSec === 0) { timer.totalSec = Math.max(60, (task.plannedMinutes || 25) * 60); timer.leftSec = timer.totalSec; }
    timer.running = true; timer.startedAt = Date.now();
    timer.tick = setInterval(function () {
      timer.leftSec = timer.totalSec - elapsedSec();
      if (timer.leftSec <= 0) { timer.leftSec = 0; paintTimer(); bank(); }
      else paintTimer();
    }, 500);
    paintTimer();
  });
  document.getElementById("pauseBtn").addEventListener("click", function () {
    if (!timer.running) return;
    timer.bankedSec = elapsedSec(); timer.running = false; timer.startedAt = null;
    if (timer.tick) clearInterval(timer.tick);
    timer.leftSec = timer.totalSec - timer.bankedSec; paintTimer();
  });
  document.getElementById("finishBtn").addEventListener("click", function () {
    var minutes = bank();
    document.getElementById("verifyNote").textContent = minutes > 0
      ? "Banked " + minutes + " focus minutes onto the task."
      : "Under one minute elapsed, so nothing was banked. Start the timer and let it run.";
  });

  var burger = document.getElementById("burger"), menu = document.getElementById("menu");
  function setMenu(open) {
    menu.classList.toggle("open", open);
    burger.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.setAttribute("aria-hidden", String(!open));
  }
  burger.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
  menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });

  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (rows) {
    rows.forEach(function (r) { if (r.isIntersecting) r.target.classList.add("in"); });
  }, { threshold: 0.12 }) : null;
  document.querySelectorAll(".reveal").forEach(function (el) { if (io) io.observe(el); else el.classList.add("in"); });

  renderAll(); paintTimer();
})();
