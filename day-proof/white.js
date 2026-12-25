/* DayProof white layer: first screen mini planner and timeline sync,
   plus a subtle receipt tilt. Runs locally on the saved tasks. */
(function () {
  "use strict";
  function tasks() {
    try { var p = JSON.parse(localStorage.getItem("dayproof-v1") || "{}"); return p.tasks || []; }
    catch (e) { return []; }
  }
  function syncMini() {
    var t = tasks();
    var planner = document.getElementById("miniPlanner");
    var timeline = document.getElementById("miniTimeline");
    if (planner) {
      var open = t.filter(function (x) { return !x.done; })[0];
      planner.textContent = open
        ? "Next: " + open.title.slice(0, 42) + (open.title.length > 42 ? "..." : "")
        : "Timed blocks with breaks";
    }
    if (timeline) {
      var proved = t.filter(function (x) { return x.done && x.evidence; }).length;
      timeline.textContent = t.length
        ? proved + " of " + t.length + " entries proved, chained"
        : "Evidence, hash chained";
    }
  }

  function initTilt() {
    var card = document.getElementById("receiptCard");
    if (!card) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    var raf = null;
    function apply(rx, ry) {
      card.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
    }
    card.addEventListener("pointermove", function (ev) {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        var r = card.getBoundingClientRect();
        var px = (ev.clientX - r.left) / r.width - 0.5;
        var py = (ev.clientY - r.top) / r.height - 0.5;
        apply(-py * 5, px * 7);
      });
    });
    card.addEventListener("pointerleave", function () { apply(0, 0); });
    /* Gentle idle tilt so the 3D reads on touch screens too. */
    var t0 = Date.now();
    (function idle() {
      if (!document.hidden && card.getBoundingClientRect().bottom > 0 && !card.matches(":hover")) {
        var s = (Date.now() - t0) / 1000;
        apply(Math.sin(s * 0.7) * 1.4, Math.cos(s * 0.55) * 2.2);
      }
      requestAnimationFrame(idle);
    })();
  }

  function start() { syncMini(); initTilt(); setInterval(syncMini, 3000); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
