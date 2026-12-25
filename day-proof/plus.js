/* DayProof plus 25 Dec: following header behaviour and proof studio tools.
   Pure helpers are exported for Node tests. Browser wiring is guarded. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.DayPlus = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  /* Rescue replan: fit open tasks into the minutes actually left.
     Energy scales block length. Nothing is dropped silently: cut list named. */
  function rescuePlan(tasks, minutesLeft, energy) {
    var left = Math.max(0, Math.round(Number(minutesLeft) || 0));
    var factor = energy === "low" ? 0.7 : energy === "high" ? 1.1 : 0.9;
    var open = (tasks || []).filter(function (t) { return !t.done; })
      .map(function (t) {
        var remaining = Math.max(5, (Number(t.plannedMinutes) || 25) - (Number(t.focusMinutes) || 0));
        return { title: t.title, minutes: Math.max(10, Math.round(remaining * factor / 5) * 5) };
      });
    var keep = [], cut = [], used = 0;
    open.forEach(function (t) {
      var cost = t.minutes + (keep.length ? 5 : 0);
      if (used + cost <= left) { keep.push(t); used += cost; }
      else cut.push(t);
    });
    return { keep: keep, cut: cut, used: used, left: left,
      verdict: !open.length ? "Nothing open. Close the day with evidence and send the receipt."
        : cut.length ? "Keep " + keep.length + ", move " + cut.length + " to tomorrow on purpose."
        : "Everything open still fits. Protect the breaks." };
  }

  /* Evidence grader: same honesty as the receipt score, before you save. */
  function gradeEvidence(text, focusMinutes, plannedMinutes) {
    var ev = String(text || "").trim();
    var score = 0, tips = [];
    if (ev.length >= 12) score += 35; else if (ev.length > 0) { score += 14; tips.push("Add one concrete detail, a page, a score, a name or a number."); }
    else tips.push("Write one honest line about what exists now.");
    if (/https?:\/\//.test(ev)) score += 20;
    else if (/\b(file|commit|page|chapter|score|sent|submitted|link|photo)\b/i.test(ev)) score += 14;
    else tips.push("Name the artefact: link, file, page, chapter or score.");
    if (/\d/.test(ev)) score += 15; else tips.push("Add a number. Numbers are concrete and easy to check.");
    var planned = Math.max(1, Number(plannedMinutes) || 25);
    score += Math.round(clamp((Number(focusMinutes) || 0) / planned, 0, 1) * 30);
    if ((Number(focusMinutes) || 0) < planned * 0.5) tips.push("Bank more focus minutes before calling this proved.");
    score = clamp(score, 0, 100);
    return { score: score, label: score >= 85 ? "Strong proof" : score >= 60 ? "Good proof" : score >= 35 ? "Weak proof" : "Claim only", tips: tips };
  }

  /* Week vault streak: consecutive saved days ending today or yesterday. */
  function streak(days, todayISO) {
    var set = {};
    (days || []).forEach(function (d) { set[d.date] = 1; });
    var cursor = new Date(todayISO + "T12:00:00");
    if (!set[todayISO]) cursor.setDate(cursor.getDate() - 1);
    var count = 0;
    for (var i = 0; i < 366; i++) {
      var key = cursor.toISOString().slice(0, 10);
      if (!set[key]) break;
      count++; cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }

  function reflectionText(win, lesson, tomorrow, dateLabel) {
    return ["DayProof reflection for " + dateLabel,
      "Win: " + (win || "Not written yet."),
      "Lesson: " + (lesson || "Not written yet."),
      "Tomorrow first block: " + (tomorrow || "Not written yet.")].join("\n");
  }

  var api = { rescuePlan: rescuePlan, gradeEvidence: gradeEvidence, streak: streak, reflectionText: reflectionText };
  if (typeof document === "undefined") return api;

  function $(id) { return document.getElementById(id); }
  function tasks() {
    try { return (JSON.parse(localStorage.getItem("dayproof-v1") || "{}").tasks) || []; }
    catch (e) { return []; }
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function todayISO() { return new Date().toISOString().slice(0, 10); }
  function todayLabel() { return new Date().toLocaleDateString(undefined,
    { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }

  /* Following header: shrink, shadow, scroll progress, back to top, spy. */
  function initHeader() {
    var header = document.querySelector("header.top");
    if (!header) return;
    var bar = document.createElement("span");
    bar.className = "scroll-progress"; bar.setAttribute("aria-hidden", "true");
    header.appendChild(bar);
    var top = document.createElement("button");
    top.type = "button"; top.className = "back-top"; top.setAttribute("aria-label", "Back to top");
    top.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
    top.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    document.body.appendChild(top);
    var ticking = false;
    function paint() {
      ticking = false;
      var y = window.scrollY || 0;
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      header.classList.toggle("scrolled", y > 24);
      bar.style.width = clamp(y / max * 100, 0, 100) + "%";
      top.classList.toggle("show", y > 640);
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(paint); }
    }, { passive: true });
    paint();
    /* Close menu on outside tap and Escape, keep aria in sync. */
    var burger = $("burger"), menu = $("menu");
    function closeMenu() {
      if (!menu || !menu.classList.contains("open")) return;
      menu.classList.remove("open");
      if (burger) { burger.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
        burger.setAttribute("aria-label", "Open menu"); }
      menu.setAttribute("aria-hidden", "true");
    }
    document.addEventListener("click", function (e) {
      if (menu && menu.classList.contains("open") && !header.contains(e.target)) closeMenu();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
    /* Scroll spy for desktop links. */
    if ("IntersectionObserver" in window) {
      var links = document.querySelectorAll(".nav-links a");
      var io = new IntersectionObserver(function (rows) {
        rows.forEach(function (r) {
          if (!r.isIntersecting) return;
          links.forEach(function (a) {
            a.classList.toggle("active", a.getAttribute("href") === "#" + r.target.id);
          });
        });
      }, { rootMargin: "-25% 0px -65% 0px" });
      links.forEach(function (a) {
        var el = document.getElementById((a.getAttribute("href") || "").slice(1));
        if (el) io.observe(el);
      });
    }
  }

  function initStudio() {
    var rescueOut = $("rescueOut");
    function paintRescue() {
      if (!rescueOut) return;
      var plan = rescuePlan(tasks(), $("rescueMinutes").value, $("rescueEnergy").value);
      var lines = [plan.verdict, ""];
      plan.keep.forEach(function (t, i) { lines.push((i + 1) + ". " + t.title + " (" + t.minutes + " min)"); });
      if (plan.cut.length) {
        lines.push("", "Move to tomorrow:");
        plan.cut.forEach(function (t) { lines.push("- " + t.title); });
      }
      lines.push("", "Uses " + plan.used + " of " + plan.left + " minutes left, breaks included.");
      rescueOut.textContent = lines.join("\n");
    }
    ["rescueMinutes", "rescueEnergy"].forEach(function (id) {
      if ($(id)) $(id).addEventListener("input", paintRescue);
    });
    if ($("rescueBtn")) $("rescueBtn").addEventListener("click", paintRescue);
    paintRescue(); setInterval(paintRescue, 5000);

    var gradeOut = $("gradeOut"), gradeBar = $("gradeBar");
    function paintGrade() {
      if (!gradeOut) return;
      var g = gradeEvidence($("gradeText").value, $("gradeFocus").value, $("gradePlanned").value);
      if (gradeBar) gradeBar.style.width = g.score + "%";
      gradeOut.textContent = g.label + " " + g.score + "/100" +
        (g.tips.length ? "\n" + g.tips.map(function (t) { return "- " + t; }).join("\n")
                       : "\nReady to save on the timeline.");
    }
    ["gradeText", "gradeFocus", "gradePlanned"].forEach(function (id) {
      if ($(id)) $(id).addEventListener("input", paintGrade);
    });
    paintGrade();

    function vault() {
      try { return JSON.parse(localStorage.getItem("dayproof-vault") || "[]"); }
      catch (e) { return []; }
    }
    function paintVault() {
      var list = $("vaultList"), note = $("vaultNote");
      if (!list) return;
      var days = vault().slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
      list.innerHTML = days.length ? days.slice(0, 7).map(function (d) {
        return '<div class="vault-item"><span>' + esc(d.date) + "<br>" + esc(d.headCode) +
          "</span><b>" + d.proofRate + "% proved<br>" + d.focusMinutes + " focus min</b></div>";
      }).join("") : '<p class="muted">No saved days yet. Save today and the streak starts.</p>';
      if (note) note.textContent = "Streak " + streak(days, todayISO()) +
        " day(s). Saved in this browser, export any time.";
    }
    if ($("vaultSave")) $("vaultSave").addEventListener("click", function () {
      if (!window.DayCore) return;
      var s = window.DayCore.daySummary(tasks());
      var days = vault().filter(function (d) { return d.date !== todayISO(); });
      days.push({ date: todayISO(), proofRate: s.proofRate, focusMinutes: s.focusMinutes,
        done: s.done, tasks: s.tasks, headCode: s.headCode });
      try { localStorage.setItem("dayproof-vault", JSON.stringify(days)); } catch (e) {}
      paintVault();
    });
    if ($("vaultExport")) $("vaultExport").addEventListener("click", function () {
      var blob = new Blob([JSON.stringify(vault(), null, 2)], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "dayproof-week-vault.json"; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 400);
    });
    paintVault();

    if ($("reflectCopy")) $("reflectCopy").addEventListener("click", function () {
      var text = reflectionText($("reflectWin").value.trim(), $("reflectLesson").value.trim(),
        $("reflectTomorrow").value.trim(), todayLabel());
      var out = $("reflectOut"); if (out) out.textContent = text;
      if (navigator.clipboard) navigator.clipboard.writeText(text).catch(function () {});
    });

    if ($("cardBtn")) $("cardBtn").addEventListener("click", function () {
      if (!window.DayCore) return;
      var s = window.DayCore.daySummary(tasks());
      var c = document.createElement("canvas"); c.width = 1080; c.height = 1080;
      var x = c.getContext("2d");
      x.fillStyle = "#ffffff"; x.fillRect(0, 0, 1080, 1080);
      x.fillStyle = "#1d5cff"; x.fillRect(0, 0, 1080, 18);
      x.fillStyle = "#101828"; x.font = "900 84px system-ui, sans-serif";
      x.fillText("DayProof", 80, 170);
      x.font = "600 40px system-ui, sans-serif"; x.fillStyle = "#526071";
      x.fillText(todayLabel(), 80, 240);
      x.fillStyle = "#101828"; x.font = "900 190px system-ui, sans-serif";
      x.fillText(s.proofRate + "%", 80, 480);
      x.font = "700 44px system-ui, sans-serif"; x.fillStyle = "#344054";
      x.fillText(s.done + " of " + s.tasks + " done, " + s.proved + " proved", 80, 580);
      x.fillText(s.focusMinutes + " focus minutes banked", 80, 660);
      x.font = "600 36px ui-monospace, monospace"; x.fillStyle = "#1748c9";
      x.fillText("Head code " + s.headCode, 80, 770);
      x.font = "600 34px system-ui, sans-serif"; x.fillStyle = "#667085";
      x.fillText("Show the day you actually did.", 80, 960);
      var a = document.createElement("a");
      a.href = c.toDataURL("image/png"); a.download = "dayproof-card.png"; a.click();
      var note = $("cardNote");
      if (note) note.textContent = "Share card downloaded. Send it with the receipt text.";
    });
  }

  /* Theme switch before the burger: persisted, aria stays in sync. */
  function initTheme() {
    var btn = $("themeToggle");
    function paint() {
      var dark = document.documentElement.dataset.theme === "dark";
      if (!btn) return;
      btn.setAttribute("aria-pressed", String(dark));
      btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      btn.title = dark ? "Switch to light mode" : "Switch to dark mode";
    }
    paint();
    if (btn) btn.addEventListener("click", function () {
      var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("dayproof-theme", next); } catch (e) {}
      paint();
    });
  }

  function start() { initTheme(); initHeader(); initStudio(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  return api;
});
