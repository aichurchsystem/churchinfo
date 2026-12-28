/* 회원가입 신청 — 2026-12-28 목사님 확정: 가입하면 바로 로그인되며 자동으로 2등급입니다.
   2등급은 일반 게시판 6곳을 이용하고, 결혼정보 게시판은 관리자가 1등급을 부여하면 열립니다.
   2026-12-26 목사님 지시: 「이용약관」과 「개인정보 수집·이용 및 보관」에 동의하지 않으면
   가입 버튼이 잠기고 제출도 막습니다. 동의한 시각·약관 버전을 회원 문서에 함께 저장합니다. */
(function () {
  "use strict";
  var U = window.CIUI, S = U.Store;
  var form = document.getElementById("joinForm");
  if (!form) return;
  var done = document.getElementById("joinDone");

  /* 동의 기록 — 내용이 바뀌면 이 버전을 올립니다. */
  var PRIVACY_VERSION = "2026-12-26";
  var TERMS_VERSION = "2026-12-26";

  var termsEl = document.getElementById("j_terms");
  var agreeEl = document.getElementById("j_agree");
  var submitBtn = document.getElementById("joinSubmit") || form.querySelector("button[type=submit]");
  var errBox = document.getElementById("agreeErr");
  var hintBox = document.getElementById("agreeHint");

  function consentOk() { return !!(termsEl && termsEl.checked && agreeEl && agreeEl.checked); }

  /* 필수 동의 미체크 → 버튼 잠금 + 사유 문구 표시. 둘 다 체크해야 열립니다. */
  function syncConsent() {
    var ok = consentOk();
    if (submitBtn && !submitBtn.getAttribute("data-busy")) submitBtn.disabled = !ok;
    if (errBox) errBox.classList.toggle("on", !ok && touched);
    if (hintBox) hintBox.hidden = ok;
    [termsEl, agreeEl].forEach(function (el) { if (el) el.setCustomValidity(""); });
  }

  var touched = false;
  function onConsentChange() {
    touched = true;
    syncConsent();
  }
  if (termsEl) termsEl.addEventListener("change", onConsentChange);
  if (agreeEl) agreeEl.addEventListener("change", onConsentChange);
  syncConsent();

  function nextUrl() {
    return U.safeNext(U.qs("next"), "market.html");
  }

  function busy(on) {
    if (!submitBtn) return;
    if (on) submitBtn.setAttribute("data-busy", "1"); else submitBtn.removeAttribute("data-busy");
    submitBtn.disabled = on ? true : !consentOk();
    submitBtn.textContent = on ? "신청 중…" : "가입 신청";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    /* ① 동의(폼 validation) — 둘 중 하나라도 비어 있으면 제출하지 않고 사유를 띄웁니다. */
    if (!consentOk()) {
      touched = true;
      if (errBox) errBox.classList.add("on");
      var miss = (termsEl && !termsEl.checked) ? termsEl : agreeEl;
      if (miss) {
        miss.setCustomValidity("필수 동의 항목입니다. 체크해 주세요.");
        if (miss.reportValidity) miss.reportValidity();
        miss.focus();
      }
      syncConsent();
      return;
    }

    /* ② 나머지 필수 입력 */
    var need = [
      ["j_name", "성명"], ["j_church", "교회·단체명"], ["j_tel", "휴대전화"],
      ["j_id", "아이디"], ["j_pw", "비밀번호"], ["j_pw2", "비밀번호 확인"]
    ];
    for (var i = 0; i < need.length; i++) {
      var el = document.getElementById(need[i][0]);
      if (!el.value.trim()) { alert(need[i][1] + "을(를) 입력해 주세요."); el.focus(); return; }
    }
    var id = document.getElementById("j_id").value.trim().toLowerCase();
    var pw = document.getElementById("j_pw").value.trim();
    if (!/^[a-z0-9_]{4,}$/.test(id)) { alert("아이디는 영문 소문자·숫자 4자 이상으로 정해 주세요."); document.getElementById("j_id").focus(); return; }
    if (pw.length < 6) { alert("비밀번호는 6자 이상으로 정해 주세요."); document.getElementById("j_pw").focus(); return; }
    if (pw !== document.getElementById("j_pw2").value.trim()) { alert("비밀번호가 서로 다릅니다."); document.getElementById("j_pw2").focus(); return; }
    var emailEl = document.getElementById("j_email");
    var email = emailEl ? emailEl.value.trim() : "";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert("이메일 형식을 확인해 주세요."); emailEl.focus(); return; }

    busy(true);

    var nowIso = new Date().toISOString();

    S.load({}).then(function () {
      return S.addMember({
        id: id,
        name: document.getElementById("j_name").value.trim(),
        church: document.getElementById("j_church").value.trim(),
        presby: document.getElementById("j_presby").value.trim(),
        role: document.getElementById("j_role") ? document.getElementById("j_role").value.trim() : "",
        email: email,
        tel: document.getElementById("j_tel").value.trim(),
        pw: pw,
        /* 동의 기록 — 체크된 상태에서만 여기까지 옵니다. */
        termsAgree: true,
        termsAgreeAt: nowIso,
        termsVersion: TERMS_VERSION,
        privacyAgree: true,
        privacyAgreeAt: nowIso,
        privacyVersion: PRIVACY_VERSION
      });
    }).then(function (r) {
      if (r === "dup") {
        busy(false);
        alert("이미 신청된 아이디입니다. 다른 아이디를 입력해 주세요.");
        document.getElementById("j_id").focus();
        return;
      }
      if (r === "no-consent") {
        busy(false);
        if (errBox) errBox.classList.add("on");
        alert("이용약관과 개인정보 수집·이용 및 보관에 동의해 주셔야 가입하실 수 있습니다.");
        return;
      }
      var name = document.getElementById("j_name").value.trim();
      /* 가입 성공 즉시 로그인 — 자동으로 2등급(관리자 승인 없이 바로)입니다. */
      S.login({ id: id, name: name, status: "승인", grade: U.GRADE_DEFAULT });
      form.hidden = true;
      if (done) {
        done.hidden = false;
        done.querySelector("[data-name]").textContent = name;
        done.querySelector("[data-id]").textContent = id;
        var nl = done.querySelector("[data-next-link]");
        if (nl) nl.setAttribute("href", nextUrl());
        done.scrollIntoView({ block: "center", behavior: "smooth" });
        /* 관리자가 1등급을 부여하면 다시 로그인하지 않아도 이 화면이 바뀝니다. */
        S.watchMember(function (st, v) {
          var grade = U.normGrade(v && v.grade);
          if (U.GRADE_FAMILY.indexOf(grade) < 0) return;
          var badge = done.querySelector("[data-status-badge]");
          var title = done.querySelector("[data-done-title]");
          var msg = done.querySelector("[data-done-msg]");
          if (badge) { badge.className = "bdg navy"; badge.textContent = "1등급 부여"; }
          if (title) title.textContent = "1등급이 부여되었습니다";
          if (msg) msg.innerHTML = "<b>" + U.esc(name) + "</b>님, 관리자가 1등급을 부여했습니다.<br>이제 결혼정보 게시판을 보시고 글을 등록하실 수 있습니다.";
        });
      }
    }).catch(function () {
      busy(false);
      alert("신청을 접수하지 못했습니다. 인터넷 연결을 확인하고 잠시 뒤 다시 시도해 주세요.");
    });
  });
})();
