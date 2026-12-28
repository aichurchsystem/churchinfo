/* 배너·메뉴·로그인 표시 동기화 */
(function () {
  "use strict";
  var U = window.CIUI;
  var body = document.body;
  var menu = body.getAttribute("data-menu");
  var b = U.qs("b");
  var B = b && window.CI ? window.CI.boards[b] : null;
  if (!menu && B) menu = B.group;

  if (menu) {
    document.querySelectorAll(".gnb li").forEach(function (li) {
      li.classList.toggle("on", li.getAttribute("data-menu") === menu);
    });
  }
  var t = document.getElementById("bnTitle");
  if (t && B) t.textContent = B.locked ? "결혼정보" : B.menu;

  /* 푸터 — 총회 주소·대표전화 (data.js config 한 곳에서 고칩니다) */
  var cfg = window.CI && window.CI.config;
  if (cfg) {
    document.querySelectorAll("[data-org-addr]").forEach(function (el) { el.textContent = cfg.orgAddr || ""; });
    document.querySelectorAll("[data-org-tel]").forEach(function (el) {
      el.textContent = "대표전화 " + (cfg.orgTel || "") + " · 팩스 " + (cfg.orgFax || "") + " · 시스템 관리자 박재용 목사 010-5328-3683";
    });
  }

  /* 오른쪽 위 로그인 표시
     ▸ 일반인은 로그인 없이 모든 메뉴를 보므로, 로그인하지 않은 상태에는 ‘로그인 | 회원가입’만 둡니다(2026-12-26).
     ▸ 관리자·결혼정보 회원이 로그인한 경우에는 이름과 로그아웃을 보여 줍니다. */
  var util = document.querySelector(".bn-util");
  function drawUtil() {
    if (!util) return;
    if (window.CIUI.Store.isAdmin()) {
      util.innerHTML = '<a href="admin.html"><b>관리자</b></a><span class="sp">|</span><a href="admin.html" data-admin-logout="1">로그아웃</a>';
      return;
    }
    var auth = window.CIUI.Store.auth();
    if (auth) {
      var g = window.CIUI.Store.memberGrade();
      util.innerHTML = '<span class="who"><b>' + U.esc(auth.name) + "</b>님" +
        (g && g !== "관리자" ? ' <em class="grd">' + U.esc(g) + "</em>" : "") + "</span>" +
        '<span class="sp">|</span><a href="family-login.html" data-logout="1" data-logout-to="index.html">로그아웃</a>';
    } else {
      util.innerHTML = '<a href="join.html?tab=login" data-util="login">로그인</a><span class="sp">|</span>' +
        '<a class="join" href="join.html" data-util="join">회원가입</a>';
    }
  }
  drawUtil();
  window.CIUI.Store.on(drawUtil);
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("[data-logout]") : null;
    if (!a) return;
    e.preventDefault();
    window.CIUI.Store.logout();
    location.href = a.getAttribute("data-logout-to") || "family-login.html";
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("[data-admin-logout]") : null;
    if (!a) return;
    e.preventDefault();
    window.CIUI.Store.adminLogout().then(function () { location.href = "index.html"; });
  });
})();
