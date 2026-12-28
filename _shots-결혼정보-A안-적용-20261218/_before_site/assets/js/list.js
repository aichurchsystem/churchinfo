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

  /* 결혼정보 목록은 누구나 볼 수 있습니다 (제목·분류·등록일만; 본문·연락처는 목록에 나오지 않음).
     상세(item.html?b=family)를 열 때 회원가입·로그인과 관리자 승인을 확인합니다. */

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
      /* 결혼정보 ‘등록’은 비회원을 포함해 누구나 누를 수 있습니다(등록한 글은 관리자 확인 후 게시). */
      h += '<span class="sp"></span><a class="btn ' + cls + '" href="write.html?b=' + B.key + '">' + B.writeLabel + "</a>";
    }
    h += "</div>";
    return h;
  }

  function headBlock() {
    noticeText = hasExample() ? noticeTextAll : "";
    if (B.key === "family") {
      var famNote = "목록은 누구나 보실 수 있습니다. 글 제목을 누르면 상세로 이어지며, 상세 열람은 회원가입·로그인 후 관리자 승인을 받으신 회원에게 열립니다. 등록은 누구나 하실 수 있고, 등록한 글은 관리자 확인 후 게시됩니다.";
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

  function render() {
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
  var loadedOnce = false;
  S.load({ board: key, notices: true }).then(function () { loadedOnce = true; render(); });
  S.on(function () { if (loadedOnce) render(); });
  window.addEventListener("storage", function () { render(); });
})();
