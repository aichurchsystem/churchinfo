/* 게시글 상세 화면 */
(function () {
  "use strict";
  var U = window.CIUI, S = U.Store;
  var key = U.qs("b") || "recruit";
  var no = U.qs("no");
  var B = window.CI.boards[key];
  var host = document.getElementById("detail");
  if (!B || !host) return;

  function goJoin() {
    location.replace("join.html?next=" + encodeURIComponent("item.html?b=" + key + "&no=" + no));
  }

  function listFile(b) {
    return {
      recruit: "recruit.html", support: "support.html", building: "building.html",
      market: "market.html", mou: "mou.html", local: "local.html", family: "family.html"
    }[b] || "index.html";
  }

  var crumb = document.getElementById("crumb");
  if (crumb) {
    var groupFile = { ministry: "recruit.html", church: "market.html", local: "local.html", family: "family.html" }[B.group] || "index.html";
    var mid = (B.menu === B.name || B.group === "local" || B.group === "family") ? "" :
      '<a href="' + groupFile + '">' + B.menu + '</a><span class="sp">›</span>';
    crumb.innerHTML = '<a href="index.html">홈</a><span class="sp">›</span>' + mid +
      '<a href="' + listFile(B.key) + '">' + B.name + '</a><span class="sp">›</span><b>상세보기</b>';
  }

  var opened = false;
  function startItem() {
    if (opened) return;
    opened = true;
    host.innerHTML = '<div class="sheet"><p class="notice-line" style="margin:0;padding:18px"><i class="ii">i</i>게시글을 불러오는 중입니다…</p></div>';

    S.load({ board: key }).then(function () { return S.getOrFetch(key, no); }).then(function (p) {
      if (!p) {
        var sr = sampleRow();
        if (sr) { renderFamilySample(sr); return; }
        renderMissing(); return;
      }
      render(p);
    }, function () { renderMissing(); });
  }

  /* 승인 전에는 결혼정보 상세가 열리지 않고 ‘관리자 승인 대기’ 안내를 보여 줍니다.
     관리자가 승인하면 다시 로그인하지 않아도 이 글이 바로 열립니다. */
  function waitForApproval() {
    host.innerHTML = '<div class="sheet"><p class="notice-line" style="margin:0;padding:18px"><i class="ii">i</i>회원 승인 상태를 확인하는 중입니다…</p></div>';
    function watch() {
      S.watchMember(function (st) {
        if (st === "승인") startItem();
        else host.innerHTML = '<div class="sheet">' + U.waitingHtml(st) + '</div>';
      });
    }
    S.load({}).then(function () { return S.refreshMember(); }).then(function (st) {
      if (st === "승인") { startItem(); return; }
      host.innerHTML = '<div class="sheet">' + U.waitingHtml(st) + '</div>';
      watch();
    }, function () { host.innerHTML = '<div class="sheet">' + U.waitingHtml(S.memberStatus()) + '</div>'; watch(); });
  }

  /* 결혼정보(잠긴 게시판) 상세 — 회원가입·로그인과 관리자 승인을 확인합니다.
     ▸ 전체 관리자(관리자 화면에서 로그인한 세션 포함)는 승인 절차 없이 바로 엽니다.
     ▸ 승인 전 회원에게는 ‘관리자 승인 대기’ 안내를 보여 주고, 승인되면 자동으로 엽니다. */
  /* 시연·화면 확인용 예시 글(sample)은 회원 승인 없이도 상세를 보여 줍니다. */
  function sampleRow() {
    var rows = (window.CI && CI.boards && CI.boards[key] && CI.boards[key].rows) || [];
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].no) === String(no) && rows[i].sample) return rows[i];
    }
    return null;
  }
  function isSamplePost() { return !!sampleRow(); }
  function sampleToPost(r) {
    var mask = function (n) { n = String(n || ""); return n ? n.charAt(0) + "○○" : "○○○"; };
    return {
      no: r.no, board: key, title: r.etc || "결혼정보 등록글",
      div: r.div, region: r.region, date: r.date, status: "게시", approved: true,
      photoData: r.photo || "", sample: 1,
      entries: [
        { l: "성별", v: r.gender || "" },
        { l: "이름", v: mask(r.writer) + " (" + (r.birth || "") + "년생)" },
        { l: "지역", v: r.region || "" },
        { l: "혼인", v: r.marital || "" },
        { l: "만남 대상", v: r.target || "배우자" },
        { l: "진행 상태", v: r.state || "배우자 구함" },
        { l: "한 줄 소개", v: r.etc || "" },
        { l: "자기소개", v: r.intro || "" },
        { l: "연락처", v: "010-○○○○-○○○○ (관리자 승인 회원에게 공개됩니다)" }
      ]
    };
  }
  /* 2026-12-22 목사님 지시: 목록은 아무나 보되, 상세보기는 예시 글이라도 회원가입·로그인이 있어야 열린다. */
  /* 2026-12-26: 세션에 적힌 ‘승인’이 오래된 값(관리자가 승인을 취소한 뒤)일 수 있으므로
     서버의 회원 문서를 다시 읽어 본 뒤에만 엽니다. 승인 전·미승인이면 승인 대기 안내로 막습니다. */
  function verifyAndOpen() {
    host.innerHTML = '<div class="sheet"><p class="notice-line" style="margin:0;padding:18px"><i class="ii">i</i>회원 승인 상태를 확인하는 중입니다…</p></div>';
    S.load({}).then(function () { return S.refreshMember(); }).then(function (st) {
      if (S.isAdmin() || st === "승인") startItem();
      else waitForApproval();
    }, function () {
      if (S.isAdmin() || S.isApproved()) startItem();
      else waitForApproval();
    });
  }

  if (B.locked) {
    var signedMember = S.auth();
    if (signedMember && (signedMember.admin || S.isAdmin())) { startItem(); return; }
    if (signedMember) { verifyAndOpen(); return; }
    /* 로그인 기록이 없어도 관리자 화면에서 로그인해 둔 관리자 세션일 수 있으므로 연결 상태를 먼저 확인합니다. */
    S.load({}).then(function () {
      if (S.isAdmin()) { startItem(); return; }
      if (S.auth()) verifyAndOpen(); else goJoin();
    }, function () { goJoin(); });
    return;
  }
  startItem();

  /* ── 결혼정보 상세 — 사진을 왼쪽에 크게, 사연은 오른쪽에 (2026-12-19 지시) ── */
  function renderFamilySample(r) {
    document.title = (r.etc || "결혼정보") + " · 백석총회 교회정보팀";
    var mask = function (n) { n = String(n || "").trim(); return n ? n.charAt(0) + "○○" : "○○○"; };
    var tel = "010-○○○○-○○○○";
    var meta = [];
    meta.push('<span><b>' + U.esc(r.gender || "") + '</b></span>');
    meta.push('<span class="sp"></span><span><b>' + U.esc(mask(r.writer)) + '</b> ' + U.esc(String(r.birth || "")) + '년생</span>');
    meta.push('<span class="sp"></span><span>' + U.esc(r.region || "") + '</span>');
    meta.push('<span class="sp"></span><span>' + U.esc(r.marital || "") + '</span>');
    meta.push('<span class="sp"></span><span>' + U.esc(r.target || "배우자") + ' 찾음</span>');
    var rows = [
      ["소속 교회", r.church], ["담임 목사", r.pastor], ["노회", r.presby],
      ["학력", r.edu], ["지역", r.region], ["혼인", r.marital],
      ["만남 대상", r.target || "배우자"], ["진행 상태", r.state]
    ];
    var h = '<div class="sheet detail fd-sheet">';
    h += '<div class="fd">';
    h += '<div class="fd-photo"><img src="' + U.esc(r.photo || "") + '" alt="' + U.esc(mask(r.writer)) + ' 사진">' +
      '<div class="fd-badge">' + U.esc(r.state || "배우자 구함") + '</div></div>';
    h += '<div class="fd-body">';
    h += '<h1 class="fd-title">' + U.esc(r.etc || "결혼정보 등록글") + '</h1>';
    h += '<div class="fd-meta">' + meta.join("") + '</div>';
    h += '<dl class="fd-spec">';
    rows.forEach(function (x) {
      if (!x[1]) return;
      h += '<div><dt>' + U.esc(x[0]) + '</dt><dd>' + U.esc(x[1]) + '</dd></div>';
    });
    h += '</dl>';
    h += '<div class="fd-story"><h3>자기소개</h3><p>' + U.nl2br(U.esc(r.intro || "")) + '</p>';
    if (r.spouse) h += '<h3>배우자 이상형</h3><p>' + U.nl2br(U.esc(r.spouse)) + '</p>';
    h += '</div>';
    h += '<div class="fd-tel"><b>연락처</b> ' + U.esc(tel) + ' <span>관리자 승인을 받은 회원에게만 공개됩니다.</span></div>';
    h += '</div></div>';
    h += '<div class="foot"><a class="btn btn-navy" href="' + listFile(B.key) + '">목록으로</a></div>';
    h += '</div>';
    host.innerHTML = h;
  }

  function renderMissing() {
    document.title = "게시글을 찾을 수 없습니다 · 백석총회 교회정보팀";
    host.innerHTML = '<div class="sheet"><p class="notfound">게시글을 찾을 수 없습니다. 목록에서 다시 선택해 주세요.</p>' +
      '<div class="foot"><a class="btn btn-navy" href="' + listFile(B.key) + '">목록으로</a></div></div>';
  }

  function render(p) {
    document.title = p.title + " · 백석총회 교회정보팀";

    var doc = window.CI.docs[key + ":" + p.no];
    var entries = p.entries || null;
    var heading = p.docHeading || (doc && doc.heading) || (B.unit + " 안내");
    var close = p.docClose || (doc && doc.close) || (B.docClose || "").replace("{div}", p.div || "사역자").replace("{item}", p.title);
    var lead = p.lead || (doc && doc.lead) || "";
    var cap = (doc && doc.cap) || (key === "local" ? "* 표시는 필수 기재 항목입니다. (1~4번은 등록 시 반드시 적어야 합니다.)" : "");

    var isPending = p.approved === false && p.status !== "반려";
    var isExample = p.example && !isPending;
    var stampText = isPending ? ""
      : p.status === "반려" ? "관리자 확인 결과 게시되지 않은 글입니다."
        : isExample ? "화면 확인용 예시 글 · 실제 등록 자료가 아닙니다."
          : "";

    var metaBits = ['<span>글번호 <b>' + p.no + "</b></span>"];
    if (p.div) metaBits.push('<span class="sp"></span><span>' + (key === "building" ? "거래" : key === "local" ? "품목" : key === "mou" ? "분야" : "분류") + ' <b>' + U.esc(p.div) + "</b></span>");
    if (p.presby) metaBits.push('<span class="sp"></span><span>노회 <b>' + U.esc(p.presby) + "</b></span>");
    if (p.region) metaBits.push('<span class="sp"></span><span>지역 <b>' + U.esc(p.region) + "</b></span>");
    metaBits.push('<span class="sp"></span><span>등록일 <b>' + U.esc(p.date || "미정") + "</b></span>");
    if (p.status) metaBits.push('<span class="sp"></span><span>' + U.badge(p.status, (B.badge || {})[p.status] || "soft") + "</span>");

    var h = '<div class="sheet detail">';
    if (isPending) {
      h += '<div class="apprbar"><b>관리자 확인 중입니다.</b> 등록하신 글이 접수되었습니다. 담당자가 확인한 뒤 목록에 게시되며, 게시 전에는 목록에 보이지 않습니다. 확인은 관리자 화면의 ‘게시글 승인’에서 합니다.</div>';
    } else if (p.status === "반려") {
      h += '<div class="apprbar no"><b>게시되지 않았습니다.</b> 담당자 확인 결과 이 글은 게시되지 않았습니다. 내용을 고쳐 다시 등록하시려면 아래 ‘수정’을 눌러 주세요.</div>';
    }
    h += '<div class="head"><h1>' + U.esc(p.title) + "</h1>";
    h += '<div class="meta">' + metaBits.join("") + "</div>";
    if (stampText) h += '<span class="stamp">' + stampText + "</span>";
    h += "</div>";

    h += '<div class="doc">';
    h += "<h2>" + U.esc(heading) + "</h2>";
    if (cap) h += '<p class="cap">' + U.esc(cap) + "</p>";
    if (lead) h += '<p class="lead">' + U.esc(lead) + "</p>";

    var fields = entries || (doc && doc.fields) || null;
    if (fields && fields.length) {
      h += '<table class="spec"><tbody>';
      fields.forEach(function (f) {
        h += '<tr' + (f.req ? ' class="req"' : "") + '><th scope="row">' + U.esc(f.l) + (f.req ? " <em>*</em>" : "") + "</th>";
        h += "<td>" + (f.v ? U.nl2br(f.v) : '<span class="mm">미정</span>') + "</td></tr>";
      });
      h += "</tbody></table>";
    } else {
      var req = B.docRequired || [];
      h += '<table class="spec"><tbody>';
      B.docFields.forEach(function (f, i) {
        h += '<tr' + (req.indexOf(i) >= 0 ? ' class="req"' : "") + "><th scope=\"row\">" + U.esc(f) + (req.indexOf(i) >= 0 ? " <em>*</em>" : "") +
          '</th><td><span class="mm">미정</span></td></tr>';
      });
      h += "</tbody></table>";
    }

    if (p.photoData) {
      h += '<div class="photo"><img src="' + p.photoData + '" alt="' + U.esc(p.title) + ' 사진"><div class="capx">등록한 사진입니다.</div></div>';
    } else if (doc && doc.photo) {
      h += '<div class="photo"><img src="' + doc.photo.src + '" alt=""><div class="capx">' + U.esc(doc.photo.cap || "") + "</div></div>";
    }
    var note = p.note || (doc && doc.note);
    if (note) h += '<div class="note">' + U.esc(note) + "</div>";
    if (doc && doc.cta) {
      h += '<div class="cta"><a class="btn btn-navy" href="' + U.esc(p.link || doc.cta.href) + '" target="_blank" rel="noopener noreferrer">' + U.esc(doc.cta.label) + "</a></div>";
    } else if (key === "mou" && p.link) {
      h += '<div class="cta"><a class="btn btn-navy" href="' + U.esc(p.link) + '" target="_blank" rel="noopener noreferrer">기업 홈페이지 열기 ↗</a></div>';
    }
    h += '<p class="close">' + U.nl2br(close) + "</p>";
    h += "</div>";

    var files = [];
    if (p.fileName) files = [p.fileName];
    else if (doc && doc.files) files = doc.files;
    if (files.length) {
      h += '<div class="files"><b>첨부파일:</b>';
      files.forEach(function (f, i) {
        h += (i ? '<span class="fs">·</span>' : "") + '<span class="fname">' + U.esc(f) + "</span>";
      });
      h += '<span class="fx">(파일 내용은 서버에 저장되지 않습니다. 원본은 작성자에게 문의해 주세요.)</span></div>';
    } else {
      h += '<div class="files"><b>첨부파일:</b><span class="fx">등록된 첨부파일이 없습니다.</span></div>';
    }

    h += '<div class="foot"><a class="btn btn-navy" href="' + listFile(B.key) + '">목록으로</a>';
    if (!p.sample) {
      h += '<a class="btn btn-line sm" href="#" id="editBtn">수정</a>' +
        '<button class="btn btn-line sm" type="button" id="delBtn">삭제</button>';
    }
    h += "</div>";
    h += "</div>";
    host.innerHTML = h;

    /* 수정·삭제 — 등록할 때 정한 비밀번호가 있으면 확인합니다. */
    function askPw(action) {
      if (!p.pwHash) return Promise.resolve(true);
      var v = prompt("글을 " + action + "하려면 등록할 때 정한 비밀번호를 입력해 주세요.");
      if (v === null) return Promise.resolve(false);
      return S.checkPw(v, p.pwHash).then(function (ok) {
        if (!ok) alert("비밀번호가 맞지 않습니다.");
        return ok;
      });
    }

    var edit = document.getElementById("editBtn");
    if (edit) edit.addEventListener("click", function (e) {
      e.preventDefault();
      askPw("수정").then(function (ok) {
        if (!ok) return;
        sessionStorage.setItem("ci_edit_ok", key + ":" + p.no);
        location.href = "write.html?b=" + key + "&no=" + p.no;
      });
    });

    var del = document.getElementById("delBtn");
    if (del) del.addEventListener("click", function () {
      if (!confirm("이 게시글을 삭제할까요? 삭제한 글은 되돌릴 수 없습니다.")) return;
      askPw("삭제").then(function (ok) {
        if (!ok) return;
        del.disabled = true;
        del.textContent = "삭제 중…";
        S.remove(key, p.no).then(function () {
          location.href = listFile(B.key);
        }, function (e) {
          del.disabled = false;
          del.textContent = "삭제";
          alert("삭제하지 못했습니다. " + (e && e.code === "permission-denied" ? "작성한 기기에서만 삭제할 수 있습니다." : "잠시 뒤 다시 시도해 주세요."));
        });
      });
    });
  }
})();
