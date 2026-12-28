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

/* 첫 화면 — 최신 소식 (게시판 새 글 모음) */
(function () {
  "use strict";
  var U = window.CIUI, S = U.Store;
  var host = document.getElementById("homeNewsList");
  var sec = document.getElementById("homeNews");
  if (!host || !sec) return;

  var SKIP = { family: 1 };   // 회원 전용 게시판은 첫 화면에 노출하지 않음

  /* 2026-12-28: 게시판 글은 로그인 회원만 읽을 수 있어(보안 규칙), 로그인하지 않았으면 최신 소식을 그리지 않습니다. */
  function run() {
    if (!S.isLoggedIn()) { sec.hidden = true; return; }
    S.load({ all: true }).then(function () { draw(); }, function () { sec.hidden = true; });
  }
  S.load({}).then(run, run);

  function draw() {
    var boards = window.CI.boards || {}, out = [];
    Object.keys(boards).forEach(function (k) {
      if (SKIP[k]) return;
      (S.posts(k) || []).forEach(function (p) {
        if (p && p.approved === false) return;
        out.push({
          b: k, menu: boards[k].menu || boards[k].name,
          title: p.title || "", date: p.date || "", no: p.no
        });
      });
    });
    out.sort(function (a, b) {
      var d = String(b.date || "").localeCompare(String(a.date || ""));
      return d !== 0 ? d : (Number(b.no) - Number(a.no));
    });
    out = out.slice(0, 6);
    if (!out.length) { sec.hidden = true; return; }

    host.innerHTML = out.map(function (p) {
      return '<li><a href="item.html?b=' + encodeURIComponent(p.b) + "&no=" + encodeURIComponent(p.no) + '">' +
        '<span class="tag">' + U.esc(p.menu) + '</span>' +
        '<span class="ti">' + U.esc(p.title) + '</span>' +
        '<span class="dt">' + U.esc(p.date) + '</span></a></li>';
    }).join("");
  }
})();
