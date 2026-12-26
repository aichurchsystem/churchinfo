/* 글쓰기·수정 화면 */
(function () {
  "use strict";
  var U = window.CIUI, S = U.Store;
  var key = U.qs("b") || "recruit";
  var no = U.qs("no") || "";
  var B = window.CI.boards[key];
  var host = document.getElementById("form");
  if (!B || !host) return;

  /* 2026-12-18 확정 → 2026-12-26 지시로 변경: 결혼정보 ‘등록’은 관리자가 승인한 회원만.
     ▸ 비로그인 → join.html?next=write.html?b=family
     ▸ 로그인했으나 승인 전·반려 → ‘관리자 승인 후 등록하실 수 있습니다’ 안내
     ▸ 전체 관리자·마스터 열쇠로 들어온 관리자는 그대로 통과. 다른 게시판은 예전처럼 누구나. */
  var editing = !!no;
  var opened = false;
  var familyGate = (B.key === "family" && !editing);

  function goJoin() {
    location.replace("join.html?next=" + encodeURIComponent("write.html?b=" + key));
  }
  function showWait(st) {
    host.innerHTML = U.waitingHtml(st, "관리자 승인 후 등록하실 수 있습니다");
    S.watchMember(function (st2) { if (st2 === "승인") { opened = false; startWrite(); } });
  }
  function gateApproved(cb) {
    host.innerHTML = '<p class="notice-line" style="margin:0;padding:18px"><i class="ii">i</i>회원 승인 상태를 확인하는 중입니다…</p>';
    S.load({}).then(function () { return S.refreshMember(); }).then(function (st) {
      if (S.isAdmin() || st === "승인") cb(); else showWait(st);
    }, function () {
      if (S.isAdmin() || S.isApproved()) cb(); else showWait(S.memberStatus());
    });
  }

  function startWrite() {
    if (opened) return;
    opened = true;
    host.innerHTML = '<p class="notice-line" style="margin:0;padding:18px"><i class="ii">i</i>불러오는 중입니다…</p>';

    S.load({ board: key }).then(function () { return editing ? S.getOrFetch(key, no) : null; }).then(function (post) {
      if (editing && !post) {
        host.innerHTML = '<p class="notfound">수정할 글을 찾을 수 없습니다. 목록에서 다시 선택해 주세요.</p>';
        return;
      }
      /* 수정 권한 — 상세 화면에서 비밀번호를 확인한 경우에만 들어옵니다. */
      if (editing && post.pwHash && sessionStorage.getItem("ci_edit_ok") !== key + ":" + no) {
        location.replace("item.html?b=" + key + "&no=" + no);
        return;
      }
      sessionStorage.removeItem("ci_edit_ok");
      start(post);
    }, function () {
      host.innerHTML = '<p class="notfound">글을 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.</p>';
    });
  }

  if (familyGate) {
    var fa = S.auth();
    if (fa && (fa.admin || S.isAdmin())) startWrite();
    else if (fa) gateApproved(startWrite);
    else S.load({}).then(function () {
      if (S.isAdmin()) startWrite();
      else if (S.auth()) gateApproved(startWrite);
      else goJoin();
    }, function () { goJoin(); });
  } else {
    startWrite();
  }

  function start(post) {
    function listFile(b) {
      return {
        recruit: "recruit.html", support: "support.html", building: "building.html",
        market: "market.html", mou: "mou.html", local: "local.html", family: "family.html"
      }[b] || "index.html";
    }

    var familyWrite = B.key === "family" && !editing;
    var titleText = editing ? "게시글 수정" : (familyWrite ? "결혼정보 등록" : B.writeLabel.replace(" 글쓰기", "").replace(" 등록", "") + " 글쓰기");
    var crumb = document.getElementById("crumb");
    if (crumb) {
      crumb.innerHTML = '<a href="index.html">홈</a><span class="sp">›</span>' +
        '<a href="' + listFile(B.key) + '">' + B.name + '</a><span class="sp">›</span><b>' + (editing ? "수정" : (familyWrite ? "등록" : "글쓰기")) + "</b>";
    }
    document.title = (editing ? "글 수정" : (familyWrite ? "결혼정보 등록" : B.writeLabel)) + " · 백석총회 교회정보팀";
    var pt = document.getElementById("pageTitle");
    if (pt) pt.textContent = titleText;
    var pl = document.getElementById("pageLead");
    if (pl) pl.textContent = editing
      ? "작성한 내용을 고친 뒤 저장해 주세요. 고친 글은 다시 관리자 확인을 거쳐 게시됩니다."
      : (familyWrite
        ? "관리자 승인을 받은 회원만 등록하실 수 있습니다. 아래 항목을 적어 등록해 주시면 관리자 확인 후 게시됩니다. 이름·연락처·사진 등 개인 정보는 목록에 보이지 않고, 승인된 회원만 상세에서 볼 수 있습니다."
        : "한글 문서처럼 제목과 본문을 적고, 필요한 경우 파일을 첨부하는 단순한 형식입니다." + (S.settings().approvalOn ? " 등록한 글은 관리자 확인 후에 게시됩니다." : ""));

    function val(f) {
      if (!post) return "";
      if (post.f != null && post.f[f.k] != null) return post.f[f.k];
      return post[f.k] != null ? post[f.k] : "";
    }

    function fieldHtml(f) {
      var id = "f_" + f.k;
      var v = val(f);
      var h = '<div class="frow"><label for="' + id + '">' + f.l + (f.req ? " <em>*</em>" : "") + '</label><div class="ctl">';
      if (f.type === "select") {
        h += '<select id="' + id + '" name="' + f.k + '"' + (f.req ? " required" : "") + '><option value="">선택해 주세요</option>';
        f.opts.forEach(function (o) { h += '<option' + (v === o ? " selected" : "") + ">" + U.esc(o) + "</option>"; });
        h += "</select>";
      } else if (f.type === "textarea") {
        h += '<textarea id="' + id + '" name="' + f.k + '"' + (f.req ? " required" : "") + ">" + U.esc(v) + "</textarea>";
      } else if (f.type === "file") {
        h += '<label class="filebox" for="' + id + '"><b>사진 선택</b><span id="fname_' + f.k + '">' +
          (post && post.photoData ? "등록된 사진 있음 (새로 고르면 바뀝니다)" : "선택된 사진이 없습니다.") + "</span></label>" +
          '<input type="file" id="' + id + '" name="' + f.k + '" accept="' + U.esc(f.accept || "image/*") + '" style="display:none">' +
          '<span class="thumb" id="thumb_' + f.k + '" hidden><img alt="사진 미리보기"></span>' +
          '<span class="hint">' + U.esc(f.hint || "권장 1,200×900px · 최소 600×600px · 8MB 이하 · 올리면 긴 쪽 900px로 줄여 저장") + "</span>" +
          (f.req ? '<div class="apprbar no" id="err_' + f.k + '" hidden style="margin-top:8px"><b>사진을 꼭 올려 주세요.</b> 사진은 필수입니다. JPG·PNG 1장을 올려 주세요.</div>' : "");
      } else {
        h += '<input type="text" id="' + id + '" name="' + f.k + '" value="' + U.esc(v) + '"' + (f.req ? " required" : "") + (f.ph ? ' placeholder="' + U.esc(f.ph) + '"' : "") + ">";
      }
      if (f.hint && f.type !== "file") h += '<span class="hint">' + f.hint + "</span>";
      h += "</div></div>";
      return h;
    }

    var h = "";
    h += '<div class="sec"><h3><span class="n">1</span>게시글 내용</h3><div class="body">';
    h += '<div class="frow"><label for="f_title">제목 <em>*</em></label><div class="ctl">' +
      '<input type="text" id="f_title" name="title" value="' + U.esc(post ? post.title : "") + '" placeholder="예) ' +
      (key === "local" ? "지역 꿀 판매 안내" : B.name + " " + B.unit + " 안내") + '" required></div></div>';
    B.fields.forEach(function (f) {
      if (f.k === "title") return;
      h += fieldHtml(f);
    });
    h += "</div></div>";

    h += '<div class="sec"><h3><span class="n">2</span>첨부와 등록</h3><div class="body">';
    if (!B.fields.some(function (f) { return f.type === "file"; })) {
      h += '<div class="frow"><label for="f_file">첨부파일</label><div class="ctl">' +
        '<label class="filebox" for="f_file"><b>파일 선택</b><span id="fname_file">' +
        (post && post.fileName ? U.esc(post.fileName) : "선택된 파일이 없습니다.") + "</span></label>" +
        '<input type="file" id="f_file" name="file" style="display:none">' +
        '<span class="hint">한글·PDF·이미지 파일을 첨부할 수 있습니다. 파일 내용은 서버에 저장되지 않고 이름만 기록됩니다.</span></div></div>';
    }
    h += '<div class="frow"><label for="f_pw">비밀번호 ' + (editing && post.pwHash ? "" : "<em>*</em>") + '</label><div class="ctl">' +
      '<input type="password" id="f_pw" value="" placeholder="' + (editing ? "바꿀 때만 입력하세요" : "수정·삭제 시 사용할 비밀번호") + '" autocomplete="new-password">' +
      '<span class="hint">글을 수정하거나 삭제할 때 필요합니다. 숫자·영문 4자 이상.</span></div></div>';
    h += '<div class="frow"><label for="f_status">게시 상태</label><div class="ctl"><select id="f_status">';
    var sts = Object.keys(B.badge || {}).filter(function (s) { return s !== "승인대기" && s !== "반려"; });
    if (!sts.length) sts = ["게시"];
    sts.forEach(function (s) { h += '<option' + (post && post.status === s ? " selected" : "") + ">" + s + "</option>"; });
    h += "</select>" + (editing ? "" : '<span class="hint">관리자 확인 전에는 ‘승인대기’로 접수됩니다.</span>') + "</div></div>";
    h += '<div class="frow"><label>안내 확인</label><div class="ctl"><label class="check"><input type="checkbox" id="f_agree"> 게시되는 내용에 개인정보(연락처 등)가 포함될 수 있음을 확인했습니다.</label>' +
      '<span class="hint">결혼정보 게시판은 회원 승인 후에만 열람할 수 있습니다.</span></div></div>';
    h += "</div></div>";

    h += '<div class="fsubmit"><a class="btn btn-line" href="' + (editing ? "item.html?b=" + key + "&no=" + no : listFile(B.key)) + '">취소</a><span class="sp"></span>' +
      '<span class="hint">* 표시는 필수 항목입니다.</span>' +
      '<button class="btn btn-navy" type="submit" form="writeForm" id="submitBtn">' + (editing ? "수정 저장" : "등록하기") + "</button></div>";

    host.innerHTML = '<form id="writeForm" class="form" novalidate>' + h + "</form>";

    var photoData = post && post.photoData ? post.photoData : "";

    function bindFile(input, nameId) {
      if (!input) return;
      input.addEventListener("change", function () {
        var f = input.files && input.files[0];
        var nm = document.getElementById(nameId);
        if (!f) { if (nm) nm.textContent = "선택된 파일이 없습니다."; return; }
        if (nm) nm.textContent = f.name;
        if (input.type === "file" && input.accept.indexOf("image/") === 0) {
          if (input.accept !== "image/*" && !/^image\/(jpeg|png)$/i.test(f.type)) { alert("JPG 또는 PNG 사진만 올려 주세요."); input.value = ""; if (nm) nm.textContent = "선택된 사진이 없습니다."; return; }
          if (f.size > 8 * 1024 * 1024) { alert("사진은 8MB 이하만 올릴 수 있습니다."); input.value = ""; if (nm) nm.textContent = "선택된 사진이 없습니다."; return; }
          var errBox0 = document.getElementById("err_" + input.id.replace("f_", "")); if (errBox0) errBox0.hidden = true;
          var rd = new FileReader();
          rd.onload = function () {
            var img = new Image();
            img.onload = function () {
              if (nm && Math.max(img.width, img.height) < 600) nm.textContent = f.name + " — 사진이 작아 흐를 수 있습니다(권장 1,200×900px)";
              var max = 900, w = img.width, hh = img.height;
              if (w > max || hh > max) { var r = Math.min(max / w, max / hh); w = Math.round(w * r); hh = Math.round(hh * r); }
              var cv = document.createElement("canvas");
              cv.width = w; cv.height = hh;
              cv.getContext("2d").drawImage(img, 0, 0, w, hh);
              photoData = cv.toDataURL("image/jpeg", 0.75);
              var th = input.parentNode.querySelector(".thumb");
              if (th) { th.hidden = false; th.querySelector("img").src = photoData; }
            };
            img.src = rd.result;
          };
          rd.readAsDataURL(f);
        }
      });
    }
    bindFile(document.getElementById("f_file"), "fname_file");
    B.fields.forEach(function (f) { if (f.type === "file") bindFile(document.getElementById("f_" + f.k), "fname_" + f.k); });

    host.querySelector("#writeForm").addEventListener("submit", function (e) {
      e.preventDefault();
      /* 결혼정보 등록은 승인 회원만 — 화면을 거쳐 제출해도 다시 막습니다. */
      if (familyGate && !S.isAdmin() && !S.isApproved()) {
        alert("결혼정보 등록은 관리자 승인을 받은 회원만 하실 수 있습니다.");
        return;
      }
      var missing = [];
      var photoNeed = null;
      B.fields.forEach(function (f) {
        if (!f.req) return;
        if (f.type === "file") {
          if (!photoData) { photoNeed = f; missing.push(f.l); }
          return;
        }
        var el = document.getElementById("f_" + f.k);
        if (el && !String(el.value).trim()) missing.push(f.l);
      });
      var titleEl = document.getElementById("f_title");
      if (!titleEl.value.trim()) missing.unshift("제목");
      var pwEl = document.getElementById("f_pw");
      if (!editing && !pwEl.value.trim()) missing.push("비밀번호");
      if (!editing && !document.getElementById("f_agree").checked) missing.push("안내 확인(동의)");
      if (missing.length) {
        var errBox = photoNeed ? document.getElementById("err_" + photoNeed.k) : null;
        if (errBox) errBox.hidden = false;
        var others = missing.filter(function (x) { return !(photoNeed && x === photoNeed.l); });
        if (photoNeed && !others.length) {
          /* 사진이 없으면 등록을 막고 ‘사진을 꼭 올려 주세요’ 안내를 보여 줍니다. */
          var pinput = document.getElementById("f_" + photoNeed.k);
          if (errBox) errBox.scrollIntoView({ block: "center", behavior: "smooth" });
          if (pinput) pinput.focus();
          return;
        }
        alert((photoNeed ? "사진을 꼭 올려 주세요.\n\n" : "") + "필수 항목을 확인해 주세요.\n· " + others.join("\n· "));
        var first = B.fields.filter(function (f) { return others.indexOf(f.l) >= 0; })[0];
        var target = others[0] === "제목" ? titleEl : (first ? document.getElementById("f_" + first.k) : null);
        if (target) { target.focus(); target.scrollIntoView({ block: "center", behavior: "smooth" }); }
        return;
      }
      if (pwEl.value.trim() && pwEl.value.trim().length < 4) { alert("비밀번호는 4자 이상으로 정해 주세요."); pwEl.focus(); return; }

      var data = { title: titleEl.value.trim() };
      var entries = [];
      var raw = {};
      B.fields.forEach(function (f) {
        if (f.k === "title" || f.type === "file") return;
        var el = document.getElementById("f_" + f.k);
        var v = el ? String(el.value).trim() : "";
        raw[f.k] = v;
        if (f.k === "div") data.div = v;
        if (f.k === "region") data.region = v;
        if (f.k === "presby") data.presby = v;
        if (f.k === "price") data.price = v;
        if (f.k === "area") data.area = v;
        if (f.k === "etc") data.etc = v;
        if (f.k === "writer") data.writer = v;
        entries.push({ l: f.l, v: v, req: !!f.req });
      });
      if (key === "mou") { data.title = raw.company || data.title; data.etc = raw.content || ""; data.link = raw.link || ""; }
      if (!data.div && post) data.div = post.div;
      if (!data.region && post) data.region = post.region;
      if (!data.price) data.price = (post && post.price) || (B.key === "market" ? "협의" : B.key === "building" ? "협의" : "");
      data.status = document.getElementById("f_status").value || B.statusDefault || "게시";
      data.entries = entries;
      data.f = raw;
      data.docHeading = data.title;
      data.docClose = (B.docClose || "").replace("{div}", data.div || "사역자").replace("{item}", data.title);
      if (photoData) data.photoData = photoData;
      var fi = document.getElementById("f_file");
      if (fi && fi.files && fi.files[0]) data.fileName = fi.files[0].name;

      var btn = document.getElementById("submitBtn");
      function busy(on) {
        if (!btn) return;
        btn.disabled = on;
        btn.textContent = on ? "저장 중…" : (editing ? "수정 저장" : "등록하기");
      }
      function fail(e) {
        busy(false);
        alert("저장하지 못했습니다. " + (e && e.code === "permission-denied" ? "권한이 없습니다. 관리자에게 문의해 주세요." : "인터넷 연결을 확인하고 다시 시도해 주세요."));
      }

      busy(true);
      var pw = pwEl.value.trim();
      var pwJob = pw ? S.hashPw(pw) : Promise.resolve("");

      if (editing) {
        pwJob.then(function (h2) {
          if (h2) data.pwHash = h2;
          if (post.approved === false) data.status = "승인대기";
          return S.update(key, no, data);
        }).then(function () {
          location.href = "item.html?b=" + key + "&no=" + no;
        }, fail);
      } else {
        var gateJob = familyGate
          ? S.load({}).then(function () { return S.refreshMember(); }).then(function (st) {
              return (S.isAdmin() || st === "승인") ? true : false;
            }, function () { return (S.isAdmin() || S.isApproved()) ? true : false; })
          : Promise.resolve(true);
        gateJob.then(function (allowed) {
          if (!allowed) {
            busy(false);
            alert("결혼정보 등록은 관리자 승인을 받은 회원만 하실 수 있습니다.");
            return null;
          }
          return pwJob.then(function (h2) {
            data.pwHash = h2;
            return S.add(key, data);
          }).then(function (added) {
            /* 등록 직후 안내 — 등록한 글은 관리자 확인 후에만 게시됩니다. */
            if (pt) pt.textContent = editing ? "게시글 수정" : (familyWrite ? "결혼정보 등록" : titleText);
            if (pl) pl.textContent = "등록한 글은 관리자 확인 후에 게시됩니다.";
            host.innerHTML = '<div class="donebox">' +
              '<span class="ic">✓</span>' +
              '<h2>등록되었습니다</h2>' +
              '<p><b>관리자 확인 후 게시됩니다.</b><br>담당자가 확인해 게시하기 전까지는 목록에 보이지 않습니다.</p>' +
              '<a class="btn btn-navy" href="' + listFile(B.key) + '">' + U.esc(B.name) + ' 목록으로</a>' +
              '</div>';
            window.scrollTo({ top: 0, behavior: "smooth" });
          });
        }).catch(fail);
      }
    });
  }
})();
