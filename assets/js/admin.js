/* 관리자 화면 — 로그인, 게시글 승인·관리, 회원 승인, 공지, MOU 주소, 운영 설정, 백업·복구 */
(function () {
  "use strict";
  var U = window.CIUI, S = U.Store;
  var host = document.getElementById("admin");
  if (!host) return;
  var BOARDS = ["recruit", "support", "building", "market", "mou", "local", "family"];
  var state = { tab: "pending", board: "recruit", defaultPw: false, rendered: false };

  var hash = (location.hash || "").replace("#", "");
  if (["posts", "pending", "cats", "mou", "members", "notices", "data", "backup"].indexOf(hash) >= 0) state.tab = hash;

  function boardName(k) { return window.CI.boards[k].name; }

  /* ── 로그인 화면 ───────────────────────── */
  function loginBox(errMsg) {
    state.rendered = false;
    host.innerHTML =
      '<div class="loginbox" style="margin:24px auto">' +
      '<h1>관리자 로그인</h1>' +
      '<p class="lead">교회정보팀 관리자만 들어올 수 있습니다.</p>' +
      '<form id="alogin" novalidate>' +
      '<div class="lrow"><label for="al_id">아이디</label><input id="al_id" type="text" autocomplete="username" placeholder="관리자 아이디"></div>' +
      '<div class="lrow"><label for="al_pw">비밀번호</label><input id="al_pw" type="password" autocomplete="current-password" placeholder="비밀번호"></div>' +
      '<p class="err' + (errMsg ? " on" : "") + '" id="al_err">' + U.esc(errMsg || "") + '</p>' +
      '<button class="btn btn-navy" type="submit" id="al_btn">로그인</button>' +
      '</form>' +
      '<a class="backlink" href="index.html">처음 화면으로</a>' +
      '</div>';

    var form = document.getElementById("alogin");
    var err = document.getElementById("al_err");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var id = document.getElementById("al_id").value.trim();
      var pw = document.getElementById("al_pw").value;
      var btn = document.getElementById("al_btn");
      // 마스터 열쇠는 아이디를 비우고 비밀번호만 넣어도 된다(2026-12-22).
      if (!pw) { err.textContent = "비밀번호를 입력해 주세요."; err.classList.add("on"); return; }
      if (S.mode() !== "server") {
        err.textContent = "서버에 연결하지 못해 지금은 로그인할 수 없습니다. 잠시 뒤 새로고침해 주세요.";
        err.classList.add("on");
        return;
      }
      btn.disabled = true; btn.textContent = "확인 중…";
      S.adminLogin(id, pw).then(function (r) {
        state.defaultPw = !!r.defaultPw;
        render();
      }, function (e2) {
        btn.disabled = false; btn.textContent = "로그인";
        var code = (e2 && e2.code) || "";
        var msg = code === "auth/wrong-password" || code === "auth/invalid-credential" ? "아이디 또는 비밀번호가 맞지 않습니다."
          : code === "auth/admin-link" ? "관리자 권한을 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요."
          : code === "auth/too-many-requests" ? "시도가 너무 많습니다. 잠시 뒤 다시 시도해 주세요."
            : code === "auth/network-request-failed" ? "인터넷 연결을 확인해 주세요."
              : (e2 && e2.message === "id") ? "관리자 아이디가 아닙니다."
                : "로그인하지 못했습니다. " + (code || "");
        err.textContent = msg;
        err.classList.add("on");
      });
    });
  }

  /* ── 기본 비밀번호를 쓰고 있을 때 바꾸기 ── */
  function pwChangePanel() {
    var h = '<div class="apanel" style="border-color:#E7B4AA;background:#FFF8F6;margin:12px 18px 0">';
    h += '<h4 style="color:#A33A2A">관리자 비밀번호를 바꿔 주세요</h4>';
    h += '<p>지금은 처음 정해 둔 기본 비밀번호로 들어와 있습니다. 이 비밀번호는 공개된 값이라 누구나 시도할 수 있으니, 아래에서 새 비밀번호로 바꿔 주세요. 바꾼 비밀번호는 담당자만 알고 있어야 합니다.</p>';
    h += '<div class="frow"><label for="pw_new">새 비밀번호</label><div class="ctl"><input type="password" id="pw_new" autocomplete="new-password" placeholder="영문·숫자 섞어 8자 이상"><span class="hint">8자 이상, 영문과 숫자를 함께 넣어 주세요.</span></div></div>';
    h += '<div class="frow"><label for="pw_new2">한 번 더</label><div class="ctl"><input type="password" id="pw_new2" autocomplete="new-password"></div></div>';
    h += '<div class="arow"><span class="anote" id="pw_note">바꾸지 않고 그대로 두면 다음에 들어올 때마다 이 안내가 다시 나옵니다.</span>' +
      '<button class="btn btn-navy save" data-act="changepw">비밀번호 바꾸기</button></div>';
    h += "</div>";
    return h;
  }

  /* ── 화면 ───────────────────────────── */
  function stats() {
    var total = 0;
    BOARDS.forEach(function (k) { total += S.posts(k).length; });
    var pend = S.pending().length;
    var mem = S.members().filter(function (m) { return m.status === "승인대기"; }).length;
    var nt = S.notices().filter(function (n) { return n.on; }).length;
    return { total: total, pend: pend, mem: mem, nt: nt };
  }

  function render() {
    if (!S.isAdmin()) { loginBox(); return; }
    state.rendered = true;
    var c = stats();
    var h = '<div class="abox">';
    h += '<div class="ahead"><b>관리자 화면</b><span>게시글 승인·회원 승인·공지 관리</span>' +
      '<span class="badge">' + (S.mode() === "server" ? "서버 저장 중" : "브라우저에만 저장 중") + '</span></div>';

    h += '<div class="astat">';
    h += '<div class="s"><span>게시된 글</span><b>' + c.total + "<i>건</i></b></div>";
    h += '<div class="s' + (c.pend ? " on" : "") + '"><span>승인 대기 글</span><b>' + c.pend + "<i>건</i></b></div>";
    h += '<div class="s' + (c.mem ? " on" : "") + '"><span>회원 승인 대기</span><b>' + c.mem + "<i>명</i></b></div>";
    h += '<div class="s"><span>게시 중인 공지</span><b>' + c.nt + "<i>건</i></b></div>";
    h += "</div>";

    h += '<div class="abar">';
    [["pending", "게시글 승인"], ["posts", "게시글 관리"], ["members", "회원 관리"], ["notices", "공지 관리"],
     ["mou", "MOU 연결 주소"], ["cats", "분류·운영 설정"], ["data", "자료 교체 목록"], ["backup", "백업·복구"]].forEach(function (t) {
      h += '<button class="atab' + (state.tab === t[0] ? " on" : "") + '" data-tab="' + t[0] + '">' + t[1] +
        (t[0] === "pending" && c.pend ? '<i class="n">' + c.pend + "</i>" : "") +
        (t[0] === "members" && c.mem ? '<i class="n">' + c.mem + "</i>" : "") + "</button>";
    });
    h += '<span class="sp"></span><a class="btn btn-line sm" href="index.html">사이트로</a>' +
      '<button class="btn btn-line sm" data-act="alogout">로그아웃</button></div>';

    if (state.defaultPw) h += pwChangePanel();

    if (state.tab === "pending") h += pendingPanel();
    if (state.tab === "posts") h += postsPanel();
    if (state.tab === "members") h += membersPanel();
    if (state.tab === "notices") h += noticesPanel();
    if (state.tab === "mou") h += mouPanel();
    if (state.tab === "cats") h += catsPanel();
    if (state.tab === "data") h += dataPanel();
    if (state.tab === "backup") h += backupPanel();

    h += "</div>";
    host.innerHTML = h;
    bind();
  }

  function boardChips() {
    var h = '<div class="bchips">';
    BOARDS.forEach(function (k) {
      h += '<button class="atab' + (state.board === k ? " on" : "") + '" data-b="' + k + '">' + boardName(k) + "</button>";
    });
    return h + "</div>";
  }

  function pendingPanel() {
    var list = S.pending();
    var h = '<div class="apanels one"><div class="apanel">';
    h += "<h4>게시글 승인</h4><p>글쓰기로 등록된 글은 바로 공개되지 않습니다. 승인하면 목록에 게시되고, 반려하면 게시되지 않습니다.</p>";
    if (!list.length) {
      h += '<div class="empty">승인을 기다리는 글이 없습니다. 사이트에서 글을 등록해 보시면 여기에 나타납니다.</div>';
    } else {
      h += '<div class="tscroll"><table class="atbl"><thead><tr><th style="width:96px">게시판</th><th>제목</th>' +
        '<th style="width:96px">등록일</th><th style="width:130px">처리</th></tr></thead><tbody>';
      list.forEach(function (r) {
        h += "<tr><td>" + boardName(r.board) + '</td><td class="ti"><a href="item.html?b=' + r.board + "&no=" + r.post.no + '" target="_blank" rel="noopener">' +
          U.esc(r.post.title) + "</a></td><td>" + U.esc(r.post.date) + "</td>" +
          '<td><div class="acts"><button class="mini ok" data-ap="' + r.board + "|" + r.post.no + '">승인</button>' +
          '<button class="mini warn" data-rj="' + r.board + "|" + r.post.no + '">반려</button></div></td></tr>';
      });
      h += "</tbody></table></div>";
    }
    h += "</div></div>";
    return h;
  }

  /* ── 결혼정보 관리 (2026-12-28 목사님 지시) — 사람마다 항목별 보이기·숨기기 ── */
  function familyRows() {
    var list = S.posts("family", { all: true });
    if (list.length) return list.map(function (p) {
      var f = p.f || {};
      return {
        no: p.no, hk: U.famHideKey(p.no, false), real: true,
        name: p.writer || f.writer || "", sex: p.gender || f.gender || "",
        region: p.addr || f.addr || p.region || "", photo: p.photoData || ""
      };
    });
    return ((window.CI && CI.boards.family && CI.boards.family.rows) || []).map(function (r) {
      return { no: r.no, hk: U.famHideKey(r.no, true), real: false, name: r.writer || "", sex: r.gender || "", region: r.region || "", photo: r.photo || "" };
    });
  }
  function familyPanel() {
    var rows = familyRows();
    var sample = rows.length && rows[0].real === false;
    var h = boardChips();
    h += '<div class="apanel" style="margin:10px 18px 0">';
    h += '<h4>결혼정보 — 사람별 노출 항목</h4>';
    h += '<p>항목을 눌러 보이기·숨기기를 바꿉니다. 파란 항목은 지금 보이는 것이고 회색 항목은 숨겨진 것입니다. 바꾸면 결혼정보 목록과 상세 화면에 바로 적용됩니다.' +
      (sample ? ' 지금은 서버에 올라온 글이 없어 화면 확인용 예시 글이 보입니다.' : '') + '</p>';
    h += '<div style="display:flex;flex-direction:column;gap:10px">';
    rows.forEach(function (r) {
      var thumb = r.photo
        ? '<img src="' + U.esc(r.photo) + '" alt="" style="width:76px;height:96px;object-fit:cover;border-radius:4px;background:#EEE">'
        : '<div style="width:76px;height:96px;border-radius:4px;background:#EEE"></div>';
      h += '<div style="border:1px solid #E1E8F0;border-radius:6px;padding:10px 12px;display:flex;gap:12px;align-items:flex-start">';
      h += thumb + '<div style="flex:1;min-width:0">';
      h += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">' +
        '<b style="color:#14294B;font-size:15px">No. ' + U.esc(String(r.no)) + ' · ' + U.esc(r.name || "○○○") + '</b>' +
        '<span style="font-size:12px;color:#8494A9">' + U.esc(r.sex || "") + (r.region ? " · " + U.esc(r.region) : "") + '</span>' +
        '<a class="mini" href="item.html?b=family&no=' + encodeURIComponent(r.no) + '" target="_blank" rel="noopener" style="margin-left:auto;border:1px solid #D3DFEC;border-radius:3px;padding:4px 9px;font-size:11px;color:#41546E;text-decoration:none;font-weight:600">상세 보기</a></div>';
      h += '<div style="display:flex;flex-wrap:wrap;gap:5px">';
      U.FAM_FIELDS.forEach(function (f) {
        var on = !U.famIsHidden(r.hk, f.k);
        h += '<button type="button" class="fh-chip" data-fh="' + U.esc(r.hk + "|" + f.k) + '" style="border:1px solid ' +
          (on ? "#BBD4EE" : "#D9DDE2") + ';border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600;cursor:pointer;background:' +
          (on ? "#EAF2FC" : "#F1F2F4") + ';color:' + (on ? "#1B3B66" : "#9AA3B0") + '">' + f.l + '</button>';
      });
      h += '</div></div></div>';
    });
    h += '</div></div>';
    return h;
  }

  function postsPanel() {
    if (state.board === "family") return familyPanel();
    var B = window.CI.boards[state.board];
    var h = boardChips();
    var list = S.posts(state.board, { all: true });
    h += '<div class="tscroll"><table class="atbl"><thead><tr><th style="width:50px">번호</th><th style="width:78px">분류</th>' +
      "<th>제목</th><th style=\"width:96px\">상태</th><th style=\"width:96px\">등록일</th><th style=\"width:132px\">관리</th></tr></thead><tbody>";
    if (!list.length) h += '<tr><td colspan="6" class="empty-td">등록된 글이 없습니다.</td></tr>';
    list.forEach(function (p) {
      h += "<tr><td>" + p.no + "</td><td>" + U.esc(p.div || "—") + "</td>";
      h += '<td class="ti"><a href="item.html?b=' + state.board + "&no=" + p.no + '" target="_blank" rel="noopener">' + U.esc(p.title) + "</a>" +
        (p.example ? ' <span class="bdg soft">예시</span>' : "") +
        (p.approved === false && p.status !== "반려" ? ' <span class="bdg gold">대기</span>' : "") + "</td>";
      h += '<td><select class="mini-sel" data-st="' + p.no + '">';
      Object.keys(B.badge || {}).forEach(function (s) { h += "<option" + (p.status === s ? " selected" : "") + ">" + s + "</option>"; });
      h += "</select></td>";
      h += "<td>" + U.esc(p.date || "—") + "</td>";
      h += '<td><div class="acts"><a class="mini" href="item.html?b=' + state.board + "&no=" + p.no + '" target="_blank" rel="noopener">보기</a>' +
        '<button class="mini warn" data-del="' + p.no + '">삭제</button></div></td></tr>';
    });
    h += "</tbody></table></div>";
    h += '<div class="anote">상태를 ‘반려’로 바꾸면 목록에서 내려갑니다. 글쓰기 권한과 게시 전 승인 여부는 ‘분류·운영 설정’에서 정합니다.</div>';
    return h;
  }

  function membersPanel() {
    var arr = S.members();
    var h = '<div class="apanels one"><div class="apanel">';
    h += "<h4>회원 등급·관리</h4><p>회원 등급은 <b>1등급·2등급</b> 두 단계입니다. 회원가입하면 자동으로 <b>2등급</b>이 되며, 2등급은 일반 게시판 6곳만 이용합니다. <b>1등급</b>으로 올리면 결혼정보 게시판 열람·등록까지 바로 열리고, 2등급으로 되돌리면 다시 막힙니다. 등급 값이 없는 기존 회원은 2등급으로 봅니다.</p>";
    h += '<div class="tscroll"><table class="atbl"><thead><tr><th style="width:92px">신청일</th><th style="width:90px">성명</th>' +
      "<th>교회·노회 · 직분</th><th style=\"width:120px\">연락처</th><th style=\"width:148px\">개인정보 보관 동의</th><th style=\"width:112px\">등급</th><th style=\"width:92px\">상태</th><th style=\"width:160px\">처리</th></tr></thead><tbody>";
    if (!arr.length) h += '<tr><td colspan="8" class="empty-td">신청한 회원이 없습니다.</td></tr>';
    arr.forEach(function (m) {
      var cls = m.status === "승인" ? "navy" : m.status === "승인대기" ? "gold" : "gray";
      var isAdm = m.role === "전체 관리자" || m.admin === true;
      var job = (m.role && !isAdm) ? " · " + U.esc(m.role) : "";
      var school = isAdm ? U.esc(m.email || "관리자 계정") : U.esc(m.church || "—") + (m.presby ? " · " + U.esc(m.presby) : "") + job +
        (m.email && !isAdm ? '<br><span class="anote">' + U.esc(m.email) + "</span>" : "");
      var consent = isAdm ? '<span class="anote">관리자 계정</span>'
        : (m.privacyAgree === true ? U.badge("동의", "navy") + '<br><span class="anote">' + U.esc(String(m.privacyAgreeAt || "").slice(0, 10) || "—") +
            (m.privacyVersion ? " · v" + U.esc(m.privacyVersion) : "") + "</span>"
          : U.badge("미기록", "soft") + '<br><span class="anote">동의 기록 없음</span>');
      var gradeCell = isAdm ? '<span class="anote">관리자</span>'
        : '<select class="mini-sel" data-mgrade="' + U.esc(m.id) + '" aria-label="' + U.esc(m.name || m.id) + ' 등급">' +
          U.GRADES.map(function (g) {
            return '<option value="' + g + '"' + (U.normGrade(m.grade) === g ? ' selected' : '') + '>' + g + '</option>';
          }).join("") + '</select>';
      h += "<tr><td>" + U.esc(m.appliedAt || "—") + "</td><td>" + U.esc(m.name) + "</td>" +
        "<td>" + school + "</td>" +
        "<td>" + U.esc(m.tel || "—") + "</td><td>" + consent + "</td><td>" + gradeCell + "</td><td>" + U.badge(m.status, cls) + (isAdm ? ' <span class="bdg gold">' + U.esc(m.role || "전체 관리자") + "</span>" : "") + "</td>" +
        '<td><div class="acts">' +
        (isAdm ? '<span class="anote">관리자 계정</span>' :
          ((m.status !== "승인" ? '<button class="mini ok" data-mok="' + m.id + '">승인</button>' : '<button class="mini" data-mhold="' + m.id + '">승인 취소</button>') +
          (m.status !== "반려" ? '<button class="mini warn" data-mrj="' + m.id + '">반려</button>' : "") +
          '<button class="mini warn" data-mdel="' + m.id + '">삭제</button>')) +
        "</div></td></tr>";
    });
    h += "</tbody></table></div>";
    h += '<div class="anote">등급을 바꾸면 바로 저장되어 화면에 반영됩니다(1등급 = 결혼정보 열람·등록까지 · 2등급 = 일반 게시판만). 회원의 교회·연락처는 관리자만 볼 수 있고, 목록은 공개되지 않습니다. 비밀번호는 원문이 아니라 변환값만 저장됩니다. 「개인정보 보관 동의」는 가입 시 동의한 시각과 방침 버전입니다(2026-12-26 이전 가입자는 기록이 없어 ‘미기록’으로 보입니다). ‘전체 관리자’ 계정은 승인 상태로 등록된 관리자 계정이며 승인 취소·반려·삭제할 수 없습니다.</div>';
    h += "</div></div>";
    return h;
  }

  function noticesPanel() {
    var arr = S.notices();
    var h = '<div class="apanels">';
    h += '<div class="apanel"><h4>새 공지 쓰기</h4><p>공지는 첫 화면과 해당 게시판 목록 위에 표시됩니다.</p>';
    h += '<div class="frow"><label for="nt_title">제목</label><input id="nt_title" placeholder="공지 제목"></div>';
    h += '<div class="frow"><label for="nt_body">내용</label><textarea id="nt_body" rows="4" placeholder="공지 내용"></textarea></div>';
    h += '<div class="frow"><label for="nt_target">표시 위치</label><select id="nt_target"><option value="all">전체(첫 화면 포함)</option>';
    BOARDS.forEach(function (k) { h += '<option value="' + k + '">' + boardName(k) + " 목록</option>"; });
    h += "</select></div>";
    h += '<button class="btn btn-navy save" data-act="addnotice">공지 등록</button></div>';

    h += '<div class="apanel"><h4>공지 목록</h4><p>게시를 끄면 사이트에서 바로 사라집니다.</p>';
    h += '<div class="tscroll"><table class="atbl"><thead><tr><th>제목</th><th style="width:84px">위치</th><th style="width:84px">게시</th><th style="width:70px">관리</th></tr></thead><tbody>';
    arr.forEach(function (n) {
      h += '<tr><td class="ti"><input class="nt-in" data-ntT="' + n.id + '" value="' + U.esc(n.title) + '"></td>' +
        '<td><select class="mini-sel" data-ntG="' + n.id + '"><option value="all"' + (n.target === "all" ? " selected" : "") + ">전체</option>" +
        BOARDS.map(function (k) { return '<option value="' + k + '"' + (n.target === k ? " selected" : "") + ">" + boardName(k) + "</option>"; }).join("") +
        "</select></td>" +
        '<td><button class="mini ' + (n.on ? "ok" : "") + '" data-ntOn="' + n.id + '">' + (n.on ? "게시 중" : "꺼짐") + "</button></td>" +
        '<td><button class="mini warn" data-ntDel="' + n.id + '">삭제</button></td></tr>';
    });
    h += "</tbody></table></div>";
    h += '<button class="btn btn-line save" data-act="savenotice">제목·위치 저장</button></div>';
    h += "</div>";
    return h;
  }

  function mouPanel() {
    var rows = S.posts("mou", { all: true });
    var h = '<div class="apanels one"><div class="apanel">';
    h += "<h4>MOU 연결 주소</h4><p>기업명·협약 내용·홈페이지 주소를 고치면 목록과 상세 화면에 그대로 반영됩니다. 주소가 비어 있으면 ‘주소 미정’으로 표시됩니다.</p>";
    h += '<div class="tscroll"><table class="atbl"><thead><tr><th style="width:56px">번호</th><th style="width:96px">분야</th>' +
      "<th style=\"width:180px\">기업명</th><th>협약 내용</th><th style=\"width:220px\">연결 주소</th></tr></thead><tbody>";
    rows.forEach(function (p) {
      h += "<tr><td>" + p.no + "</td><td>" + U.esc(p.div) + "</td>" +
        '<td><input class="m-in" data-mF="' + p.no + '|title" value="' + U.esc(p.title) + '"></td>' +
        '<td><input class="m-in" data-mF="' + p.no + '|etc" value="' + U.esc(p.etc || "") + '"></td>' +
        '<td><input class="m-in" data-mF="' + p.no + '|link" value="' + U.esc(p.link === "#" ? "" : (p.link || "")) + '" placeholder="https://"></td></tr>';
    });
    h += "</tbody></table></div>";
    h += '<div class="arow"><span class="anote">기업 홈페이지는 새 창으로 열립니다. 예시 주소(example.com)는 실제 주소로 바꿔 주세요.</span>' +
      '<button class="btn btn-navy save" data-act="savemou">주소 저장</button></div>';
    h += "</div></div>";
    return h;
  }

  function catsPanel() {
    var B = window.CI.boards[state.board];
    var st = S.settings();
    var h = boardChips();
    h += '<div class="apanels">';
    h += '<div class="apanel"><h4>분류 항목</h4><p>' + B.name + ' 게시판 목록의 분류입니다. 실제 사용할 항목은 확정 후 data.js에서 바꿉니다.</p><div class="chips">';
    (B.filters[0].opts || []).slice(1).forEach(function (c, i) {
      h += '<span class="chip' + (i === 0 ? " on" : "") + '"><b>' + U.esc(c) + "</b></span>";
    });
    h += "</div>";
    h += '<div class="frow" style="margin-top:10px"><label>노회 목록</label><input value="' + U.esc(window.CI.presbyteries.slice(1).join(" · ")) + '" readonly></div>';
    h += '<div class="frow"><label>지역 목록</label><input value="' + U.esc(window.CI.regions.slice(1).join(" · ")) + '" readonly></div>';
    h += "</div>";
    h += '<div class="apanel"><h4>게시 운영</h4><p>글을 등록하면 관리자 확인 후에 게시할지 정합니다. 지금 설정은 사이트 전체에 적용됩니다.</p>';
    h += '<div class="frow"><label>게시 전 승인</label><select id="set_approval">' +
      '<option value="1"' + (st.approvalOn ? " selected" : "") + ">사용 (관리자 확인 후 게시)</option>" +
      '<option value="0"' + (!st.approvalOn ? " selected" : "") + ">사용하지 않음 (바로 게시)</option></select></div>";
    h += '<div class="frow"><label>게시 상태 값</label><div class="chips">' +
      Object.keys(B.badge || {}).map(function (s) { return '<span class="chip on"><b>' + s + "</b></span>"; }).join("") + "</div></div>";
    h += '<button class="btn btn-navy save" data-act="savesettings">설정 저장</button></div>';
    h += "</div>";
    return h;
  }

  function dataPanel() {
    var h = '<div class="apanels one"><div class="apanel">';
    h += "<h4>자료 교체 목록</h4><p>화면에 들어간 임시 값과, 교회정보팀에서 정해 주셔야 하는 항목입니다. 확정되는 대로 표시된 파일의 값을 바꾸면 사이트 전체에 반영됩니다.</p>";
    h += '<div class="tscroll"><table class="atbl"><thead><tr><th style="width:40px">#</th><th style="width:130px">항목</th><th>지금 값</th><th>받아야 할 것</th><th style="width:230px">고칠 곳</th></tr></thead><tbody>';
    window.CI.placeholders.forEach(function (p) {
      h += "<tr><td>" + p.n + "</td><td><b>" + U.esc(p.k) + "</b></td><td>" + U.esc(p.cur) + "</td><td>" + (p.done ? '<span class="bdg navy">확정</span> ' : "") + U.esc(p.need) + '</td><td><code>' + U.esc(p.file) + "</code></td></tr>";
    });
    h += "</tbody></table></div>";
    h += "</div></div>";
    return h;
  }

  function backupPanel() {
    var posts = 0;
    BOARDS.forEach(function (k) { posts += S.posts(k, { all: true }).length; });
    var h = '<div class="apanels">';
    h += '<div class="apanel"><h4>엑셀로 내려받기</h4><p>지금 서버에 있는 게시글·회원·공지를 엑셀 파일 한 개로 내려받습니다. 파일은 이 컴퓨터의 내려받기 폴더에 저장됩니다.</p>';
    h += '<div class="anote" style="margin-bottom:10px">게시글 ' + posts + "건 · 회원 " + S.members().length + "명 · 공지 " + S.notices().length + "건</div>";
    h += '<button class="btn btn-navy save" data-act="export">엑셀(.xlsx)로 내려받기</button></div>';

    h += '<div class="apanel"><h4>예시 글</h4><p>화면 확인용 예시 글을 서버에 채우거나 한 번에 지웁니다. 실제 자료가 준비되면 지워 주세요.</p>';
    h += '<div class="arow" style="gap:6px"><button class="btn btn-line save" data-act="seed">예시 글 채우기</button>' +
      '<button class="btn btn-line save" data-act="clearex">예시 글 모두 지우기</button></div></div>';

    h += '<div class="apanel"><h4>이전 브라우저 자료 옮기기</h4><p>확인용 사이트를 쓰던 브라우저에만 저장된 글·회원·공지를 서버로 옮깁니다. 이미 있는 글은 건너뜁니다.</p>';
    h += '<button class="btn btn-line save" data-act="migrate">브라우저 자료 옮기기</button></div>';

    h += '<div class="apanel"><h4>이 브라우저 저장소 비우기</h4><p>이 기기의 예전 저장 자료만 지웁니다. 서버 자료는 그대로 남습니다.</p>';
    h += '<button class="btn btn-line save" data-act="resetlocal">이 브라우저 저장소 비우기</button></div>';
    h += "</div>";
    h += '<div class="anote" style="padding:0 18px 16px">복구 방법은 저장소의 <code>docs/운영-백업-복구.md</code> 문서에 정리해 두었습니다.</div>';
    return h;
  }

  /* ── 동작 ───────────────────────────── */
  function bind() {
    host.querySelectorAll("[data-tab]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.tab = b.getAttribute("data-tab");
        history.replaceState(null, "", "#" + state.tab);
        render();
      });
    });
    host.querySelectorAll("[data-b]").forEach(function (b) {
      b.addEventListener("click", function () { state.board = b.getAttribute("data-b"); render(); });
    });
    host.querySelectorAll("[data-ap]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-ap").split("|");
        b.disabled = true;
        S.approve(a[0], a[1]).then(render, function () { b.disabled = false; alert("승인하지 못했습니다. 잠시 뒤 다시 시도해 주세요."); });
      });
    });
    host.querySelectorAll("[data-rj]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-rj").split("|");
        b.disabled = true;
        S.reject(a[0], a[1]).then(render, function () { b.disabled = false; alert("반려하지 못했습니다. 잠시 뒤 다시 시도해 주세요."); });
      });
    });
    host.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!confirm("이 게시글을 삭제할까요?")) return;
        b.disabled = true;
        S.remove(state.board, b.getAttribute("data-del")).then(render, function () { b.disabled = false; alert("삭제하지 못했습니다."); });
      });
    });
    host.querySelectorAll("[data-fh]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-fh").split("|");
        var hid = U.famIsHidden(a[0], a[1]);
        b.disabled = true;
        U.famSaveHide(a[0], a[1], !hid).then(render, function () {
          b.disabled = false;
          alert("노출 설정을 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
        });
      });
    });
    host.querySelectorAll("[data-st]").forEach(function (s) {
      s.addEventListener("change", function () {
        S.update(state.board, s.getAttribute("data-st"), { status: s.value, approved: s.value !== "반려" }).then(render, function () { alert("바꾸지 못했습니다."); });
      });
    });
    host.querySelectorAll("[data-mgrade]").forEach(function (s) {
      s.addEventListener("change", function () {
        var want = s.value, who = s.getAttribute("data-mgrade");
        s.disabled = true;
        S.setMemberGrade(who, want).then(render, function () {
          s.disabled = false;
          alert("등급을 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
        });
      });
    });
    host.querySelectorAll("[data-mok]").forEach(function (b) {
      b.addEventListener("click", function () { b.disabled = true; S.setMemberStatus(b.getAttribute("data-mok"), "승인").then(render, function () { b.disabled = false; }); });
    });
    host.querySelectorAll("[data-mhold]").forEach(function (b) {
      b.addEventListener("click", function () { b.disabled = true; S.setMemberStatus(b.getAttribute("data-mhold"), "승인대기").then(render, function () { b.disabled = false; }); });
    });
    host.querySelectorAll("[data-mrj]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!confirm("이 가입 신청을 반려할까요?")) return;
        b.disabled = true;
        S.setMemberStatus(b.getAttribute("data-mrj"), "반려").then(render, function () { b.disabled = false; });
      });
    });
    host.querySelectorAll("[data-mdel]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!confirm("이 회원을 삭제할까요? 삭제하면 다시 승인할 수 없습니다.")) return;
        b.disabled = true;
        S.removeMember(b.getAttribute("data-mdel")).then(render, function () { b.disabled = false; });
      });
    });
    host.querySelectorAll("[data-ntOn]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-ntOn");
        var cur = S.notices().filter(function (n) { return n.id === id; })[0];
        b.disabled = true;
        S.updateNotice(id, { on: !cur.on }).then(render, function () { b.disabled = false; });
      });
    });
    host.querySelectorAll("[data-ntDel]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!confirm("이 공지를 삭제할까요?")) return;
        b.disabled = true;
        S.removeNotice(b.getAttribute("data-ntDel")).then(render, function () { b.disabled = false; });
      });
    });
    host.querySelectorAll("[data-act]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-act");
        if (a === "add notice") return;
        if (a === "addnotice") {
          var t = document.getElementById("nt_title").value.trim();
          var bd = document.getElementById("nt_body").value.trim();
          if (!t || !bd) { alert("공지 제목과 내용을 적어 주세요."); return; }
          b.disabled = true;
          S.addNotice({ title: t, body: bd, target: document.getElementById("nt_target").value, pinned: false })
            .then(render, function () { b.disabled = false; alert("공지를 등록하지 못했습니다."); });
        }
        if (a === "savenotice") {
          var jobs = [];
          host.querySelectorAll("[data-ntT]").forEach(function (inp) {
            jobs.push(S.updateNotice(inp.getAttribute("data-ntT"), { title: inp.value.trim() }));
          });
          host.querySelectorAll("[data-ntG]").forEach(function (sel) {
            jobs.push(S.updateNotice(sel.getAttribute("data-ntG"), { target: sel.value }));
          });
          Promise.all(jobs).then(render, function () { alert("저장하지 못했습니다."); });
        }
        if (a === "savemou") {
          var jobs2 = [];
          host.querySelectorAll("[data-mF]").forEach(function (inp) {
            var a2 = inp.getAttribute("data-mF").split("|");
            var patch = {}; patch[a2[1]] = inp.value.trim();
            jobs2.push(S.update("mou", a2[0], patch));
          });
          Promise.all(jobs2).then(function () { alert("저장했습니다."); render(); }, function () { alert("저장하지 못했습니다."); });
        }
        if (a === "savesettings") {
          S.setSettings({ approvalOn: document.getElementById("set_approval").value === "1" })
            .then(function () { alert("저장했습니다."); render(); }, function () { alert("저장하지 못했습니다."); });
        }
        if (a === "changepw") {
          var p1 = document.getElementById("pw_new").value;
          var p2 = document.getElementById("pw_new2").value;
          var note = document.getElementById("pw_note");
          if (p1.length < 8 || !/[A-Za-z]/.test(p1) || !/[0-9]/.test(p1)) {
            note.innerHTML = "8자 이상, 영문과 숫자를 함께 넣어 주세요."; return;
          }
          if (p1 !== p2) { note.innerHTML = "두 번 입력한 비밀번호가 서로 다릅니다."; return; }
          if (p1 === "1004") { note.innerHTML = "기본 비밀번호는 쓸 수 없습니다. 다른 비밀번호로 정해 주세요."; return; }
          b.disabled = true;
          S.changeAdminPassword(p1).then(function () {
            state.defaultPw = false;
            alert("비밀번호를 바꿨습니다. 다음부터는 새 비밀번호로 로그인해 주세요.");
            render();
          }, function (e) {
            b.disabled = false;
            note.innerHTML = e && e.code === "auth/requires-recent-login"
              ? "보안을 위해 다시 로그인한 뒤 바꿔 주세요." : "바꾸지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
          });
        }
        if (a === "alogout") {
          S.adminLogout().then(function () { location.href = "index.html"; });
        }
        if (a === "export") {
          b.disabled = true;
          try { exportXlsx(); } catch (e) { alert("엑셀 파일을 만들지 못했습니다."); }
          b.disabled = false;
        }
        if (a === "seed") {
          if (!confirm("화면 확인용 예시 글을 서버에 채울까요?")) return;
          b.disabled = true;
          S.seedExamples().then(function (r) {
            return S.seedNotices().then(function (n) {
              alert("예시 글 " + r.added + "건, 공지 " + n + "건을 넣었습니다." + (r.skipped ? " (이미 있는 " + r.skipped + "건은 건너뜀)" : ""));
              render();
            });
          }, function () { b.disabled = false; alert("넣지 못했습니다."); });
        }
        if (a === "clearex") {
          if (!confirm("예시 글을 모두 지울까요? 되돌릴 수 없습니다.")) return;
          b.disabled = true;
          S.clearExamples().then(function (n) { alert("예시 글 " + n + "건을 지웠습니다."); render(); }, function () { b.disabled = false; alert("지우지 못했습니다."); });
        }
        if (a === "migrate") {
          b.disabled = true;
          S.migrateLocal().then(function (r) {
            alert("옮겼습니다. 글 " + r.posts + "건 · 회원 " + r.members + "명 · 공지 " + r.notices + "건" + (r.skipped ? " (이미 있어 건너뜀 " + r.skipped + "건)" : ""));
            render();
          }, function () { b.disabled = false; alert("옮기지 못했습니다."); });
        }
        if (a === "resetlocal") {
          if (!confirm("이 브라우저에 저장된 예전 자료를 지울까요? 서버 자료는 그대로 남습니다.")) return;
          S.reset();
          alert("이 브라우저 저장소를 비웠습니다.");
        }
      });
    });
  }

  /* ── 엑셀 내보내기 ─────────────────────── */
  function exportXlsx() {
    if (!window.XLSX) { alert("엑셀 기능을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요."); return; }
    var wb = window.XLSX.utils.book_new();

    var postRows = [["게시판", "번호", "제목", "분류", "지역", "노회", "상태", "게시", "등록일", "예시", "본문 항목"]];
    BOARDS.forEach(function (k) {
      S.posts(k, { all: true }).forEach(function (p) {
        var body = (p.entries || []).map(function (e) { return e.l + ": " + (e.v || ""); }).join("\n");
        postRows.push([boardName(k), p.no, p.title || "", p.div || "", p.region || "", p.presby || "", p.status || "",
          p.approved === false ? "대기/반려" : "게시", p.date || "", p.example ? "예시" : "", body]);
      });
    });
    var ws1 = window.XLSX.utils.aoa_to_sheet(postRows);
    ws1["!cols"] = [{ wch: 14 }, { wch: 6 }, { wch: 34 }, { wch: 10 }, { wch: 12 }, { wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 6 }, { wch: 60 }];
    window.XLSX.utils.book_append_sheet(wb, ws1, "게시글");

    var memRows = [["아이디", "성명", "교회", "노회", "연락처", "등급", "상태", "신청일"]];
    S.members().forEach(function (m) {
      memRows.push([m.id, m.name || "", m.church || "", m.presby || "", m.tel || "", U.normGrade(m.grade), m.status || "", m.appliedAt || ""]);
    });
    var ws2 = window.XLSX.utils.aoa_to_sheet(memRows);
    ws2["!cols"] = [{ wch: 14 }, { wch: 12 }, { wch: 26 }, { wch: 14 }, { wch: 16 }, { wch: 10 }, { wch: 10 }, { wch: 12 }];
    window.XLSX.utils.book_append_sheet(wb, ws2, "회원");

    var ntRows = [["제목", "내용", "표시 위치", "게시", "등록일"]];
    S.notices().forEach(function (n) {
      ntRows.push([n.title || "", n.body || "", n.target || "all", n.on ? "게시" : "꺼짐", n.date || ""]);
    });
    var ws3 = window.XLSX.utils.aoa_to_sheet(ntRows);
    ws3["!cols"] = [{ wch: 40 }, { wch: 80 }, { wch: 12 }, { wch: 8 }, { wch: 12 }];
    window.XLSX.utils.book_append_sheet(wb, ws3, "공지");

    window.XLSX.writeFile(wb, "교회정보팀-백업-" + S.today() + ".xlsx");
  }

  /* ── 시작 ───────────────────────────── */
  host.innerHTML = '<div class="abox"><p class="notice-line" style="margin:0;padding:18px"><i class="ii">i</i>관리자 화면을 불러오는 중입니다…</p></div>';
  S.load({ all: true, members: true }).then(function () {
    if (!S.isAdmin()) { loginBox(); return; }
    render();
  }, function () {
    /* 2026-12-28: 보안 규칙이 비인증 읽기를 거부하므로 로그인 전에는 읽기가 실패합니다 → 로그인 화면으로. */
    if (!S.isAdmin()) { loginBox(); return; }
    render();
  });

  window.addEventListener("hashchange", function () {
    var h2 = (location.hash || "").replace("#", "");
    if (h2 && state.tab !== h2) { state.tab = h2; if (state.rendered) render(); }
  });
})();
