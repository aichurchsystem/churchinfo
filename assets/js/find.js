/* 아이디·비밀번호 찾기 */
(function () {
  "use strict";
  var S = window.CIUI.Store;
  var btn = document.getElementById("findBtn");
  if (!btn) return;
  var out = document.getElementById("findResult");

  function mask(id) {
    if (id.length <= 3) return id.slice(0, 1) + "**";
    return id.slice(0, 3) + "***";
  }

  btn.addEventListener("click", function () {
    var name = document.getElementById("f_name").value.trim();
    var tel = document.getElementById("f_tel").value.trim().replace(/[^0-9]/g, "");
    out.hidden = false;
    if (!name || !tel) {
      out.className = "findout err";
      out.innerHTML = "성명과 연락처를 모두 입력해 주세요.";
      return;
    }
    var found = S.members().filter(function (m) {
      return m.name === name && String(m.tel || "").replace(/[^0-9]/g, "") === tel;
    });
    if (!found.length) {
      out.className = "findout err";
      out.innerHTML = "입력하신 성명과 연락처로 신청된 회원을 찾지 못했습니다. 교회정보팀(010-9971-5004)으로 문의해 주세요.";
      return;
    }
    var m = found[0];
    out.className = "findout ok";
    out.innerHTML = "신청하신 아이디는 <b>" + mask(m.id) + "</b>입니다. (" + m.status + ")<br>" +
      "비밀번호는 담당자 확인 후 다시 정하실 수 있습니다. 교회정보팀 010-9971-5004로 연락해 주세요.";
  });
})();
