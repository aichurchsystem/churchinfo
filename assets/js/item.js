/* 게시글 상세 화면 */
(function () {
  "use strict";
  var U = window.CIUI, S = U.Store;
  var key = U.qs("b") || "recruit";
  var no = U.qs("no");
  var B = window.CI.boards[key];
  var host = document.getElementById("detail");
  if (!B || !host) return;

  /* 비로그인 상세는 잠금 안내 화면으로 보냅니다(2026-12-28: 안내 + 로그인·회원가입 버튼). */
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

  /* 시연·화면 확인용 예시 글(sample) — 2026-12-28부터는 1등급 회원·관리자만 열립니다. */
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
        { l: "연락처", v: "010-○○○○-○○○○ (1등급 회원에게 공개됩니다)" }
      ]
    };
  }
  /* ── 상세 잠금 (2026-12-28) ───────────────────────────────────────
     ▸ 7개 게시판 상세 모두 로그인해야 열립니다(등급 무관).
     ▸ 비로그인 → 「홈페이지 로그인을 하셔야 됩니다」 안내 + 로그인·회원가입 버튼.
     ▸ 결혼정보(family)는 관리자 또는 1등급 회원만 — 2등급에게는 등급 안내.
     ▸ 관리자가 1등급을 부여하면 다시 로그인하지 않아도 이 화면이 바로 열립니다. */
  function blocked() {
    if (!S.isLoggedIn()) return "login";
    if (key === "family" && !S.isFamilyAllowed()) return "family";
    return "";
  }
  function curNext() {
    return (location.pathname.split("/").pop() || "item.html") + location.search;
  }
  function begin() {
    var b = blocked();
    if (b) {
      host.innerHTML = '<div class="sheet">' + (b === "family" ? U.familyGateHtml() : U.loginGateHtml(curNext())) + '</div>';
      return;
    }
    startItem();
  }
  var watchStarted = false;
  function afterBoot() {
    if (!watchStarted) { watchStarted = true; try { S.watchMember(function () { begin(); }); } catch (e) {} }
    begin();
  }
  S.load({}).then(afterBoot, afterBoot);
  S.on(begin);


  /* ── 관리자 노출 설정 (2026-12-28 목사님 지시) — 결혼정보 사람마다 항목별 노출/숨김 ── */
  function famAdminPanel(hk) {
    var h = '<div class="fam-admin" style="margin:18px 0 0;padding:14px 16px;border:1px solid #C9D8EA;border-radius:8px;background:#F6FAFF">';
    h += '<div style="font-weight:700;color:#1B3B66;font-size:16px">관리자 노출 설정</div>';
    h += '<div style="font-size:13px;color:#6C7C92;margin:4px 0 10px;line-height:1.5">체크한 항목은 사이트에 보이고, 체크를 풀면 그 항목이 숨겨집니다. 바꾸면 바로 저장됩니다.</div>';
    h += '<div style="display:flex;flex-wrap:wrap;gap:6px">';
    U.FAM_FIELDS.forEach(function (f) {
      var on = !U.famIsHidden(hk, f.k);
      h += '<label style="display:inline-flex;align-items:center;gap:5px;border:1px solid ' + (on ? '#BBD4EE' : '#D9DDE2') + ';border-radius:999px;padding:5px 11px;font-size:14px;cursor:pointer;background:' + (on ? '#EAF2FC' : '#F2F2F2') + ';color:' + (on ? '#1B3B66' : '#8A93A0') + '">' +
        '<input type="checkbox" class="fam-hide-cb" data-k="' + f.k + '"' + (on ? ' checked' : '') + ' style="margin:0">' + f.l + '</label>';
    });
    h += '</div></div>';
    return h;
  }
  function bindFamAdmin(hk, redraw) {
    host.querySelectorAll(".fam-hide-cb").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var k = cb.getAttribute("data-k");
        cb.disabled = true;
        U.famSaveHide(hk, k, !cb.checked).then(function () { redraw(); }, function () {
          cb.disabled = false; cb.checked = !cb.checked;
          alert("노출 설정을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
        });
      });
    });
  }
  var FAM_ENTRY_KEY = {
    "분류": "div", "구분": "marital", "성별": "gender", "이름": "name", "생년월일": "birth",
    "학력": "edu", "연락처": "tel", "주소": "region", "소속 교회": "church",
    "담임 목사 이름": "pastor", "담임 목사": "pastor", "노회": "presby",
    "배우자 이상형": "spouse", "내용": "intro", "기타": "etc"
  };

  /* ── 결혼정보 상세 — 사진을 왼쪽에 크게, 사연은 오른쪽에 (2026-12-19 지시) ── */
  function renderFamilySample(r) {
    document.title = (r.etc || "결혼정보") + " · 백석총회 교회정보팀";
    var hk = U.famHideKey(r.no, true);
    var H = function (k) { return U.famIsHidden(hk, k); };
    var nm = U.famMaskName(r.writer, H("name"));
    var tel = "010-○○○○-○○○○";
    var meta = [];
    if (r.gender && !H("gender")) meta.push('<span><b>' + U.esc(r.gender) + '</b></span>');
    if (!H("name") || (!H("birth") && r.birth)) {
      var nb = (H("name") ? "" : '<b>' + U.esc(nm) + '</b>') +
        (H("name") || H("birth") ? "" : " ") + (H("birth") ? "" : U.esc(String(r.birth || "")) + "년생");
      meta.push((meta.length ? '<span class="sp"></span>' : "") + '<span>' + nb + '</span>');
    }
    if (r.region && !H("region")) meta.push('<span class="sp"></span><span>' + U.esc(r.region) + '</span>');
    if (r.marital && !H("marital")) meta.push('<span class="sp"></span><span>' + U.esc(r.marital) + '</span>');
    if (!H("target")) meta.push('<span class="sp"></span><span>' + U.esc(r.target || "배우자") + ' 찾음</span>');
    var rows = [
      ["church", "소속 교회", r.church], ["pastor", "담임 목사", r.pastor], ["presby", "노회", r.presby],
      ["edu", "학력", r.edu], ["region", "지역", r.region], ["marital", "혼인", r.marital],
      ["target", "만남 대상", r.target || "배우자"], ["state", "진행 상태", r.state]
    ];
    var h = '<div class="sheet detail fd-sheet">';
    h += '<div class="fd">';
    if (!H("photo")) {
      h += '<div class="fd-photo"><img src="' + U.esc(r.photo || "") + '" alt="' + U.esc(nm) + ' 사진">' +
        (H("state") ? "" : '<div class="fd-badge">' + U.esc(r.state || "배우자 구함") + '</div>') + '</div>';
    } else {
      h += '<div class="fd-photo" style="display:flex;align-items:center;justify-content:center;background:#F1EDE3;color:#8A877C;font-size:15px">사진 비공개</div>';
    }
    h += '<div class="fd-body">';
    h += '<h1 class="fd-title">' + U.esc(r.etc || "결혼정보 등록글") + '</h1>';
    if (meta.length) h += '<div class="fd-meta">' + meta.join("") + '</div>';
    var spec = rows.filter(function (x) { return x[2] && !H(x[0]); });
    if (spec.length) {
      h += '<dl class="fd-spec">';
      spec.forEach(function (x) {
        h += '<div><dt>' + U.esc(x[1]) + '</dt><dd>' + U.esc(x[2]) + '</dd></div>';
      });
      h += '</dl>';
    }
    h += '<div class="fd-story">';
    if (!H("intro")) h += '<h3>자기소개</h3><p>' + U.nl2br(U.esc(r.intro || "")) + '</p>';
    if (r.spouse && !H("spouse")) h += '<h3>배우자 이상형</h3><p>' + U.nl2br(U.esc(r.spouse)) + '</p>';
    h += '</div>';
    if (!H("tel")) h += '<div class="fd-tel"><b>연락처</b> ' + U.esc(tel) + ' <span>1등급 회원에게만 공개됩니다.</span></div>';
    h += '</div></div>';
    if (S.isAdmin()) h += famAdminPanel(hk);
    h += '<div class="foot"><a class="btn btn-navy" href="' + listFile(B.key) + '">목록으로</a></div>';
    h += '</div>';
    host.innerHTML = h;
    bindFamAdmin(hk, function () { renderFamilySample(r); });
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
    /* 결혼정보 — 관리자 노출 설정(2026-12-28): 항목별 숨김 */
    var isFam = key === "family";
    var fhk = isFam ? U.famHideKey(p.no, false) : "";
    var FH = function (k) { return isFam && U.famIsHidden(fhk, k); };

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
        var fv = f.v;
        if (isFam) {
          var fk = FAM_ENTRY_KEY[f.l];
          if (fk && FH(fk)) return;
          if (f.l === "이름") fv = U.famMaskName(fv);
        }
        h += '<tr' + (f.req ? ' class="req"' : "") + '><th scope="row">' + U.esc(f.l) + (f.req ? " <em>*</em>" : "") + "</th>";
        h += "<td>" + (fv ? U.nl2br(fv) : '<span class="mm">미정</span>') + "</td></tr>";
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

    if (p.photoData && !FH("photo")) {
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

    if (isFam && S.isAdmin()) h += famAdminPanel(fhk);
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

    if (isFam && S.isAdmin()) bindFamAdmin(fhk, function () { render(p); });
  }
})();
