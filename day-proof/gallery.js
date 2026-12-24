/* Gallery motion: 3D tilt, parallax, live tile clock. */
(function () {
  "use strict";
  var tiles = document.querySelectorAll(".g-tile");
  tiles.forEach(function (tile) {
    tile.addEventListener("pointermove", function (e) {
      var r = tile.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      tile.style.transform = "rotateY(" + (x * 10) + "deg) rotateX(" + (-y * 10) + "deg) translateY(-3px)";
    });
    tile.addEventListener("pointerleave", function () { tile.style.transform = ""; });
  });
  // Gentle scroll parallax on tile imagery.
  var imgs = document.querySelectorAll(".g-view img");
  var ticking = false;
  function parallax() {
    imgs.forEach(function (img) {
      var r = img.parentElement.getBoundingClientRect();
      var off = (r.top + r.height / 2 - innerHeight / 2) * -0.04;
      img.style.translate = "0 " + off.toFixed(1) + "px";
    });
    ticking = false;
  }
  addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(parallax); }
  }, { passive: true });
  parallax();
  // Live counting clock in the focus tile.
  var clock = document.getElementById("tileClock");
  if (clock) {
    var left = 25 * 60;
    setInterval(function () {
      left = left > 0 ? left - 1 : 25 * 60;
      var m = String(Math.floor(left / 60)).padStart(2, "0");
      var s = String(left % 60).padStart(2, "0");
      clock.textContent = m + ":" + s;
    }, 1000);
  }
  // Category chips: active state follows tap.
  document.querySelectorAll(".g-chips a").forEach(function (chip) {
    chip.addEventListener("click", function () {
      document.querySelectorAll(".g-chips a").forEach(function (c) { c.classList.remove("on"); });
      chip.classList.add("on");
    });
  });
})();
