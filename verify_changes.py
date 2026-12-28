import json, os, sys, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "shots")
os.makedirs(OUT, exist_ok=True)
PORT = 8811
BASE = "http://127.0.0.1:%d/" % PORT

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

report = {"pages": {}, "problems": [], "console": {}}

PAGES = [
    ("index", "index.html"),
    ("building", "building.html"),
    ("local", "local.html"),
    ("mou", "mou.html"),
    ("write-building", "write.html?b=building"),
    ("write-mou", "write.html?b=mou"),
]

OVERFLOW_JS = """() => {
  const vw = document.documentElement.clientWidth;
  const out = [];
  document.querySelectorAll('body *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    if (r.right > vw + 0.5 || r.left < -0.5) {
      const st = getComputedStyle(el);
      if (st.position === 'fixed' || st.visibility === 'hidden' || st.display === 'none') return;
      out.push({tag: el.tagName, cls: el.className && String(el.className).slice(0,60), left: Math.round(r.left), right: Math.round(r.right)});
    }
  });
  return {vw: vw, docScrollW: document.documentElement.scrollWidth, offenders: out.slice(0, 10)};
}"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in (1440, 390):
        ctx = browser.new_context(viewport={"width": width, "height": 900}, device_scale_factor=1)
        for name, path in PAGES:
            page = ctx.new_page()
            errs, pe = [], []
            page.on("console", lambda m, errs=errs: errs.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e, pe=pe: pe.append(str(e)))
            try:
                page.goto(BASE + path, wait_until="load", timeout=25000)
                page.wait_for_timeout(1800)
            except Exception as e:
                report["problems"].append({"page": name, "width": width, "goto": str(e)})
                page.close(); continue
            info = {"url": page.url, "title": page.title(), "consoleErrors": errs, "pageErrors": pe}
            info["overflow"] = page.evaluate(OVERFLOW_JS)
            # key text assertions
            checks = {}
            if name == "index":
                body = page.inner_text("body")
                checks["card_local_text"] = "농어촌 교회 생산품 판매 지원" in body
                checks["biz03_text"] = "농어촌 생산품 판매 지원" in body and "생산품 판매와 사역을 도시 교회와 잇습니다" in body
                checks["no_먹거리"] = "먹거리" not in body
                checks["no_직거래"] = "직거래" not in body
            if name == "building":
                body = page.inner_text("body")
                checks["board_heading_data"] = page.evaluate("() => window.CI.boards.building.heading")
                checks["no_임대"] = "임대" not in body
                checks["filter_opts"] = page.eval_on_selector_all("#flt_building_div option", "els => els.map(e => e.value || e.textContent)")
                if page.query_selector("#flt_building_div"):
                    page.select_option("#flt_building_div", label="전세")
                    page.wait_for_timeout(600)
                    rows = page.eval_on_selector_all("#board table tbody tr", "els => els.map(e => e.innerText.replace(/\\s+/g,' ').trim())")
                    checks["filtered_rows_전세"] = rows
                    checks["filter_only_전세"] = all("전세" in r for r in rows) if rows and "등록된 게시글이 없습니다" not in rows[0] else True
                    page.screenshot(path=os.path.join(OUT, "verify-building-filter-%d.png" % width), full_page=True)
                    page.select_option("#flt_building_div", label="월세")
                    page.wait_for_timeout(600)
                    rows2 = page.eval_on_selector_all("#board table tbody tr", "els => els.map(e => e.innerText.replace(/\\s+/g,' ').trim())")
                    checks["filter_only_월세"] = all("월세" in r for r in rows2) if rows2 and "등록된 게시글이 없습니다" not in rows2[0] else True
                    checks["월세_rows"] = rows2
                    page.select_option("#flt_building_div", label="전체 거래")
                    page.wait_for_timeout(400)
            if name == "local":
                body = page.inner_text("body")
                checks["heading"] = "농어촌 교회 생산품 판매 지원" in body
                checks["subheading"] = "생산품 판매와 지원 소식" in body
                checks["no_먹거리"] = "먹거리" not in body
            if name == "mou":
                body = page.inner_text("body")
                opts = page.eval_on_selector_all("#flt_mou_div option", "els => els.map(e => e.textContent.trim())")
                checks["filter_opts"] = opts
                checks["all_new_fields"] = all(x in opts for x in ["행사·기념품", "성의", "전도용품", "자동차정비"])
                checks["seed_div"] = "행사·기념품" in body and "행사 용품" not in body
                page.eval_on_selector("#flt_mou_div", "el => { el.value='성의'; el.dispatchEvent(new Event('change', {bubbles:true})); }")
                page.wait_for_timeout(600)
                rows = page.eval_on_selector_all("#board table tbody tr", "els => els.map(e => e.innerText.replace(/\\s+/g,' ').trim())")
                checks["filter_성의_rows"] = rows
                page.eval_on_selector("#flt_mou_div", "el => { el.value=''; el.dispatchEvent(new Event('change', {bubbles:true})); }")
                page.wait_for_timeout(400)
            if name.startswith("write-"):
                opts = page.eval_on_selector_all("#form select", "els => els.map(e => ({name: e.name || e.id, opts: Array.from(e.options).map(o => o.textContent.trim())}))")
                checks["selects"] = opts
                if name == "write-building":
                    checks["deal_opts"] = any([x for x in o["opts"] if x != "선택해 주세요"] == ["매매", "전세", "월세"] for o in opts)
                else:
                    checks["div_opts"] = any([x for x in o["opts"] if x != "선택해 주세요"] == ["화훼", "성구", "행사·기념품", "방송·음향", "성의", "전도용품", "자동차정비", "기타"] for o in opts)
            info["checks"] = checks
            page.screenshot(path=os.path.join(OUT, "verify-%s-%d.png" % (name, width)), full_page=True)
            report["pages"]["%s@%d" % (name, width)] = info
            page.close()
        ctx.close()
    browser.close()

httpd.shutdown()

# summarize problems
for k, v in report["pages"].items():
    if v.get("consoleErrors"):
        report["problems"].append({"page": k, "console": v["consoleErrors"]})
    if v.get("pageErrors"):
        report["problems"].append({"page": k, "pageerror": v["pageErrors"]})
    ov = v.get("overflow") or {}
    if ov.get("docScrollW", 0) > ov.get("vw", 0):
        report["problems"].append({"page": k, "overflow": ov})
    for ck, cv in (v.get("checks") or {}).items():
        if isinstance(cv, bool) and not cv:
            report["problems"].append({"page": k, "check_failed": ck})

print(json.dumps(report, ensure_ascii=False, indent=1)[:12000])
