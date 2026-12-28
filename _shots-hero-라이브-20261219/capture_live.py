# -*- coding: utf-8 -*-
"""라이브(churchinfo.kr) 확인 캡처 — 1280·390, 콘솔 오류·가로 넘침·히어로 높이·제목 줄바꿈."""
import os, json
from playwright.sync_api import sync_playwright

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "라이브")
os.makedirs(OUT, exist_ok=True)

TARGETS = [("교회정보-나눔장터", "market.html"), ("목회정보-서재", "recruit.html"), ("농어촌교회지원-시골교회", "local.html")]

JS = """() => {
  const d = document.documentElement;
  const hero = document.querySelector('.ci-hero');
  const h1 = hero && hero.querySelector('h1');
  let lines = [], gap = null, over = 0;
  if (h1) {
    const r = document.createRange(); r.selectNodeContents(h1);
    const rects = Array.from(r.getClientRects()).filter(x => x.width > 1 && x.height < parseFloat(getComputedStyle(h1).lineHeight) + 1);
    const rows = [];
    rects.forEach(x => { const f = rows.find(y => Math.abs(y.top - x.top) < 4); if (f) { f.bottom = Math.max(f.bottom, x.bottom); f.right = Math.max(f.right, x.right); f.left = Math.min(f.left, x.left); } else rows.push({top:x.top,bottom:x.bottom,left:x.left,right:x.right}); });
    rows.sort((a,b)=>a.top-b.top);
    lines = rows.map(x => ({top:+x.top.toFixed(1), bottom:+x.bottom.toFixed(1), w:+(x.right-x.left).toFixed(1)}));
    for (let i=1;i<rows.length;i++){ const g = +(rows[i].top - rows[i-1].bottom).toFixed(1); if (gap===null || g<gap) gap = g; }
    const b = h1.getBoundingClientRect();
    if (b.left < -0.5) over = Math.max(over, -b.left); if (b.right > d.clientWidth + 0.5) over = Math.max(over, b.right - d.clientWidth);
  }
  return {scrollW_clientW: d.scrollWidth - d.clientWidth, heroH: hero ? Math.round(hero.getBoundingClientRect().height) : null,
    h1: h1 ? h1.innerText.replace(/\\n/g,' / ') : null, lines, lineGap: gap, h1overflow: over,
    fontSize: h1 ? getComputedStyle(h1).fontSize : null,
    bgLoaded: hero ? getComputedStyle(hero.querySelector('.ci-bg')).backgroundImage.includes('hero.jpg') : false};
}"""

res = {}
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, path in TARGETS:
        for w in (1280, 390):
            ctx = b.new_context(viewport={"width": w, "height": 950 if w > 500 else 844})
            pg = ctx.new_page()
            errs, bad = [], []
            pg.on("console", lambda m, e=errs: e.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda ex, e=errs: e.append(str(ex)))
            pg.on("response", lambda r, bd=bad: bd.append("%s %s" % (r.status, r.url)) if r.status >= 400 else None)
            pg.goto("https://churchinfo.kr/" + path, wait_until="load")
            pg.wait_for_timeout(1800)
            try:
                pg.wait_for_function("() => { const b = document.getElementById('board'); return b && b.innerText.trim().length > 0 && b.innerText.indexOf('불러오는') < 0; }", timeout=8000)
            except Exception as e:
                errs.append("board-wait: %s" % e.__class__.__name__)
            pg.wait_for_timeout(800)
            pg.add_style_tag(content="*,*::before,*::after{animation:none!important;transition:none!important}")
            pg.wait_for_timeout(200)
            key = "%s-%d" % (name, w)
            m = pg.evaluate(JS); m["console_errors"] = errs; m["bad_requests"] = bad
            fp = os.path.join(OUT, "%s-%d-첫화면.jpg" % (key, w))
            pg.screenshot(path=fp, type="jpeg", quality=88)
            m["first"] = fp
            res[key] = m
            ctx.close()
    b.close()
json.dump(res, open(os.path.join(OUT, "_result.json"), "w"), ensure_ascii=False, indent=1)
for k, v in res.items():
    print(k, json.dumps(v, ensure_ascii=False))
