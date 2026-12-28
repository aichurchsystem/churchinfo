/* 회원가입·로그인 한 화면 (탭)
   ▸ 2026-12-28: 로그인해야 게시판이 열립니다. 가입하면 자동으로 2등급 회원이 됩니다.
     결혼정보 게시판은 관리자가 1등급을 부여한 회원만 보실 수 있습니다.
   ▸ 위쪽 탭으로 로그인 화면을 바로 열 수 있습니다. (?tab=login)
   ▸ 홈·정책 화면은 로그인 없이 볼 수 있습니다. */
(function () {
  "use strict";
  var U = window.CIUI, S = U.Store;
  var box = document.getElementById("authBox");
  if (!box) return;

  var TEL = "010-9971-5004";

  function nextUrl() {
    return U.safeNext(U.qs("next"), "market.html");
  }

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

  /* ── 전체 관리자로 로그인한 상태 — 회원가입·승인 안내 없이 바로 ── */
  function showAdminSigned() {
    box.innerHTML =
      '<h1>관리자로 로그인되어 있습니다</h1>' +
      '<p class="lead">회원가입·승인 절차 없이 모든 게시판과 관리자 화면을 바로 이용하실 수 있습니다.</p>' +
      '<a class="btn btn-navy wide" href="admin.html">관리자 화면으로</a>' +
      '<a class="btn btn-line wide" href="' + U.esc(nextUrl()) + '" style="margin-top:8px">결혼정보 게시판으로</a>' +
      '<button class="btn btn-line wide" type="button" data-admin-logout="1" style="margin-top:8px">로그아웃</button>' +
      '<a class="backlink" href="index.html">처음 화면으로</a>';
  }

  /* ── 이미 회원으로 로그인한 경우 (승인 전에는 ‘관리자 승인 대기 중’) ── */
  var signed = S.auth();
  if (signed && (signed.admin || S.isAdmin())) { showAdminSigned(); return; }
  if (!signed) {
    /* 관리자 화면에서 로그인해 둔 관리자 세션도 바로 안내합니다. */
    S.load({}).then(function () { if (S.isAdmin()) showAdminSigned(); });
  }
  if (signed) {
    var shown = "";
    var drawSigned = function () {
      var a = S.auth() || {};
      var st = S.memberStatus();
      shown = st;
      var who = U.esc(a.name || a.id || "");
      var gr = S.memberGrade();
      var fam = S.isFamilyAllowed();
      shown = st + "|" + gr;
      var logoutBtn = '<button class="btn btn-line wide" type="button" id="authLogout" style="margin-top:8px">로그아웃</button>';
      if (st === "반려") {
        box.innerHTML =
          '<div class="apprbar no"><b>가입 신청이 반려되었습니다.</b> 교회정보팀(' + TEL + ')으로 문의해 주세요.</div>' +
          '<h1>가입 신청이 반려되었습니다</h1>' +
          '<p class="lead">' + who + '님의 가입 신청이 반려되었습니다.<br>궁금하신 점은 교회정보팀(' + TEL + ')으로 연락해 주세요.</p>' +
          logoutBtn + '<a class="backlink" href="index.html">처음 화면으로</a>';
      } else if (fam) {
        /* 관리자 또는 1등급 회원 — 결혼정보 게시판까지 열립니다. */
        box.innerHTML =
          '<h1>이미 회원으로 로그인되어 있습니다</h1>' +
          '<p class="lead">' + who + '님(' + U.esc(gr) + ')으로 로그인되어 있습니다.<br>' +
            '결혼정보 게시판을 보시고 글을 등록하실 수 있습니다.</p>' +
          '<a class="btn btn-navy wide" href="' + U.esc(nextUrl()) + '">결혼정보 게시판으로</a>' + logoutBtn +
          '<a class="backlink" href="index.html">처음 화면으로</a>';
      } else {
        /* 2등급 회원 — 일반 게시판 6곳만. 결혼정보는 관리자가 1등급을 부여하면 열립니다. */
        box.innerHTML =
          '<div class="apprbar"><b>' + U.esc(gr) + ' 회원입니다</b> 결혼정보 게시판은 관리자가 1등급을 부여한 회원만 보실 수 있습니다. 등급 부여는 교회정보팀(' + TEL + ')으로 문의해 주세요.</div>' +
          '<h1>' + who + '님, 로그인되어 있습니다</h1>' +
          '<p class="lead">지금은 ' + U.esc(gr) + ' 회원으로 일반 게시판 6곳을 보시고 글을 쓰실 수 있습니다.<br>' +
            '결혼정보 게시판은 관리자가 1등급을 부여하면 다시 로그인하지 않으셔도 바로 열립니다.</p>' +
          '<a class="btn btn-navy wide" href="market.html">교회정보 게시판으로</a>' + logoutBtn +
          '<a class="backlink" href="index.html">처음 화면으로</a>';
      }
      var lo = document.getElementById("authLogout");
      if (lo) lo.addEventListener("click", function () {
        S.logout();
        location.href = "join.html";
      });
    };
    drawSigned();
    /* 관리자가 승인하면 다시 로그인하지 않아도 화면이 바뀌도록 회원 문서를 지켜봅니다. */
    var onChange = function () { if (S.memberStatus() + "|" + S.memberGrade() !== shown) drawSigned(); };
    S.load({}).then(function () { return S.refreshMember(); }).then(function () {
      onChange();
      S.watchMember(onChange);
    }, function () { S.watchMember(onChange); });
    return;
  }

  /* ── 회원가입 + 로그인 탭 ── */
  /* 2026-12-26 목사님 지시: 회원가입 창을 모든 화면 위쪽 ‘회원가입’으로 열 수 있게 하고,
     「이용약관」과 「개인정보 수집·이용 및 보관 동의」에 체크해야만 가입되게 합니다. */
  var roleOpts = ["", "담임목사", "목사", "강도사·전도사", "장로", "집사·성도", "기타"];
  var roleHtml = '<div class="frow"><label for="j_role">직분</label><div class="ctl"><select id="j_role" name="role">';
  roleOpts.forEach(function (o) {
    roleHtml += '<option value="' + U.esc(o) + '">' + (o ? U.esc(o) : "선택해 주세요") + "</option>";
  });
  roleHtml += "</select></div></div>";

  var joinHtml =
    '<section class="authpane" id="paneJoin" role="tabpanel" aria-labelledby="tabJoin" data-pane="join">' +
      '<p class="lead">가입하시면 바로 <b>2등급</b> 회원이 되어 로그인되고, 일반 게시판 6곳을 보시고 글을 쓰실 수 있습니다.<br>' +
        "결혼정보 게시판은 관리자가 1등급을 부여한 회원만 이용하실 수 있습니다.</p>" +
      '<form id="joinForm" novalidate>' +
        field("j_name", "성명", { req: 1, autocomplete: "name" }) +
        field("j_church", "교회·단체명", { req: 1, placeholder: "예) ○○교회" }) +
        field("j_presby", "소속 노회", { placeholder: "예) ○○노회", hint: "목록에 없는 노회도 직접 입력해 주세요." }) +
        roleHtml +
        field("j_email", "이메일", { type: "email", autocomplete: "email", placeholder: "name@church.kr", hint: "연락용(선택) · 로그인 아이디는 아래 ‘아이디’입니다." }) +
        field("j_tel", "휴대전화", { req: 1, type: "tel", placeholder: "010-0000-0000", hint: "관리자만 확인하며 공개되지 않습니다." }) +
        field("j_id", "아이디", { req: 1, hint: "영문·숫자 4자 이상 · 로그인에 씁니다." }) +
        field("j_pw", "비밀번호", { req: 1, type: "password", autocomplete: "new-password", hint: "6자 이상" }) +
        field("j_pw2", "비밀번호 확인", { req: 1, type: "password", autocomplete: "new-password" }) +
        '<div class="frow"><label>약관 동의 <em>*</em></label><div class="ctl">' +
          '<label class="check"><input type="checkbox" id="j_terms" name="terms" required> ' +
            '<span><a href="policy.html#terms" target="_blank" rel="noopener">이용약관</a>에 동의합니다. <em class="req-mark">(필수)</em></span></label>' +
          '<label class="check"><input type="checkbox" id="j_agree" name="privacy" required> ' +
            '<span><a href="policy.html#privacy" target="_blank" rel="noopener">개인정보 수집·이용 및 보관</a>에 동의합니다. <em class="req-mark">(필수)</em></span></label>' +
          '<div class="agreebox">' +
            '<b>개인정보 수집·이용 및 보관 안내</b>' +
            '<ul>' +
              '<li><span>수집 항목</span> 성명, 교회·단체명, 소속 노회, 직분, 이메일, 휴대전화, 아이디, 비밀번호(변환값만 저장)</li>' +
              '<li><span>이용 목적</span> 회원 확인, 결혼정보 게시판 승인 회원 관리, 문의 응대</li>' +
              '<li><span>보관 기간</span> 회원 탈퇴(삭제) 시까지 · 가입 반려 또는 회원 삭제 시 즉시 파기</li>' +
              '<li><span>열람 범위</span> 교회·연락처는 관리자만 확인하며, 목록·외부에 공개하지 않습니다.</li>' +
            '</ul>' +
            '<a href="policy.html#privacy" target="_blank" rel="noopener">개인정보처리방침 전문 보기</a>' +
          '</div>' +
          '<p class="agree-err" id="agreeErr" role="alert"><b>약관 동의가 필요합니다.</b> ‘이용약관’과 ‘개인정보 수집·이용 및 보관’ 두 항목을 모두 체크하셔야 가입하실 수 있습니다.</p>' +
        "</div></div>" +
        '<div class="fsubmit"><a class="btn btn-line" href="index.html">취소</a><span class="sp"></span>' +
          '<span class="hint" id="agreeHint">약관 동의에 체크하시면 가입 신청 버튼이 활성화됩니다.</span>' +
          '<button class="btn btn-navy" type="submit" id="joinSubmit" disabled>가입 신청</button></div>' +
      "</form>" +
      '<div id="joinDone" hidden>' +
        '<div class="donebox">' +
          '<span class="ic">✓</span>' +
          '<span class="bdg navy" data-status-badge>2등급 회원</span>' +
          "<h2 data-done-title>가입이 접수되었습니다</h2>" +
          "<p><b data-name></b>님, 가입과 동시에 로그인되었습니다. 회원 등급은 <b>2등급</b>입니다.<br>" +
            '아이디 <b data-id></b><br>' +
            '<span data-done-msg>일반 게시판 6곳은 지금 바로 보시고 글을 쓰실 수 있습니다. 결혼정보 게시판은 관리자가 1등급을 부여하면 열립니다.</span></p>' +
          '<a class="btn btn-navy" href="market.html" data-next-link>교회정보 게시판으로</a>' +
          '<a class="btn btn-line" href="index.html">처음 화면으로</a>' +
        "</div>" +
      "</div>" +
    "</section>";

  var loginHtml =
    '<section class="authpane" id="paneLogin" role="tabpanel" aria-labelledby="tabLogin" data-pane="login" hidden>' +
      '<p class="lead">가입하신 아이디와 비밀번호로 로그인해 주세요. 회원가입 시 자동으로 2등급이 됩니다.</p>' +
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
