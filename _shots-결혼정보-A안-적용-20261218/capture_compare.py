# -*- coding: utf-8 -*-
"""다른 페이지 무변경 대조용 캡처 — 적용 전(before) / 적용 후(after)
   애니메이션을 끈 상태로 같은 조건에서 캡처해 픽셀 비교합니다."""
import os, sys, json, hashlib, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "_shots-결혼정보-A안-적용-20261218")
WHICH = sys.argv[1] if len(sys.argv) > 1 else "before"
DEST = os.path.join(OUT, "_before" if WHICH == "before" else "after")
os.makedirs(DEST, exist_ok=True)
PORT = 8842 if WHICH == "before" else 8843
BASE = "http://127.0.0.1:%d/" % PORT

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

FREEZE = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}"
PAGES = [
    ("index", "index.html", [1440, 390]),
    ("building", "building.html", [1440, 390]),
    ("recruit", "recruit.html", [1440]),
    ("admin", "admin.html", [1440]),
    ("local", "local.html", [1440]),
]
res = {}
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, path, widths in PAGES:
        for w in widths:
            ctx = b.new_context(viewport={"width": w, "height": 950 if w > 500 else 844})
            pg = ctx.new_page()
            errs = []
            pg.on("console", lambda m, e=errs: e.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda ex, e=errs: e.append(str(ex)))
            pg.goto(BASE + path, wait_until="load")
            pg.wait_for_timeout(2600)
            pg.add_style_tag(content=FREEZE)
            pg.wait_for_timeout(200)
            fp = os.path.join(DEST, "%s-%d.jpg" % (name, w))
            pg.screenshot(path=fp, full_page=True, type="jpeg", quality=85)
            res["%s-%d" % (name, w)] = {"file": fp, "console_errors": errs,
                "scrollW-clientW": pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")}
            ctx.close()
    b.close()
httpd.shutdown()
json.dump(res, open(os.path.join(DEST, "_result.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps({k: {"err": v["console_errors"], "sw": v["scrollW-clientW"]} for k, v in res.items()}, ensure_ascii=False))
