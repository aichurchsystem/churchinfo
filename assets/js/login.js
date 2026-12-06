/* 목회자 가정지원 로그인 */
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
    if (!id || !pw) { show("아이디와 비밀번호를 모두 입력해 주세요."); return; }
    var btn = form.querySelector("button[type=submit]");
    if (btn) { btn.disabled = true; btn.textContent = "확인 중…"; }

    function again() { if (btn) { btn.disabled = false; btn.textContent = "로그인"; } }

    S.load({}).then(function () { return S.findMember(id); }).then(function (m) {
      if (!m) { again(); show("등록된 아이디가 없습니다. 회원가입을 신청하시거나 교회정보팀에 문의해 주세요."); return; }
      return S.checkPw(pw, m.pwHash || m.pw).then(function (ok) {
        if (!ok) { again(); show("비밀번호가 맞지 않습니다. 다시 확인해 주세요."); return; }
        if (m.status === "승인대기") {
          again();
          show("가입 신청이 접수되어 담당자 확인을 기다리고 있습니다. 승인된 뒤에 로그인하실 수 있습니다.");
          return;
        }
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

  /* 이미 로그인한 경우 */
  if (S.auth()) {
    var box = document.querySelector(".loginbox");
    if (box) {
      var head = box.querySelector("h1");
      if (head) head.textContent = "이미 로그인되어 있습니다";
      var lead = box.querySelector(".lead");
      if (lead) lead.textContent = S.auth().name + "님으로 로그인되어 있습니다. 게시판으로 이동하거나 로그아웃해 주세요.";
      var ld = document.querySelector(".login-link");
      if (ld) ld.style.display = "none";
      var f = form;
      f.style.display = "none";
      var hr = box.querySelector(".hr");
      if (hr) hr.style.display = "none";
      var jh = box.querySelector(".join-h"); if (jh) jh.style.display = "none";
      var jp = box.querySelector(".join-p"); if (jp) jp.style.display = "none";
      var jb = box.querySelector(".btn-yellow.wide"); if (jb) jb.style.display = "none";
      var a1 = document.createElement("a");
      a1.className = "btn btn-navy wide"; a1.href = "family.html"; a1.textContent = "게시판으로";
      a1.style.cssText = "display:block;width:100%;height:44px;line-height:44px;text-align:center;margin-top:6px";
      var a2 = document.createElement("button");
      a2.className = "btn btn-line wide"; a2.type = "button"; a2.textContent = "로그아웃";
      a2.style.cssText = "display:block;width:100%;height:42px;margin-top:8px";
      a2.addEventListener("click", function () { S.logout(); location.href = "family-login.html"; });
      box.insertBefore(a1, box.querySelector(".backlink"));
      box.insertBefore(a2, box.querySelector(".backlink"));
    }
  }
})();
