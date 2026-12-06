/* 회원가입 신청 */
(function () {
  "use strict";
  var S = window.CIUI.Store;
  var form = document.getElementById("joinForm");
  if (!form) return;
  var done = document.getElementById("joinDone");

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
      form.hidden = true;
      if (done) {
        done.hidden = false;
        done.querySelector("[data-name]").textContent = document.getElementById("j_name").value.trim();
        done.querySelector("[data-id]").textContent = id;
        done.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    }).catch(function () {
      if (btn) { btn.disabled = false; btn.textContent = "가입 신청"; }
      alert("신청을 접수하지 못했습니다. 인터넷 연결을 확인하고 잠시 뒤 다시 시도해 주세요.");
    });
  });
})();
