/* 결혼정보 로그인 */
(function () {
  "use strict";
  var S = window.CIUI.Store;
  var form = document.getElementById("loginForm");
  if (!form) return;
  var err = document.getElementById("loginErr");
  var next = window.CIUI.qs("next") || "family.html";
  if (next.indexOf("family.html") < 0 && next.indexOf("item.html") < 0 && next.indexOf("write.html") < 0) next = "family.html";

  function show(msg) {
    err.textContent = msg;
    err.classList.add("on");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var id = document.getElementById("loginId").value.trim();
    var pw = document.getElementById("loginPw").value.trim();
    // 마스터 열쇠는 아이디를 비우고 비밀번호만 넣어도 된다(2026-12-22).
    if (!pw) { show("비밀번호를 입력해 주세요."); return; }
    var btn = form.querySelector("button[type=submit]");
    if (btn) { btn.disabled = true; btn.textContent = "확인 중…"; }

    function again() { if (btn) { btn.disabled = false; btn.textContent = "로그인"; } }

    /* 전체 관리자 아이디(pjy323 · TJY323 · Church · admin@churchinfo.kr)는
       회원가입·승인 없이 관리자 세션으로 바로 들어갑니다. */
    if (S.isAdminId(id) || !id) {
      S.load({}).then(function () { return S.adminLogin(id, pw); }).then(function (r) {
        S.login({ id: r.id, name: r.name, admin: true, status: "승인" });
        location.href = next;
      }, function (e2) {
        again();
        var code = (e2 && e2.code) || "";
        if (code === "auth/admin-link") show("관리자 권한을 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
        else if (code === "auth/too-many-requests") show("시도가 너무 많습니다. 잠시 뒤 다시 시도해 주세요.");
        else if (code === "auth/wrong-password" || code === "auth/invalid-credential" || code === "auth/user-not-found")
          show("아이디 또는 비밀번호가 맞지 않습니다. 다시 확인해 주세요.");
        else if (e2 && e2.message === "id") show("아이디 또는 비밀번호가 맞지 않습니다. 다시 확인해 주세요.");
        else show("지금은 로그인 확인을 할 수 없습니다. 인터넷 연결을 확인하고 잠시 뒤 다시 시도해 주세요.");
      });
      return;
    }

    S.load({}).then(function () { return S.findMember(id); }).then(function (m) {
      if (!m) {
        /* 회원 아이디가 아니면 — 비밀번호가 마스터 열쇠인지 관리자 로그인으로 확인한다(2026-12-22). */
        return S.adminLogin(id, pw).then(function (r) {
          S.login({ id: r.id, name: r.name, admin: true, status: "승인" });
          location.href = next;
        }, function () {
          again();
          show("등록된 아이디가 없습니다. 회원가입을 신청하시거나 교회정보팀에 문의해 주세요.");
        });
      }
      return S.checkPw(pw, m.pwHash || m.pw).then(function (ok) {
        if (!ok) { again(); show("비밀번호가 맞지 않습니다. 다시 확인해 주세요."); return; }
        /* 승인 전이라도 로그인은 됩니다 — 결혼정보 화면에서 ‘관리자 승인 대기 중’으로 안내하고,
           관리자가 승인하면 다시 로그인하지 않아도 열리게 합니다. */
        if (m.status === "반려") {
          again();
          show("가입 신청이 반려되었습니다. 교회정보팀(010-9971-5004)으로 문의해 주세요.");
          return;
        }
        S.login(m);
        location.href = next;
      });
    }).catch(function () {
      again();
      show("지금은 로그인 확인을 할 수 없습니다. 인터넷 연결을 확인하고 잠시 뒤 다시 시도해 주세요.");
    });
  });

  /* 이미 회원으로 로그인한 상태는 auth.js가 한 화면에서 안내합니다. */
})();
