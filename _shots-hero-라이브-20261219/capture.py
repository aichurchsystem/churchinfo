# -*- coding: utf-8 -*-
"""히어로 라이브 적용 검증 캡처 — 2026-12-19
market.html·recruit.html·local.html(+family.html 기준 확인)을 1280·390(그리고 768·560·360) 폭으로 열어
콘솔 오류·가로 넘침·히어로 높이·제목 줄 수/줄 간격·배경 이미지 응답 상태를 재고 JPG로 저장한다.
"""
import os, sys, json, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.dirname(os.path.abspath(__file__))
PORT = 8853
BASE = "http://127.0.0.1:%d/" % PORT

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

FREEZE = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}"

TARGETS = [
    ("교회정보-나눔장터", "market.html", [1280, 768, 560, 390, 360]),
    ("목회정보-서재", "recruit.html", [1280, 390]),
    ("농어촌교회지원-시골교회", "local.html", [1280, 390]),
]

JS_MEASURE = """() => {
  const d = document.documentElement;
  const hero = document.querySelector('.ci-hero');
  const h1 = hero && hero.querySelector('h1');
  let lines = [], lh = null, h1box = null, overlap = null, overflowX = 0;
  if (h1) {
    const r = document.createRange(); r.selectNodeContents(h1);
    const rects = Array.from(r.getClientRects()).filter(x => x.width > 1);
    // 줄 단위로 묶기(top 기준 3px 이내)
    const rows = [];
    rects.forEach(x => { const f = rows.find(y => Math.abs(y.top - x.top) < 3); if (f) { f.bottom = Math.max(f.bottom, x.bottom); f.left = Math.min(f.left, x.left); f.right = Math.max(f.right, x.right); } else rows.push({top:x.top,bottom:x.bottom,left:x.left,right:x.right}); });
    rows.sort((a,b)=>a.top-b.top);
    lines = rows.map(x => ({top:+x.top.toFixed(1), bottom:+x.bottom.toFixed(1), w:+(x.right-x.left).toFixed(1)}));
    for (let i=1;i<rows.length;i++){ const gap = rows[i].top - rows[i-1].bottom; if (overlap===null || gap<overlap) overlap = +gap.toFixed(1); }
    const cs = getComputedStyle(h1);
    lh = {fontSize: cs.fontSize, lineHeight: cs.lineHeight, wordBreak: cs.wordBreak};
    const b = h1.getBoundingClientRect(); h1box = {w:+b.width.toFixed(1), h:+b.height.toFixed(1), left:+b.left.toFixed(1), right:+b.right.toFixed(1)};
    if (b.left < -0.5 || b.right > d.clientWidth + 0.5) overflowX = Math.max(b.left < -0.5 ? -b.left : 0, b.right - d.clientWidth);
  }
  const bg = hero ? getComputedStyle(hero.querySelector('.ci-bg')).backgroundImage : null;
  const board = document.getElementById('board');
  return {
    scrollW_clientW: d.scrollWidth - d.clientWidth,
    heroH: hero ? Math.round(hero.getBoundingClientRect().height) : null,
    h1: h1 ? h1.innerText : null,
    h1lines: lines, h1lineGap: overlap, h1style: lh, h1box, h1overflow: overflowX,
    bg, bodyBg: getComputedStyle(document.body).backgroundColor,
    boardText: board ? board.innerText.slice(0, 60).replace(/\\s+/g,' ') : null,
    note: hero ? (() => { const n = hero.querySelector('.ci-hero-note'); const b = n.getBoundingClientRect(); const hb = hero.getBoundingClientRect(); return {bottomGap:+(hb.bottom-b.bottom).toFixed(1), fontSize:getComputedStyle(n).fontSize}; })() : null,
  };
}"""

only = sys.argv[1:] or None
res = {}
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, path, widths in TARGETS:
        if only and name not in only:
            continue
        for w in widths:
            ctx = b.new_context(viewport={"width": w, "height": 950 if w > 500 else 844})
            pg = ctx.new_page()
            errs, bad = [], []
            pg.on("console", lambda m, e=errs: e.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda ex, e=errs: e.append(str(ex)))
            pg.on("response", lambda r, bd=bad: bd.append("%s %s" % (r.status, r.url)) if r.status >= 400 or (r.status >= 300 and r.status < 400 and "hero" in r.url) else None)
            pg.goto(BASE + path, wait_until="load")
            pg.wait_for_timeout(1500)
            try:
                pg.wait_for_function("() => { const b = document.getElementById('board'); return b && b.innerText.indexOf('불러오는') < 0 && b.innerText.trim().length > 0; }", timeout=8000)
            except Exception as e:
                errs.append('board-wait: %s' % e.__class__.__name__)
            pg.wait_for_timeout(900)
            pg.add_style_tag(content=FREEZE)
            pg.wait_for_timeout(200)
            key = "%s-%d" % (name, w)
            m = pg.evaluate(JS_MEASURE)
            m["console_errors"] = errs
            m["bad_requests"] = bad
            if w in (1280, 390) or w in (768, 560, 360) and name == "교회정보-나눔장터":
                fp = os.path.join(OUT, "%s-%d.jpg" % (key, w))
                pg.screenshot(path=fp, full_page=True, type="jpeg", quality=85)
                fp2 = os.path.join(OUT, "%s-%d-첫화면.jpg" % (key, w))
                pg.screenshot(path=fp2, type="jpeg", quality=88)
                m["file"], m["first"] = fp, fp2
            res[key] = m
            ctx.close()
    b.close()
httpd.shutdown()
json.dump(res, open(os.path.join(OUT, "_result.json"), "w"), ensure_ascii=False, indent=1)
for k, v in res.items():
    vv = dict(v); vv.pop("bg", None)
    print(k, json.dumps(vv, ensure_ascii=False))
