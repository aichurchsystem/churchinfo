/* 결혼정보 — 회원가입·로그인 한 화면 (탭)
   ▸ 「결혼정보」를 누르면 이 화면이 회원가입 탭부터 열립니다.
   ▸ 위쪽 탭으로 로그인 화면을 바로 열 수 있습니다. (?tab=login)
   ▸ 나머지 메뉴는 로그인 없이 누구나 볼 수 있습니다. */
(function () {
  "use strict";
  var U = window.CIUI, S = U.Store;
  var box = document.getElementById("authBox");
  if (!box) return;

  var TEL = "010-9971-5004";

  function field(id, label, opts) {
    opts = opts || {};
    var req = opts.req ? " <em>*</em>" : "";
    var ctl = opts.textarea
      ? '<textarea id="' + id + '"' + (opts.req ? " required" : "") + "></textarea>"
      : '<input id="' + id + '" type="' + (opts.type || "text") + '"' +
        (opts.placeholder ? ' placeholder="' + U.esc(opts.placeholder) + '"' : "") +
        (opts.autocomplete ? ' autocomplete="' + opts.autocomplete + '"' : "") +
        (opts.req ? " required" : "") + ">";
    return '<div class="frow"><label for="' + id + '">' + label + req + '</label><div class="ctl">' + ctl +
      (opts.hint ? '<span class="hint">' + opts.hint + "</span>" : "") + "</div></div>";
  }

  /* ── 이미 회원으로 로그인한 경우 ── */
  var signed = S.auth();
  if (signed) {
    box.innerHTML =
      '<h1>이미 회원으로 로그인되어 있습니다</h1>' +
      '<p class="lead">' + U.esc(signed.name || signed.id) + '님으로 로그인되어 있습니다.<br>' +
        '결혼정보 게시판으로 바로 이동하실 수 있습니다.</p>' +
      '<a class="btn btn-navy wide" href="family.html">결혼정보 게시판으로</a>' +
      '<button class="btn btn-line wide" type="button" id="authLogout" style="margin-top:8px">로그아웃</button>' +
      '<a class="backlink" href="index.html">처음 화면으로</a>';
    var lo = document.getElementById("authLogout");
    if (lo) lo.addEventListener("click", function () {
      S.logout();
      location.href = "join.html";
    });
    return;
  }

  /* ── 회원가입 + 로그인 탭 ── */
  var joinHtml =
    '<section class="authpane" id="paneJoin" role="tabpanel" aria-labelledby="tabJoin" data-pane="join">' +
      '<p class="lead">결혼정보 게시판은 회원만 이용하실 수 있습니다.<br>' +
        "아래 내용을 적어 신청해 주시면 담당자 확인 후 승인됩니다.</p>" +
      '<form id="joinForm" novalidate>' +
        field("j_name", "성명", { req: 1, autocomplete: "name" }) +
        field("j_church", "교회명", { req: 1 }) +
        field("j_presby", "소속 노회") +
        field("j_tel", "연락처", { req: 1, type: "tel", placeholder: "010-0000-0000" }) +
        field("j_id", "아이디", { req: 1, hint: "영문·숫자 4자 이상" }) +
        field("j_pw", "비밀번호", { req: 1, type: "password", autocomplete: "new-password", hint: "6자 이상" }) +
        field("j_pw2", "비밀번호 확인", { req: 1, type: "password", autocomplete: "new-password" }) +
        '<div class="frow"><label>안내</label><div class="ctl">' +
          '<label class="check"><input type="checkbox" id="j_agree"> 개인정보 수집·이용에 동의합니다. (성명·교회·연락처는 회원 확인 목적으로만 씁니다.)</label>' +
        "</div></div>" +
        '<div class="fsubmit"><a class="btn btn-line" href="index.html">취소</a><span class="sp"></span>' +
          '<button class="btn btn-navy" type="submit">가입 신청</button></div>' +
      "</form>" +
      '<div id="joinDone" hidden>' +
        '<div class="donebox">' +
          '<span class="ic">✓</span>' +
          "<h2>가입 신청이 접수되었습니다</h2>" +
          "<p><b data-name></b>님, 신청해 주셔서 감사합니다.<br>" +
            '아이디 <b data-id></b> · 담당자가 확인한 뒤 승인됩니다.<br>' +
            "승인 전에는 로그인하실 수 없으며, 궁금하신 점은 교회정보팀(" + TEL + ")으로 연락해 주세요.</p>" +
          '<button class="btn btn-navy" type="button" data-tab-go="login">로그인 화면으로</button>' +
          '<a class="btn btn-line" href="index.html">처음 화면으로</a>' +
        "</div>" +
      "</div>" +
    "</section>";

  var loginHtml =
    '<section class="authpane" id="paneLogin" role="tabpanel" aria-labelledby="tabLogin" data-pane="login" hidden>' +
      '<p class="lead">회원가입 후 담당자 승인을 받으신 아이디로 로그인해 주세요.</p>' +
      '<form id="loginForm" novalidate>' +
        '<div class="lrow"><label for="loginId">아이디</label>' +
          '<input id="loginId" type="text" placeholder="아이디를 입력하세요" autocomplete="username"></div>' +
        '<div class="lrow"><label for="loginPw">비밀번호</label>' +
          '<input id="loginPw" type="password" placeholder="비밀번호를 입력하세요" autocomplete="current-password"></div>' +
        '<p class="err" id="loginErr"></p>' +
        '<button class="btn btn-navy" type="submit">로그인</button>' +
      "</form>" +
      '<div class="login-link"><a href="find.html">아이디 찾기</a><span class="sp"></span><a href="find.html">비밀번호 찾기</a></div>' +
    "</section>";

  box.innerHTML =
    '<div class="authtabs" role="tablist" aria-label="회원가입과 로그인">' +
      '<button type="button" role="tab" id="tabJoin" data-tab="join" aria-controls="paneJoin" aria-selected="true">회원가입</button>' +
      '<button type="button" role="tab" id="tabLogin" data-tab="login" aria-controls="paneLogin" aria-selected="false" tabindex="-1">로그인</button>' +
    "</div>" +
    joinHtml + loginHtml +
    '<a class="backlink" href="index.html">처음 화면으로</a>';

  var tabs = [].slice.call(box.querySelectorAll("[role=tab]"));
  var panes = [].slice.call(box.querySelectorAll("[role=tabpanel]"));

  function select(name, focus) {
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-tab") === name;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.setAttribute("tabindex", on ? "0" : "-1");
      if (on && focus) t.focus();
    });
    panes.forEach(function (p) { p.hidden = p.getAttribute("data-pane") !== name; });
    var err = document.getElementById("loginErr");
    if (err && name === "join") { err.textContent = ""; err.classList.remove("on"); }
  }

  tabs.forEach(function (t) {
    t.addEventListener("click", function () { select(t.getAttribute("data-tab")); });
    t.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      var i = tabs.indexOf(t);
      var n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      select(n.getAttribute("data-tab"), true);
    });
  });

  box.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-tab-go]") : null;
    if (!b) return;
    select(b.getAttribute("data-tab-go"), true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* 들어온 주소(?tab=login)에 따라 첫 탭을 정합니다. 기본은 회원가입. */
  select(U.qs("tab").toLowerCase() === "login" ? "login" : "join");
})();
