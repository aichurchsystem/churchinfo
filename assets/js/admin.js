/* 관리자 화면 — 게시글 승인·관리, 분류·상태, MOU 주소, 회원 승인, 공지 관리, 자료 교체 */
(function () {
  "use strict";
  var U = window.CIUI, S = U.Store;
  var host = document.getElementById("admin");
  if (!host) return;
  var BOARDS = ["recruit", "support", "building", "market", "mou", "local", "family"];
  var state = { tab: "pending", board: "recruit" };

  var hash = (location.hash || "").replace("#", "");
  if (["posts", "pending", "cats", "mou", "members", "notices", "data"].indexOf(hash) >= 0) state.tab = hash;

  function boardName(k) { return window.CI.boards[k].name; }

  function stats() {
    var total = 0;
    BOARDS.forEach(function (k) { total += S.posts(k).length; });
    var pend = S.pending().length;
    var mem = S.members().filter(function (m) { return m.status === "승인대기"; }).length;
    var nt = S.notices().filter(function (n) { return n.on; }).length;
    return { total: total, pend: pend, mem: mem, nt: nt };
  }

  function render() {
    var c = stats();
    var h = '<div class="abox">';
    h += '<div class="ahead"><b>관리자 화면</b><span>게시글 승인·회원 승인·공지 관리</span>' +
      '<span class="badge">확인용 · 로그인 없이 둘러보기</span></div>';

    h += '<div class="astat">';
    h += '<div class="s"><span>게시된 글</span><b>' + c.total + "<i>건</i></b></div>";
    h += '<div class="s' + (c.pend ? " on" : "") + '"><span>게시글 승인 대기</span><b>' + c.pend + "<i>건</i></b></div>";
    h += '<div class="s' + (c.mem ? " on" : "") + '"><span>회원 승인 대기</span><b>' + c.mem + "<i>명</i></b></div>";
    h += '<div class="s"><span>게시 중인 공지</span><b>' + c.nt + "<i>건</i></b></div>";
    h += "</div>";

    h += '<div class="abar">';
    [["pending", "게시글 승인"], ["posts", "게시글 관리"], ["members", "회원 승인"], ["notices", "공지 관리"],
     ["mou", "MOU 연결 주소"], ["cats", "분류·운영 설정"], ["data", "자료 교체 목록"]].forEach(function (t) {
      h += '<button class="atab' + (state.tab === t[0] ? " on" : "") + '" data-tab="' + t[0] + '">' + t[1] +
        (t[0] === "pending" && c.pend ? '<i class="n">' + c.pend + "</i>" : "") +
        (t[0] === "members" && c.mem ? '<i class="n">' + c.mem + "</i>" : "") + "</button>";
    });
    h += '<span class="sp"></span><a class="btn btn-line sm" href="index.html">사이트로</a></div>';

    if (state.tab === "pending") h += pendingPanel();
    if (state.tab === "posts") h += postsPanel();
    if (state.tab === "members") h += membersPanel();
    if (state.tab === "notices") h += noticesPanel();
    if (state.tab === "mou") h += mouPanel();
    if (state.tab === "cats") h += catsPanel();
    if (state.tab === "data") h += dataPanel();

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

  function postsPanel() {
    var B = window.CI.boards[state.board];
    var h = boardChips();
    var list = S.posts(state.board, { all: true });
    h += '<div class="tscroll"><table class="atbl"><thead><tr><th style="width:50px">번호</th><th style="width:78px">분류</th>' +
      "<th>제목</th><th style=\"width:96px\">상태</th><th style=\"width:96px\">등록일</th><th style=\"width:132px\">관리</th></tr></thead><tbody>";
    if (!list.length) h += '<tr><td colspan="6" class="empty-td">등록된 글이 없습니다.</td></tr>';
    list.forEach(function (p) {
      h += "<tr><td>" + p.no + "</td><td>" + U.esc(p.div || "—") + "</td>";
      h += '<td class="ti"><a href="item.html?b=' + state.board + "&no=" + p.no + '" target="_blank" rel="noopener">' + U.esc(p.title) + "</a>" +
        (p.approved === false && p.status !== "반려" ? ' <span class="bdg gold">대기</span>' : "") + "</td>";
      h += '<td><select class="mini-sel" data-st="' + p.no + '">';
      Object.keys(B.badge || {}).forEach(function (s) { h += "<option" + (p.status === s ? " selected" : "") + ">" + s + "</option>"; });
      h += "</select></td>";
      h += "<td>" + U.esc(p.date || "—") + "</td>";
      h += '<td><div class="acts"><a class="mini" href="item.html?b=' + state.board + "&no=" + p.no + '" target="_blank" rel="noopener">보기</a>' +
        '<button class="mini warn" data-del="' + p.no + '">삭제</button></div></td></tr>';
    });
    h += "</tbody></table></div>";
    h += '<div class="anote">실제 운영에서는 글쓰기 권한과 게시 전 승인 여부를 게시판별로 정하게 됩니다. 지금은 ‘분류·운영 설정’에서 전체 승인 여부를 바꿀 수 있습니다.</div>';
    return h;
  }

  function membersPanel() {
    var arr = S.members();
    var h = '<div class="apanels one"><div class="apanel">';
    h += "<h4>회원 승인</h4><p>목회자 가정지원 게시판은 승인된 회원에게만 열립니다. 승인하면 그 아이디로 로그인할 수 있습니다. (가입과 승인은 같은 브라우저에서 확인됩니다.)</p>";
    h += '<div class="tscroll"><table class="atbl"><thead><tr><th style="width:92px">신청일</th><th style="width:96px">성명</th>' +
      "<th>교회·노회</th><th style=\"width:120px\">연락처</th><th style=\"width:96px\">상태</th><th style=\"width:160px\">처리</th></tr></thead><tbody>";
    if (!arr.length) h += '<tr><td colspan="6" class="empty-td">신청한 회원이 없습니다.</td></tr>';
    arr.forEach(function (m) {
      var cls = m.status === "승인" ? "navy" : m.status === "승인대기" ? "gold" : "gray";
      h += "<tr><td>" + U.esc(m.appliedAt || "—") + "</td><td>" + U.esc(m.name) + "</td>" +
        "<td>" + U.esc(m.church) + (m.presby ? " · " + U.esc(m.presby) : "") + (m.demo ? ' <span class="bdg soft">예시</span>' : "") + "</td>" +
        "<td>" + U.esc(m.tel || "—") + "</td><td>" + U.badge(m.status, cls) + "</td>" +
        '<td><div class="acts">' +
        (m.status !== "승인" ? '<button class="mini ok" data-mok="' + m.id + '">승인</button>' : '<button class="mini" data-mhold="' + m.id + '">승인 취소</button>') +
        (m.status !== "반려" ? '<button class="mini warn" data-mrj="' + m.id + '">반려</button>' : "") +
        (m.demo ? "" : '<button class="mini warn" data-mdel="' + m.id + '">삭제</button>') +
        "</div></td></tr>";
    });
    h += "</tbody></table></div>";
    h += '<div class="anote">확인용 계정의 아이디는 <b>Church</b>이며, 비밀번호는 담당자(교회정보팀 010-9971-5004)에게 확인해 주세요. 실제 운영에서는 총회 확인이나 휴대폰 인증으로 바뀝니다.</div>';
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
    h += '<div class="arow"><span class="anote">확인용 사이트를 처음 상태로 되돌리면 등록한 글·회원·공지가 모두 지워집니다.</span>' +
      '<button class="btn btn-line save" data-act="resetall">처음 상태로 되돌리기</button></div>';
    h += "</div></div>";
    return h;
  }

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
        S.approve(a[0], a[1]); render();
      });
    });
    host.querySelectorAll("[data-rj]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-rj").split("|");
        S.reject(a[0], a[1]); render();
      });
    });
    host.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!confirm("이 게시글을 삭제할까요?")) return;
        S.remove(state.board, b.getAttribute("data-del"));
        render();
      });
    });
    host.querySelectorAll("[data-st]").forEach(function (s) {
      s.addEventListener("change", function () {
        S.update(state.board, s.getAttribute("data-st"), { status: s.value, approved: s.value !== "반려" });
        render();
      });
    });
    host.querySelectorAll("[data-mok]").forEach(function (b) {
      b.addEventListener("click", function () { S.setMemberStatus(b.getAttribute("data-mok"), "승인"); render(); });
    });
    host.querySelectorAll("[data-mhold]").forEach(function (b) {
      b.addEventListener("click", function () { S.setMemberStatus(b.getAttribute("data-mhold"), "승인대기"); render(); });
    });
    host.querySelectorAll("[data-mrj]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!confirm("이 가입 신청을 반려할까요?")) return;
        S.setMemberStatus(b.getAttribute("data-mrj"), "반려"); render();
      });
    });
    host.querySelectorAll("[data-mdel]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!confirm("이 회원을 삭제할까요?")) return;
        S.removeMember(b.getAttribute("data-mdel")); render();
      });
    });
    host.querySelectorAll("[data-ntOn]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-ntOn");
        var cur = S.notices().filter(function (n) { return n.id === id; })[0];
        S.updateNotice(id, { on: !cur.on }); render();
      });
    });
    host.querySelectorAll("[data-ntDel]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!confirm("이 공지를 삭제할까요?")) return;
        S.removeNotice(b.getAttribute("data-ntDel")); render();
      });
    });
    var acts = host.querySelectorAll("[data-act]");
    acts.forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-act");
        if (a === "addnotice") {
          var t = document.getElementById("nt_title").value.trim();
          var bd = document.getElementById("nt_body").value.trim();
          if (!t || !bd) { alert("공지 제목과 내용을 적어 주세요."); return; }
          S.addNotice({ title: t, body: bd, target: document.getElementById("nt_target").value, pinned: false });
          render();
        }
        if (a === "savenotice") {
          host.querySelectorAll("[data-ntT]").forEach(function (inp) {
            S.updateNotice(inp.getAttribute("data-ntT"), { title: inp.value.trim() });
          });
          host.querySelectorAll("[data-ntG]").forEach(function (sel) {
            S.updateNotice(sel.getAttribute("data-ntG"), { target: sel.value });
          });
          render();
        }
        if (a === "savemou") {
          host.querySelectorAll("[data-mF]").forEach(function (inp) {
            var a2 = inp.getAttribute("data-mF").split("|");
            var patch = {}; patch[a2[1]] = inp.value.trim();
            S.update("mou", a2[0], patch);
          });
          alert("저장했습니다.");
          render();
        }
        if (a === "savesettings") {
          S.setSettings({ approvalOn: document.getElementById("set_approval").value === "1" });
          alert("저장했습니다.");
          render();
        }
        if (a === "resetall") {
          if (!confirm("처음 상태로 되돌릴까요? 등록한 글·회원·공지가 모두 지워집니다.")) return;
          S.reset(); location.reload();
        }
      });
    });
  }

  render();
  window.addEventListener("hashchange", function () {
    var h2 = (location.hash || "").replace("#", "");
    if (h2 && state.tab !== h2) { state.tab = h2; render(); }
  });
})();
