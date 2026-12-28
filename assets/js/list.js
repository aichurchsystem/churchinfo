/* 게시판 목록 화면 */
(function () {
  "use strict";
  var U = window.CIUI, S = U.Store;
  var root = document.getElementById("board");
  if (!root) return;
  var key = root.getAttribute("data-board");
  var B = window.CI.boards[key];
  if (!B) return;
  var PAGE = 6;
  var state = { page: 1, div: "", region: "", presby: "", q: "" };

  /* 2026-12-28 목사님 지시: 7개 게시판 목록·상세·글쓰기 모두 로그인해야 열립니다(등급 무관).
     · 비로그인 → 목록을 그리지 않고 「홈페이지 로그인을 하셔야 됩니다」 안내(로그인·회원가입 버튼).
     · 결혼정보(family)는 관리자가 1등급을 부여한 회원만 열립니다. 2등급 회원에게는 등급 안내를 보입니다. */

  var noticeTextAll = {
    ministry: "아래 글 중 ‘예시’ 표시가 있는 글은 화면 확인용이며 실제 등록 자료가 아닙니다.",
    church: "아래 글 중 ‘예시’ 표시가 있는 글은 화면 확인용이며 실제 등록 자료가 아닙니다.",
    local: "아래 글 중 ‘예시’ 표시가 있는 글은 화면 확인용이며 실제 판매 정보가 아닙니다.",
    family: "아래 글 중 ‘예시’ 표시가 있는 글은 검토용이며 실제 지원사업이 아닙니다."
  }[B.group] || "아래 글 중 ‘예시’ 표시가 있는 글은 실제 등록 자료가 아닙니다.";
  var noticeText = "";

  function hasExample() {
    return S.posts(key, { all: true }).some(function (p) { return p.example || p.demo; });
  }

  function listFile(b) {
    return {
      recruit: "recruit.html", support: "support.html", building: "building.html",
      market: "market.html", mou: "mou.html", local: "local.html", family: "family.html"
    }[b] || "index.html";
  }

  function toolbar() {
    var h = '<div class="toolbar">';
    B.filters.forEach(function (f) {
      h += '<div class="sel"><label class="sr" for="flt_' + B.key + "_" + f.key + '">' + f.label + "</label>" +
        '<select id="flt_' + B.key + "_" + f.key + '" data-f="' + f.key + '">';
      f.opts.forEach(function (o, i) {
        h += '<option value="' + (i === 0 ? "" : U.esc(o)) + '">' + U.esc(o) + "</option>";
      });
      h += "</select></div>";
    });
    h += '<div class="srch"><span class="mag"></span><input type="search" data-f="q" placeholder="검색어를 입력하세요" aria-label="검색어"><button type="button" data-act="search">검색</button></div>';
    h += '<span class="div"></span>';
    if (B.adminOnly) {
      h += '<span class="sp"></span><a class="btn btn-navy" href="admin.html#mou">기업 정보 관리</a>';
    } else {
      var cls = B.key === "local" ? "btn-navy" : (B.group === "family" ? "btn-navy" : "btn-yellow");
      /* 2026-12-28: 결혼정보 ‘등록’은 1등급 회원만 — 2등급이면 write.html 에서 등급 안내로 막습니다. */
      var wHref = B.key === "family" ? famWriteHref() : "write.html?b=" + B.key;
      h += '<span class="sp"></span><a class="btn ' + cls + '" href="' + wHref + '">' + B.writeLabel + "</a>";
    }
    h += "</div>";
    return h;
  }

  function headBlock() {
    noticeText = hasExample() ? noticeTextAll : "";
    if (B.key === "family") {
      var famNote = "결혼정보 게시판은 관리자가 1등급을 부여한 회원만 보실 수 있습니다. 1등급 회원은 글을 등록하실 수 있으며, 등록한 글은 관리자 확인 후 게시됩니다.";
      return '<div class="listhead fam"><div><h2><span class="bar"></span>결혼정보 게시판</h2></div>' +
        '<p class="notice-line"><i class="ii">i</i>' + famNote + "</p></div>" + toolbar();
    }
    if (B.key === "local" || B.key === "mou" || B.key === "building") {
      var sub = B.subheading || B.heading;
      var h2 = B.key === "mou" ? "MOU 기업 안내" : (B.key === "building" ? "교회건물 안내" : B.heading);
      var nt = B.key === "mou" ? "화면 구성 예시 · 기업명과 연결 주소는 예시 자료입니다." : noticeText;
      return '<div class="listhead"><div><h2>' + h2 + "</h2><p>" + sub + "</p></div>" +
        (nt ? '<p class="notice-line"><i class="ii">i</i>' + nt + "</p>" : "") + "</div>" + toolbar();
    }
    return toolbar() + (noticeText ? '<p class="notice-line"><i class="ii">i</i>' + noticeText + "</p>" : "");
  }

  function noticeStrip() {
    var ns = S.noticesFor(B.key === "family" ? "family" : null).slice(0, 2);
    ns = ns.filter(function (n) { return n.target === "all" || n.target === B.key; });
    if (B.group === "family" && B.key !== "family") return "";
    if (!ns.length) return "";
    var h = '<div class="nstrip"><span class="ntag">공지</span><ul>';
    ns.forEach(function (n, i) {
      h += '<li class="' + (i === 0 ? "on" : "") + '"><button type="button" class="nt" data-n="' + n.id + '">' +
        (i ? '<span class="ndot">·</span>' : "") + U.esc(n.title) + '</button><span class="nd">' + U.esc(n.date) + "</span>" +
        '<div class="nb" hidden>' + U.nl2br(n.body) + "</div></li>";
    });
    h += "</ul></div>";
    return h;
  }

  function rowHtml(p) {
    var h = "<tr>";
    B.cols.forEach(function (c) {
      var v = p[c.k];
      if (c.c === "no") h += '<td class="no">' + U.esc(v) + "</td>";
      else if (c.k === "etc") h += '<td class="etc" data-l="' + c.l + '">' + U.esc(p.etc) + "</td>";
      else if (c.c === "ti") h += '<td class="ti" data-l="' + c.l + '"><a href="item.html?b=' + B.key + "&no=" + p.no + '">' + U.esc(p.title) + "</a></td>";
      else if (c.c === "dt") h += '<td class="dt" data-l="' + c.l + '">' + U.esc(v || "—") + "</td>";
      else if (c.c === "st") h += '<td class="st">' + (v ? U.badge(v, (B.badge || {})[v] || "soft") : "") + "</td>";
      else if (c.c === "link") {
        var href = (p.link && p.link !== "#") ? p.link : "";
        h += '<td class="link">' + (href
          ? '<a class="btn btn-line sm" href="' + U.esc(href) + '" target="_blank" rel="noopener noreferrer">기업 홈페이지 ↗</a>'
          : '<span class="tbd">주소 미정</span>') + "</td>";
      }
      else if (c.c === "ask") h += '<td class="ask"><a class="btn btn-line sm" href="item.html?b=' + B.key + "&no=" + p.no + '">상세보기</a></td>';
      else h += '<td class="' + (c.k === "title" ? "ti" : "") + '" data-l="' + c.l + '">' + U.esc(v || (c.k === "area" || c.k === "region" ? "미정" : "")) + "</td>";
    });
    h += "</tr>";
    return h;
  }

  function filtered() {
    return S.posts(key).filter(function (p) {
      if (state.div && p.div !== state.div) return false;
      if (state.region && p.region !== state.region) return false;
      if (state.presby && p.presby !== state.presby) return false;
      if (state.q) {
        var hay = [p.title, p.div, p.region, p.presby, p.etc, p.church, p.item, p.name].join(" ").toLowerCase();
        if (hay.indexOf(state.q.toLowerCase()) < 0) return false;
      }
      return true;
    });
  }


  /* ── 결혼정보 전용 한 줄 목록 (2026-12-19) ── */
  function famMaskName(v) {
    var n = String(v || "").trim();
    if (!n) return "○○○";
    return n.charAt(0) + "○○";
  }
  function famYear(v) {
    var m = String(v || "").match(/\d{4}/);
    return m ? m[0] + "년생" : "";
  }
  function famNorm(p) {
    return {
      no: p.no, photo: p.photoData || p.photo || "", sex: p.gender || p.sex || "",
      name: p.writer || p.name || "", birth: famYear(p.birth),
      region: p.addr || p.region || "", mar: p.marital || "",
      target: p.target || "배우자", state: p.state || "배우자 구함",
      head: p.etc || p.spouse || p.head || "", story: p.intro || p.story || "",
      hk: U.famHideKey(p.no, !!p.sample)
    };
  }
  function famItems() {
    var list = S.posts("family");
    if (list.length) {
      return list.map(famNorm).filter(function (p) {
        if (state.q) {
          var hay = [p.name, p.region, p.mar, p.head, p.story].join(" ").toLowerCase();
          if (hay.indexOf(state.q.toLowerCase()) < 0) return false;
        }
        if (state.div && p.mar !== state.div) return false;
        if (state.region && p.region !== state.region) return false;
        return true;
      });
    }
    /* 서버에 글이 없을 때는 화면 확인용 예시 글(CI.boards.family.rows)을 같은 모양으로 바꿔 씁니다. */
    return ((window.CI && CI.boards.family && CI.boards.family.rows) || []).map(famNorm);
  }
  function famStClass(v) {
    if (v === "완료") return "s3";
    if (v === "데이트 중" || v === "대화 중") return "s2";
    return "s1";
  }
  /* 2026-12-28: 결혼정보 상세·등록은 관리자가 1등급을 부여한 회원만(목록 자체도 1등급만 보입니다). */
  function famDetailHref(no) {
    var url = "item.html?b=family&no=" + encodeURIComponent(no);
    var ok = false;
    try { ok = !!(S && S.isFamilyAllowed && S.isFamilyAllowed()); } catch (e) { ok = false; }
    return ok ? url : "family.html";
  }
  function famWriteHref() {
    var url = "write.html?b=family";
    var ok = false;
    try { ok = !!(S && S.canFamilyWrite && S.canFamilyWrite()); } catch (e) { ok = false; }
    return ok ? url : url; /* 2등급이면 write.html 이 등급 안내로 막습니다 */
  }

  function famRowHtml(p) {
    var H = function (k) { return U.famIsHidden(p.hk, k); };
    var tg = p.target === "선교사" ? "tg2" : "tg";
    var w = p.sex === "여" ? " w" : "";
    var img = (p.photo && !H("photo"))
      ? '<img src="' + U.esc(p.photo) + '" alt="' + U.esc(famMaskName(p.name)) + ' 등록 사진" loading="lazy">'
      : "";
    return '<div class="fl-row">' +
      '<span class="fl-no">No. ' + U.esc(String(p.no)) + '</span>' +
      '<div class="fl-photo">' + (img || (H("photo") ? '<span style="font-size:11px;color:#9AA3B0">비공개</span>' : "")) + '</div>' +
      '<div class="fl-sexcell">' + (H("gender") ? "" : '<span class="fl-sex' + w + '">' + U.esc(p.sex || "") + '</span>') + '</div>' +
      '<div class="fl-namebox"><span class="fl-name">' + U.esc(famMaskName(p.name, H("name"))) +
        ((p.birth && !H("birth")) ? ' <small>' + U.esc(p.birth) + '</small>' : '') + '</span>' +
        (p.head ? '<span class="fl-head-txt">' + U.esc(p.head) + '</span>' : '') +
        (p.story ? '<span class="fl-story">' + U.esc(p.story) + '</span>' : '') + '</div>' +
      '<div class="fl-cell">' + (H("region") ? "" : U.esc(p.region || "미정")) + '</div>' +
      '<div class="fl-cell">' + (H("marital") ? "" : U.esc(p.mar || "")) + '</div>' +
      '<div>' + (H("target") ? "" : '<span class="fl-tag ' + tg + '">' + U.esc(p.target || "배우자") + '</span>') + '</div>' +
      '<div>' + (H("state") ? "" : '<span class="fl-tag ' + famStClass(p.state) + '">' + U.esc(p.state || "") + '</span>') + '</div>' +
      '<div class="fl-tel">' + (H("tel") ? "" : "010-○○○○") + '</div>' +
      '<a class="fl-more" href="' + famDetailHref(p.no) + '">상세보기</a>' +
      '</div>';
  }
  function renderFamily() {
    var all = famItems();
    var pages = Math.max(1, Math.ceil(all.length / PAGE));
    if (state.page > pages) state.page = pages;
    var slice = all.slice((state.page - 1) * PAGE, state.page * PAGE);
    var h = headBlock() + noticeStrip();
    h += '<div class="fl-list"><div class="fl-head"><span>번호</span><span>사진</span><span>성별</span>' +
      '<span>이름</span><span>지역</span><span>혼인</span><span>대상</span><span>상태</span>' +
      '<span>연락처</span><span></span></div>';
    if (!slice.length) h += '<p class="fl-note">아직 등록된 글이 없습니다.</p>';
    else slice.forEach(function (p) { h += famRowHtml(p); });
    h += '</div>';
    h += '<p class="fl-note">사진·성별·이름(성)·지역·혼인·대상·상태만 공개되며, 연락처와 상세 내용은 1등급 회원만 볼 수 있습니다. 등록도 1등급 회원만 하실 수 있습니다.</p>';
    h += '<div class="listfoot"><span class="cnt">전체 <b>' + all.length + '</b>건</span>';
    if (pages > 1) {
      h += '<div class="pager">';
      h += state.page === 1 ? '<span class="na">이전</span>' : '<a href="#" data-p="' + (state.page - 1) + '">이전</a>';
      for (var i = 1; i <= pages; i++) {
        h += i === state.page ? '<span class="on">' + i + '</span>' : '<a href="#" data-p="' + i + '">' + i + '</a>';
      }
      h += state.page === pages ? '<span class="na">다음</span>' : '<a href="#" data-p="' + (state.page + 1) + '">다음</a>';
      h += '</div>';
    }
    h += '</div>';
    root.innerHTML = h;
    bind();
  }

  function render() {
    if (B.key === "family") return renderFamily();
    var list = filtered();
    var pages = Math.max(1, Math.ceil(list.length / PAGE));
    if (state.page > pages) state.page = pages;
    var slice = list.slice((state.page - 1) * PAGE, state.page * PAGE);

    var h = headBlock() + noticeStrip();
    h += '<div class="tscroll"><table class="tbl"><colgroup>' + B.cols.map(function (c) { return c.w ? '<col style="width:' + c.w + 'px">' : "<col>"; }).join("") + "</colgroup><thead><tr>";
    B.cols.forEach(function (c) { h += "<th" + (c.w ? ' style="width:' + c.w + 'px"' : "") + ">" + c.l + "</th>"; });
    h += "</tr></thead><tbody>";
    if (!slice.length) {
      h += '<tr class="empty-row"><td colspan="' + B.cols.length + '">등록된 게시글이 없습니다. 검색 조건을 바꾸거나 새 글을 작성해 주세요.</td></tr>';
    } else {
      slice.forEach(function (p) { h += rowHtml(p); });
    }
    h += "</tbody></table></div>";
    if (B.key === "mou") h += '<p class="notice-line" style="margin-top:8px"><i class="ii">i</i>기업 홈페이지는 새 창으로 열립니다.</p>';

    h += '<div class="listfoot"><span class="cnt">전체 <b>' + list.length + "</b>건</span>";
    if (pages > 1) {
      h += '<div class="pager">';
      h += state.page === 1 ? '<span class="na">이전</span>' : '<a href="#" data-p="' + (state.page - 1) + '">이전</a>';
      for (var i = 1; i <= pages; i++) {
        h += i === state.page ? '<span class="on">' + i + "</span>" : '<a href="#" data-p="' + i + '">' + i + "</a>";
      }
      h += state.page === pages ? '<span class="na">다음</span>' : '<a href="#" data-p="' + (state.page + 1) + '">다음</a>';
      h += "</div>";
    }
    h += "</div>";
    root.innerHTML = h;
    bind();
  }

  function bind() {
    root.querySelectorAll("select[data-f]").forEach(function (s) {
      s.addEventListener("change", function () {
        state[s.getAttribute("data-f")] = s.value;
        state.page = 1;
        render();
      });
    });
    var q = root.querySelector('input[data-f="q"]');
    if (q) q.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doSearch(q.value); } });
    var sb = root.querySelector('[data-act="search"]');
    if (sb) sb.addEventListener("click", function () { doSearch(q ? q.value : ""); });
    root.querySelectorAll("[data-p]").forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); state.page = +a.getAttribute("data-p"); render(); });
    });
    root.querySelectorAll(".nt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var li = btn.parentNode, body = li.querySelector(".nb");
        var open = !body.hidden;
        root.querySelectorAll(".nb").forEach(function (x) { x.hidden = true; });
        root.querySelectorAll(".nt").forEach(function (x) { x.setAttribute("aria-expanded", "false"); });
        if (!open) { body.hidden = false; btn.setAttribute("aria-expanded", "true"); }
      });
    });
  }

  function doSearch(v) { state.q = (v || "").trim(); state.page = 1; render(); }

  root.innerHTML = '<p class="notice-line"><i class="ii">i</i>게시판을 불러오는 중입니다…</p>';

  /* ── 잠금 (2026-12-28) ───────────────────────────────────────────
     ▸ 7개 게시판 모두 로그인해야 열립니다(등급 무관, 관리자 포함).
     ▸ 결혼정보(family)는 관리자 또는 1등급 회원만 열립니다. */
  var loadedOnce = false, gateShown = null;
  function blocked() {
    if (!S.isLoggedIn()) return "login";
    if (key === "family" && !S.isFamilyAllowed()) return "family";
    return "";
  }
  function curNext() {
    return (location.pathname.split("/").pop() || listFile(key)) + location.search;
  }
  function renderGate(b) {
    root.innerHTML = b === "family" ? U.familyGateHtml() : U.loginGateHtml(curNext());
  }
  function refresh() {
    var b = blocked();
    if (b) { gateShown = b; renderGate(b); return; }
    var cameFromGate = !!gateShown; gateShown = null;
    if (loadedOnce && !cameFromGate) { render(); return; }
    S.load({ board: key, notices: true }).then(function () { loadedOnce = true; render(); });
  }
  var watchStarted = false;
  function afterBoot() {
    if (!watchStarted) {
      watchStarted = true;
      try { S.watchMember(function () { /* 등급이 바뀌면 S.on(refresh)로 화면이 바뀝니다 */ }); } catch (e) {}
    }
    refresh();
  }
  S.load({}).then(afterBoot, afterBoot);
  S.on(refresh);
  window.addEventListener("storage", function () { refresh(); });
})();
