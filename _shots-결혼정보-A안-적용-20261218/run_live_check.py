# -*- coding: utf-8 -*-
"""배포 후 https://churchinfo.kr 라이브 확인 + 최종 캡처 (시험 데이터를 만들지 않음 · 읽기만)"""
import os, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "_shots-결혼정보-A안-적용-20261218")
BASE = "https://churchinfo.kr/"

PJY_ID, PJY_PW = "", ""
for line in open("/workspace/private/churchinfo-admin-login.txt", encoding="utf-8").read().splitlines():
    if line.strip().startswith("ID"): PJY_ID = line.split(":", 1)[1].strip()
    if line.strip().startswith("PW"): PJY_PW = line.split(":", 1)[1].strip()

OVER_JS = """() => { const vw = document.documentElement.clientWidth; const out = [];
  document.querySelectorAll('body *').forEach(el => { const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    if (r.right > vw + 0.5 || r.left < -0.5) { const st = getComputedStyle(el);
      if (st.position === 'fixed' || st.visibility === 'hidden' || st.display === 'none') return;
      out.push(el.tagName + '.' + String(el.className).slice(0, 40)); } });
  return { vw, sw: document.documentElement.scrollWidth, offenders: out.slice(0, 8) }; }"""

res = {"checks": {}, "console": {}, "overflow": {}, "shots": []}

def attach(pg, key):
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    res["console"][key] = errs

def shot(pg, name, full=True):
    pg.screenshot(path=os.path.join(OUT, name), full_page=full, type="jpeg", quality=88)
    res["shots"].append(name)

with sync_playwright() as pw:
    b = pw.chromium.launch()

    # 1) 첫 화면 + 결혼정보 (비회원) 1440 · 390
    for name, path, widths in [("index", "index.html", [1440]), ("family", "family.html", [1440, 390])]:
        for w in widths:
            ctx = b.new_context(viewport={"width": w, "height": 950 if w > 500 else 844})
            pg = ctx.new_page(); attach(pg, "live-%s-%d" % (name, w))
            pg.goto(BASE + path, wait_until="load"); pg.wait_for_timeout(3200)
            o = pg.evaluate(OVER_JS)
            res["overflow"]["live-%s-%d" % (name, w)] = {"scrollW-clientW": o["sw"] - o["vw"], "offenders": o["offenders"]}
            if name == "family":
                res["checks"]["라이브-결혼정보-A안"] = pg.evaluate("""() => ({
                    hero: !!document.querySelector('.fa-hero'),
                    guide: document.querySelectorAll('.fa-guide4 .fa-gd').length,
                    band: !!document.querySelector('.fa-band'),
                    title: document.querySelector('.fa-hero h1') ? document.querySelector('.fa-hero h1').innerText.replace(/\\s+/g,' ').trim() : '',
                    v22: [...document.scripts].some(s => (s.src||'').indexOf('2026121822')>=0) || [...document.querySelectorAll('link[rel=stylesheet]')].some(l=>l.href.indexOf('2026121822')>=0),
                    rows: document.querySelectorAll('#board table.tbl tbody tr').length,
                    emptyText: (document.querySelector('#board table.tbl tbody') || {}).innerText || ''
                })""")
                shot(pg, "30-배포후-실제-결혼정보-1440.jpg" if w == 1440 else "31-배포후-실제-결혼정보-390.jpg")
            else:
                res["checks"]["라이브-첫화면"] = pg.evaluate("""() => ({
                    v22: [...document.scripts].some(s => (s.src||'').indexOf('2026121822')>=0),
                    title: document.title,
                    bn: !!document.querySelector('.bn.home')
                })""")
                shot(pg, "32-배포후-실제-첫화면-1440.jpg")
            ctx.close()

    # 2) 라이브 관리자 로그인 (pjy323) → 관리자 화면
    ctx = b.new_context(viewport={"width": 1440, "height": 950})
    pg = ctx.new_page(); attach(pg, "live-admin-pjy323")
    pg.goto(BASE + "admin.html", wait_until="load"); pg.wait_for_timeout(1800)
    pg.fill("#al_id", PJY_ID); pg.fill("#al_pw", PJY_PW); pg.click("#al_btn")
    try:
        pg.wait_for_selector("[data-tab='pending']", timeout=25000)
        res["checks"]["라이브-pjy323-관리자로그인"] = True
    except Exception:
        res["checks"]["라이브-pjy323-관리자로그인"] = pg.evaluate("() => document.getElementById('al_err') ? document.getElementById('al_err').innerText : '실패'")
    pg.wait_for_timeout(1000)
    shot(pg, "33-배포후-관리자-pjy323-관리자화면-1440.jpg")
    pg.click("[data-tab='members']"); pg.wait_for_timeout(900)
    res["checks"]["라이브-회원관리-전체관리자"] = pg.evaluate("() => [...document.querySelectorAll('.atbl tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
    shot(pg, "34-배포후-관리자-회원관리-1440.jpg")
    ctx.close()

    # 3) 라이브 결혼정보 페이지가 회원가입 화면(잠금) 없이 바로 보이고, item 상세는 비회원이면 회원가입으로 가는지
    ctx = b.new_context(viewport={"width": 1440, "height": 950})
    pg = ctx.new_page(); attach(pg, "live-gate")
    pg.goto(BASE + "item.html?b=family&no=1", wait_until="load"); pg.wait_for_timeout(2600)
    res["checks"]["라이브-비회원-상세-이동"] = pg.url
    ctx.close()
    b.close()

json.dump(res, open(os.path.join(OUT, "live-report.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps(res["checks"], ensure_ascii=False, indent=1))
print("console:", {k: v for k, v in res["console"].items() if v})
print("overflow:", {k: v for k, v in res["overflow"].items() if v["scrollW-clientW"] != 0})
print("shots:", res["shots"])
