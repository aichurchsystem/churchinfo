/* 회원가입 신청 — 가입이 끝나면 바로 로그인 상태가 되고, 관리자 승인을 기다립니다. */
(function () {
  "use strict";
  var U = window.CIUI, S = U.Store;
  var form = document.getElementById("joinForm");
  if (!form) return;
  var done = document.getElementById("joinDone");

  function nextUrl() {
    var next = U.qs("next") || "family.html";
    if (next.indexOf("family.html") < 0 && next.indexOf("item.html") < 0 && next.indexOf("write.html") < 0) next = "family.html";
    return next;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var need = [
      ["j_name", "성명"], ["j_church", "교회명"], ["j_tel", "연락처"],
      ["j_id", "아이디"], ["j_pw", "비밀번호"], ["j_pw2", "비밀번호 확인"]
    ];
    for (var i = 0; i < need.length; i++) {
      var el = document.getElementById(need[i][0]);
      if (!el.value.trim()) { alert(need[i][1] + "을(를) 입력해 주세요."); el.focus(); return; }
    }
    var id = document.getElementById("j_id").value.trim();
    var pw = document.getElementById("j_pw").value.trim();
    if (!/^[A-Za-z0-9_]{4,}$/.test(id)) { alert("아이디는 영문·숫자 4자 이상으로 정해 주세요."); document.getElementById("j_id").focus(); return; }
    if (pw.length < 6) { alert("비밀번호는 6자 이상으로 정해 주세요."); document.getElementById("j_pw").focus(); return; }
    if (pw !== document.getElementById("j_pw2").value.trim()) { alert("비밀번호가 서로 다릅니다."); document.getElementById("j_pw2").focus(); return; }
    if (!document.getElementById("j_agree").checked) { alert("개인정보 수집·이용에 동의해 주세요."); return; }

    var btn = form.querySelector("button[type=submit]");
    if (btn) { btn.disabled = true; btn.textContent = "신청 중…"; }

    S.load({}).then(function () {
      return S.addMember({
        id: id,
        name: document.getElementById("j_name").value.trim(),
        church: document.getElementById("j_church").value.trim(),
        presby: document.getElementById("j_presby").value.trim(),
        tel: document.getElementById("j_tel").value.trim(),
        pw: pw
      });
    }).then(function (r) {
      if (btn) { btn.disabled = false; btn.textContent = "가입 신청"; }
      if (r === "dup") { alert("이미 신청된 아이디입니다. 다른 아이디를 입력해 주세요."); document.getElementById("j_id").focus(); return; }
      var name = document.getElementById("j_name").value.trim();
      /* 가입 성공 즉시 로그인 — 승인 전에는 ‘승인대기’ 상태로 남습니다. */
      S.login({ id: id, name: name, status: "승인대기" });
      form.hidden = true;
      if (done) {
        done.hidden = false;
        done.querySelector("[data-name]").textContent = name;
        done.querySelector("[data-id]").textContent = id;
        var nl = done.querySelector("[data-next-link]");
        if (nl) nl.setAttribute("href", nextUrl());
        done.scrollIntoView({ block: "center", behavior: "smooth" });
        /* 관리자가 승인하면 다시 로그인하지 않아도 이 화면이 바뀝니다. */
        S.watchMember(function (st) {
          if (st !== "승인") return;
          var badge = done.querySelector("[data-status-badge]");
          var title = done.querySelector("[data-done-title]");
          var msg = done.querySelector("[data-done-msg]");
          if (badge) { badge.className = "bdg navy"; badge.textContent = "승인 완료"; }
          if (title) title.textContent = "승인이 완료되었습니다";
          if (msg) msg.innerHTML = "<b>" + U.esc(name) + "</b>님, 관리자 승인이 완료되었습니다.<br>이제 결혼정보 상세를 보실 수 있습니다.";
        });
      }
    }).catch(function () {
      if (btn) { btn.disabled = false; btn.textContent = "가입 신청"; }
      alert("신청을 접수하지 못했습니다. 인터넷 연결을 확인하고 잠시 뒤 다시 시도해 주세요.");
    });
  });
})();
