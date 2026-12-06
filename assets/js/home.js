/* 첫 화면 — 공지사항 */
(function () {
  "use strict";
  var U = window.CIUI, S = U.Store;
  var host = document.getElementById("homeNotice");
  if (!host) return;

  S.load({ notices: true }).then(function () { draw(); });

  function draw() {
  var list = S.notices().filter(function (n) { return n.on && n.target === "all"; }).slice(0, 3);
  if (!list.length) { host.hidden = true; return; }

  var h = '<div class="hn-head"><span class="en">NOTICE</span><h2>공지사항</h2></div><ul class="hn-list">';
  list.forEach(function (n, i) {
    h += '<li' + (i === 0 ? ' class="on"' : "") + '><button type="button" class="hn-t" aria-expanded="false">' +
      '<span class="pin">공지</span><b>' + U.esc(n.title) + '</b><span class="dt">' + U.esc(n.date) + '</span><i class="ar">+</i></button>' +
      '<div class="hn-b" hidden>' + U.nl2br(n.body) + "</div></li>";
  });
  h += "</ul>";
  host.innerHTML = h;

  host.querySelectorAll(".hn-t").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var li = btn.parentNode, b = li.querySelector(".hn-b");
      var open = !b.hidden;
      host.querySelectorAll(".hn-b").forEach(function (x) { x.hidden = true; });
      host.querySelectorAll(".hn-t").forEach(function (x) { x.setAttribute("aria-expanded", "false"); x.parentNode.classList.remove("on"); });
      if (!open) {
        b.hidden = false;
        btn.setAttribute("aria-expanded", "true");
        li.classList.add("on");
      }
    });
  });
  }
})();
