# -*- coding: utf-8 -*-
"""히어로 시안 캡처 — 지정한 HTML을 1280·390 폭으로 full-page JPG 저장."""
import os, sys, json, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "_shots-hero-시안-20261219")
os.makedirs(OUT, exist_ok=True)
PORT = 8851
BASE = "http://127.0.0.1:%d/" % PORT

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

FREEZE = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}"

# (출력이름, 파일, [폭])
TARGETS = [
    ("ref-family", "family.html", [1280, 390]),
    ("시안-교회정보-나눔장터", "_시안-교회정보-hero-20261219.html", [1280, 390]),
    ("시안-목회정보-서재", "_시안-목회정보-hero-20261219.html", [1280, 390]),
    ("시안-농어촌교회지원-시골교회", "_시안-농어촌-hero-20261219.html", [1280, 390]),
]
only = sys.argv[1:] or None
res = {}
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, path, widths in TARGETS:
        if only and name not in only:
            continue
        if not os.path.exists(os.path.join(ROOT, path)):
            continue
        for w in widths:
            ctx = b.new_context(viewport={"width": w, "height": 950 if w > 500 else 844})
            pg = ctx.new_page()
            errs = []
            pg.on("console", lambda m, e=errs: e.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda ex, e=errs: e.append(str(ex)))
            pg.goto(BASE + path, wait_until="load")
            pg.wait_for_timeout(1500)
            try:
                pg.wait_for_function("() => { const b = document.getElementById('board'); return b && b.innerText.indexOf('불러오는') < 0 && b.innerText.trim().length > 0; }", timeout=8000)
            except Exception as e:
                errs.append('board-wait: %s' % e.__class__.__name__)
            pg.wait_for_timeout(900)
            pg.add_style_tag(content=FREEZE)
            pg.wait_for_timeout(200)
            fp = os.path.join(OUT, "%s-%d.jpg" % (name, w))
            pg.screenshot(path=fp, full_page=True, type="jpeg", quality=85)
            # 첫 화면(히어로만)도 따로
            fp2 = os.path.join(OUT, "%s-%d-첫화면.jpg" % (name, w))
            pg.screenshot(path=fp2, type="jpeg", quality=88)
            res["%s-%d" % (name, w)] = {"file": fp, "first": fp2, "console_errors": errs,
                "scrollW-clientW": pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"),
                "heroH": pg.evaluate("() => {const e=document.querySelector('.fa-hero,.ci-hero'); return e? Math.round(e.getBoundingClientRect().height):null}" if False else "() => {const e=document.querySelector('.fa-hero,.ci-hero'); return e? Math.round(e.getBoundingClientRect().height):null}")}
            ctx.close()
    b.close()
httpd.shutdown()
json.dump(res, open(os.path.join(OUT, "_result.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps(res, ensure_ascii=False, indent=1))
