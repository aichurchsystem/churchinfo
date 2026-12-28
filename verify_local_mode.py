import json, threading, functools, http.server, socketserver, os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "shots")
PORT = 8813
BASE = "http://127.0.0.1:%d/" % PORT

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

res = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1440, "height": 1000})
    # 서버 없이(로컬 저장 모드) 시드 데이터로 필터 동작 확인
    ctx.route("**/assets/vendor/firebase-*.js", lambda r: r.abort())
    for name, path in [("building", "building.html"), ("mou", "mou.html")]:
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m, e=errs: e.append(m.text) if m.type == "error" else None)
        pg.goto(BASE + path, wait_until="load")
        pg.wait_for_timeout(1200)
        d = {"console": errs}
        if name == "building":
            d["rows_all"] = pg.eval_on_selector_all("#board table tbody tr", "els=>els.map(e=>e.innerText.replace(/\\s+/g,' ').trim())")
            pg.select_option("#flt_building_div", label="전세"); pg.wait_for_timeout(500)
            d["rows_전세"] = pg.eval_on_selector_all("#board table tbody tr", "els=>els.map(e=>e.innerText.replace(/\\s+/g,' ').trim())")
            pg.screenshot(path=os.path.join(OUT, "verify-local-building-전세-1440.png"), full_page=True)
            pg.select_option("#flt_building_div", label="월세"); pg.wait_for_timeout(500)
            d["rows_월세"] = pg.eval_on_selector_all("#board table tbody tr", "els=>els.map(e=>e.innerText.replace(/\\s+/g,' ').trim())")
            pg.screenshot(path=os.path.join(OUT, "verify-local-building-월세-1440.png"), full_page=True)
        else:
            d["rows_all"] = pg.eval_on_selector_all("#board table tbody tr", "els=>els.map(e=>e.innerText.replace(/\\s+/g,' ').trim())")
        res[name] = d
        pg.close()
    ctx.close(); b.close()
httpd.shutdown()
print(json.dumps(res, ensure_ascii=False, indent=1))
