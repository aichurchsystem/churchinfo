/* 히어로 주 제목 글자 애니메이션 — 2026-12-19
   index.html 의 「백석(白石), 백석(百席)을 채웁시다」 글자 등장·금빛 물결을
   각 페이지 히어로 h1 에도 그대로 적용합니다.
   사용: <h1 class="hero-anim">…</h1>  (em 안의 글자는 그 색을 그대로 이어받습니다) */
(function () {
  var SEQ = 0;

  function splitNode(node, state) {
    if (node.nodeType === 3) {
      var txt = node.nodeValue;
      if (!txt) return;
      var frag = document.createDocumentFragment();
      var words = txt.split(/(\s+)/);
      words.forEach(function (piece) {
        if (!piece) return;
        if (/^\s+$/.test(piece)) {
          frag.appendChild(document.createTextNode(piece));
          return;
        }
        var w = document.createElement("span");
        w.className = "w";
        for (var i = 0; i < piece.length; i++) {
          var ch = document.createElement("span");
          ch.className = "ch";
          ch.style.setProperty("--i", state.i++);
          ch.textContent = piece.charAt(i);
          w.appendChild(ch);
        }
        frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
      return;
    }
    if (node.nodeType === 1) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        splitNode(c, state);
      });
    }
  }

  function run() {
    var list = document.querySelectorAll("h1.hero-anim");
    Array.prototype.forEach.call(list, function (h1) {
      if (h1.getAttribute("data-anim") === "1") return;
      h1.setAttribute("data-anim", "1");
      // 화면 낭독기는 원래 문장을 그대로 읽도록
      if (!h1.querySelector(".sr")) {
        var sr = document.createElement("span");
        sr.className = "sr";
        sr.textContent = h1.textContent.replace(/\s+/g, " ").trim();
        h1.insertBefore(sr, h1.firstChild);
      }
      var state = { i: SEQ };
      Array.prototype.slice;
      var body = Array.prototype.slice.call(h1.childNodes).filter(function (n) {
        return !(n.nodeType === 1 && n.className === "sr");
      });
      body.forEach(function (n) { splitNode(n, state); SEQ = state.i; });
      h1.classList.add("is-anim");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
