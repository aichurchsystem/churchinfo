# -*- coding: utf-8 -*-
"""결혼정보 A안 적용 + 전체 관리자 로그인(pjy323 / TJY323 / Church) — 2026-12-18 로컬·운영 검증
   ▸ family.html A안: 1440·390 캡처, 콘솔 오류 0, 가로 넘침 0
   ▸ 목록·검색·분류 필터·등록 버튼·등록 폼·상세 권한(비회원/승인 전/승인 후/관리자)
   ▸ 관리자 2계정: pjy323(관리자 화면 로그인), TJY323(회원 로그인 화면), Church/이메일 회귀
   ▸ 시험 글 3건·시험 회원 1명은 실제 Firestore에 만들고 끝나면 반드시 지웁니다.
   ▸ 비밀번호 값은 읽기만 하고 출력·저장하지 않습니다.
   ▸ 글은 한 건씩 [등록 → 관리자 승인] 순서로 만듭니다. (승인 전 글끼리 번호가 겹치는 문제는 기존 코드에 있음 — 보고 참고)
"""
import json, os, sys, time, threading, functools, http.server, socketserver, urllib.request, urllib.error
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "_shots-결혼정보-A안-적용-20261218")
PORT = 8844
BASE = "http://127.0.0.1:%d/" % PORT
KEY = "AIzaSyCcWtmSWy1QFXv7R7S7umJzJ4BNvnwmxn4"
PROJECT = "churchinfo-team"
PHOTO = os.path.join(ROOT, "_shots-3건-20261218", "_test-photo.jpg")

PJY_ID, PJY_PW = "", ""
for line in open("/workspace/private/churchinfo-admin-login.txt", encoding="utf-8").read().splitlines():
    if line.strip().startswith("ID"): PJY_ID = line.split(":", 1)[1].strip()
    if line.strip().startswith("PW"): PJY_PW = line.split(":", 1)[1].strip()
OLD_EMAIL = "admin@churchinfo.kr"
OLD_DEFAULT_INPUT = "1004"
OLD_DEFAULT_PW = "1004-churchinfo"

MEM_ID = "test1218z"
MEM_PW = "test1234"
MEM_NAME = "시험성도"
POSTS = [
    dict(title="목회자 가정을 위한 결혼 준비 안내", div="자녀", marital="초혼", gender="여", writer="교회정보팀",
         birth="1992-05-10", edu="대학교 졸업", contact="info@example.com", addr="서울 서초구",
         church="백석총회 교회정보팀", pastor="김종용", presby="서울강동노회",
         spouse="신앙이 돈독한 분", intro="목회자 가정을 위한 결혼 준비 안내 예시 글입니다.", etc="문의: 교회정보팀", date="2026-12-12"),
    dict(title="신실한 자매님과의 인연을 기다립니다", div="결혼정보", marital="초혼", gender="여", writer="성실",
         birth="1991-03-14", edu="석사 졸업", contact="sister@example.com", addr="서울 강남구",
         church="시험교회", pastor="시험목사", presby="서울강동노회",
         spouse="가정적이고 신실한 분", intro="자기소개 시험 내용입니다.", etc="-", date="2026-12-16"),
    dict(title="믿음 안에서 만나기를 소망하는 형제입니다", div="결혼정보", marital="초혼", gender="남", writer="은혜",
         birth="1989-11-02", edu="대학교 졸업", contact="test@example.com", addr="서울 광진구",
         church="시험교회", pastor="시험목사", presby="서울강동노회",
         spouse="신앙이 돈독하고 밝은 분", intro="자기소개 시험 내용입니다. 신앙 생활 10년.", etc="자격증: 없음", date="2026-12-18"),
]
TITLES = [p["title"] for p in POSTS]

def admin_token(email=OLD_EMAIL, pw=OLD_DEFAULT_PW):
    req = urllib.request.Request("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + KEY,
        data=json.dumps({"email": email, "password": pw, "returnSecureToken": True}).encode(),
        headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)["idToken"]

def fs(method, path, tok, fields=None, mask=None):
    url = "https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/%s" % (PROJECT, path)
    if mask: url += "?" + "&".join("updateMask.fieldPaths=" + m for m in mask)
    data = None
    if fields is not None:
        out = {}
        for k, v in fields.items():
            out[k] = {"booleanValue": v} if isinstance(v, bool) else {"stringValue": v}
        data = json.dumps({"fields": out}).encode()
    req = urllib.request.Request(url, data=data, headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json"}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return 200, json.load(r)
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or "{}")

def fs_list(col, tok):
    out, page = [], ""
    while True:
        url = "https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/%s?pageSize=100%s" % (PROJECT, col, ("&pageToken=" + page) if page else "")
        req = urllib.request.Request(url, headers={"Authorization": "Bearer " + tok})
        with urllib.request.urlopen(req, timeout=30) as r:
            d = json.load(r)
        out += d.get("documents", [])
        page = d.get("nextPageToken", "")
        if not page: break
    return out

def val(doc):
    return {k: list(v.values())[0] for k, v in doc.get("fields", {}).items()}

def cleanup(tok):
    removed = []
    for d in fs_list("posts", tok):
        v = val(d)
        if v.get("board") == "family" and v.get("title") in TITLES:
            name = d["name"].split("/documents/")[-1]
            code, _ = fs("DELETE", name, tok)
            removed.append("%s(%s)" % (name, code))
    for p in ["members/" + MEM_ID, "memberProfiles/" + MEM_ID]:
        code, _ = fs("GET", p, tok)
        if code == 200:
            c2, _ = fs("DELETE", p, tok); removed.append("%s(%s)" % (p, c2))
    return removed

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

report = {"checks": {}, "console": {}, "overflow": {}, "shots": []}
OVER_JS = """() => { const vw = document.documentElement.clientWidth; const out = [];
  document.querySelectorAll('body *').forEach(el => { const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    if (r.right > vw + 0.5 || r.left < -0.5) { const st = getComputedStyle(el);
      if (st.position === 'fixed' || st.visibility === 'hidden' || st.display === 'none') return;
      out.push(el.tagName + '.' + String(el.className).slice(0, 40)); } });
  return { vw, sw: document.documentElement.scrollWidth, offenders: out.slice(0, 8) }; }"""

def attach(page, key):
    errs = []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append(str(e)))
    report["console"][key] = errs
    return errs

def shot(page, name, full=True):
    p = os.path.join(OUT, name)
    page.screenshot(path=p, full_page=full, type="jpeg", quality=88)
    report["shots"].append(os.path.basename(p))
    return p

def over(page, key):
    o = page.evaluate(OVER_JS)
    report["overflow"][key] = {"scrollW-clientW": o["sw"] - o["vw"], "offenders": o["offenders"]}
    return o["sw"] - o["vw"]

def row_texts(page):
    return page.evaluate("() => [...document.querySelectorAll('#board table.tbl tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")

tok = admin_token()
print("사전 정리:", cleanup(tok))

socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

with sync_playwright() as pw:
    browser = pw.chromium.launch()

    # ── 1. 관리자: pjy323 으로 관리자 화면 로그인 ──
    actx = browser.new_context(viewport={"width": 1440, "height": 950})
    actx.on("dialog", lambda d: d.accept())
    ad = actx.new_page(); attach(ad, "A-admin-pjy323")
    ad.goto(BASE + "admin.html", wait_until="load"); ad.wait_for_timeout(1600)
    ad.fill("#al_id", PJY_ID); ad.fill("#al_pw", PJY_PW)
    ad.click("#al_btn")
    try:
        ad.wait_for_selector("[data-tab='pending']", timeout=25000)
    except Exception as e:
        report["checks"]["pjy323-관리자로그인-실패"] = ad.evaluate("() => document.getElementById('al_err') ? document.getElementById('al_err').innerText : document.body.innerText.slice(0,300)")
    ad.wait_for_timeout(1200)
    report["checks"]["pjy323-관리자화면-보임"] = ad.evaluate("() => !!document.querySelector('[data-tab]') && document.body.innerText.indexOf('관리자 화면')>=0")
    shot(ad, "10-관리자-pjy323-관리자화면-1440.jpg")
    ad.click("[data-tab='members']"); ad.wait_for_timeout(900)
    report["checks"]["관리자-회원목록"] = ad.evaluate("() => [...document.querySelectorAll('.atbl tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
    report["checks"]["관리자-회원목록-관리자표시"] = ad.evaluate("() => [...document.querySelectorAll('.atbl tbody tr')].filter(r=>r.innerText.indexOf('전체 관리자')>=0).length")
    report["checks"]["관리자-관리자계정-삭제버튼없음"] = ad.evaluate("() => [...document.querySelectorAll('.atbl tbody tr')].filter(r=>r.innerText.indexOf('전체 관리자')>=0).every(r=>!r.querySelector('[data-mdel]'))")
    shot(ad, "11-관리자-회원관리-전체관리자-1440.jpg")

    # ── 2. 시험 글 3건: 비회원 등록 폼으로 등록 → 관리자 승인 (한 건씩) ──
    wctx = browser.new_context(viewport={"width": 1440, "height": 950})
    w = wctx.new_page(); attach(w, "W-write")
    for i, p in enumerate(POSTS, start=1):
        w.goto(BASE + "write.html?b=family", wait_until="load")
        w.wait_for_selector("#writeForm", timeout=20000); w.wait_for_timeout(400)
        if i == 1:
            report["checks"]["등록폼-제목"] = w.title()
            report["checks"]["등록폼-h1"] = w.evaluate("() => { const h=document.querySelector('#writeForm'); const prev=h.previousElementSibling; return document.querySelector('.whead h1') ? document.querySelector('.whead h1').innerText : (document.body.innerText.split('\\n').find(x=>x.indexOf('등록')>=0)||''); }")
            report["checks"]["등록폼-항목"] = w.evaluate("() => [...document.querySelectorAll('#writeForm .frow > label')].map(e=>e.innerText.replace(/\\s+/g,' ').trim())")
            shot(w, "05-등록폼-결혼정보-1440.jpg")
        w.fill("#f_title", p["title"])
        w.select_option("#f_div", label=p["div"])
        w.select_option("#f_marital", label=p["marital"])
        w.select_option("#f_gender", label=p["gender"])
        w.fill("#f_writer", p["writer"]); w.fill("#f_birth", p["birth"]); w.fill("#f_edu", p["edu"])
        w.fill("#f_contact", p["contact"]); w.fill("#f_addr", p["addr"]); w.fill("#f_church", p["church"])
        w.fill("#f_pastor", p["pastor"]); w.select_option("#f_presby", label=p["presby"])
        w.fill("#f_spouse", p["spouse"]); w.fill("#f_intro", p["intro"]); w.fill("#f_etc", p["etc"])
        w.set_input_files("#f_photo", PHOTO); w.wait_for_timeout(900)
        w.fill("#f_pw", "1234"); w.check("#f_agree")
        w.click("#submitBtn"); w.wait_for_timeout(2600)
        done = w.evaluate("() => document.getElementById('form') ? document.getElementById('form').innerText.replace(/\\s+/g,' ') : document.body.innerText.replace(/\\s+/g,' ')")
        if i == 1:
            report["checks"]["등록완료-안내"] = done[:200]
            report["checks"]["등록완료-문구"] = ("등록되었습니다" in done) and ("관리자 확인 후 게시됩니다" in done)
            shot(w, "06-등록완료-안내-1440.jpg")
        # 관리자: 승인 대기 → 승인
        ad.goto(BASE + "admin.html#pending", wait_until="load"); ad.wait_for_timeout(2600)
        if not ad.query_selector("[data-ap='family|%d']" % i):
            ad.reload(wait_until="load"); ad.wait_for_timeout(2600)
            if ad.query_selector("[data-tab='pending']"): ad.click("[data-tab='pending']"); ad.wait_for_timeout(500)
        has_btn = ad.query_selector("[data-ap='family|%d']" % i)
        report["checks"].setdefault("승인대기-버튼-확인", []).append((i, bool(has_btn)))
        if has_btn:
            ad.click("[data-ap='family|%d']" % i); ad.wait_for_timeout(2300)
        # 날짜 맞춤 (관리자 권한으로 날짜만 갱신)
        code, _ = fs("PATCH", "posts/family-%d" % i, tok, {"date": p["date"]}, mask=["date"])
        report["checks"].setdefault("날짜조정", []).append((i, code))
    wctx.close()

    # ── 3. 관리자(pjy323) 세션: 게시글 관리 → 결혼정보 목록 → 상세 ──
    ad.goto(BASE + "admin.html#posts", wait_until="load"); ad.wait_for_timeout(2600)
    if ad.query_selector("[data-tab='posts']"): ad.click("[data-tab='posts']"); ad.wait_for_timeout(600)
    if ad.query_selector("[data-b='family']"): ad.click("[data-b='family']"); ad.wait_for_timeout(800)
    report["checks"]["관리자-게시글관리-결혼정보"] = ad.evaluate("() => [...document.querySelectorAll('.atbl tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim()).slice(0,8)")
    shot(ad, "12-관리자-게시글관리-결혼정보-1440.jpg")
    ad.goto(BASE + "family.html", wait_until="load"); ad.wait_for_timeout(2600)
    report["checks"]["관리자-결혼정보-목록-행"] = row_texts(ad)
    report["checks"]["관리자-결혼정보-로그인표시"] = ad.evaluate("() => document.querySelector('.bn-util') ? document.querySelector('.bn-util').innerText.replace(/\\s+/g,' ').trim() : ''")
    over(ad, "관리자-목록-1440")
    shot(ad, "13-관리자-결혼정보-목록-1440.jpg")
    ad.goto(BASE + "item.html?b=family&no=3", wait_until="load"); ad.wait_for_timeout(3200)
    report["checks"]["관리자-결혼정보-상세-열림"] = ad.evaluate("() => { const d=document.getElementById('detail'); return d ? d.innerText.replace(/\\s+/g,' ').slice(0,260) : ''; }")
    report["checks"]["관리자-상세-제목포함"] = ad.evaluate("() => document.getElementById('detail').innerText.indexOf('믿음 안에서 만나기를 소망하는 형제입니다')>=0")
    report["checks"]["관리자-상세-연락처보임"] = ad.evaluate("() => document.getElementById('detail').innerText.indexOf('test@example.com')>=0")
    over(ad, "관리자-상세-1440")
    shot(ad, "14-관리자-결혼정보-상세-1440.jpg")
    ad.set_viewport_size({"width": 390, "height": 844}); ad.wait_for_timeout(500)
    over(ad, "관리자-상세-390")
    shot(ad, "15-관리자-결혼정보-상세-390.jpg")
    ad.set_viewport_size({"width": 1440, "height": 950}); ad.wait_for_timeout(300)

    # ── 4. 비회원 컨텍스트: A안 최종 캡처(1440·390), 검색·필터·등록 버튼·제목 클릭 ──
    anon_ctx = browser.new_context(viewport={"width": 1440, "height": 950})
    an = anon_ctx.new_page(); attach(an, "B-anon")
    an.goto(BASE + "family.html", wait_until="load"); an.wait_for_timeout(3000)
    rows = row_texts(an)
    report["checks"]["비회원-목록-행"] = rows
    report["checks"]["비회원-목록-열"] = an.evaluate("() => [...document.querySelectorAll('#board table.tbl thead th')].map(e=>e.innerText)")
    report["checks"]["A안-히어로-카피"] = an.evaluate("() => document.querySelector('.fa-hero').innerText.replace(/\\s+/g,' ').trim().slice(0,200)")
    report["checks"]["A안-요소"] = an.evaluate("""() => ({
        hero: !!document.querySelector('.fa-hero'),
        bg: getComputedStyle(document.querySelector('.fa-bg')).backgroundImage.indexOf('wedding-hero-1.jpg')>=0,
        guide: document.querySelectorAll('.fa-guide4 .fa-gd').length,
        band: !!document.querySelector('.fa-band'),
        sheet: !!document.querySelector('.fa-sheetcard'),
        bodyBg: getComputedStyle(document.body).backgroundColor,
        bodyFont: getComputedStyle(document.body).fontSize,
        listheadHidden: (()=>{const e=document.querySelector('.fa-board .listhead'); return e ? getComputedStyle(e).display : 'none';})()
      })""")
    over(an, "비회원-목록-1440")
    shot(an, "01-결혼정보-A안-1440.jpg")
    # 검색
    an.fill("input[data-f='q']", "자매"); an.click("[data-act='search']"); an.wait_for_timeout(600)
    report["checks"]["검색-자매"] = row_texts(an)
    shot(an, "16-검색-자매-1440.jpg", full=False)
    an.fill("input[data-f='q']", ""); an.click("[data-act='search']"); an.wait_for_timeout(600)
    report["checks"]["검색-초기화"] = len(row_texts(an))
    # 분류 필터
    an.select_option("#flt_family_div", label="자녀"); an.wait_for_timeout(600)
    report["checks"]["필터-자녀"] = row_texts(an)
    shot(an, "17-분류필터-자녀-1440.jpg", full=False)
    an.select_option("#flt_family_div", label="전체 분류"); an.wait_for_timeout(600)
    report["checks"]["필터-전체"] = len(row_texts(an))
    # 등록 버튼
    report["checks"]["등록버튼"] = an.evaluate("() => { const a=document.querySelector('#board .toolbar a.btn'); return a ? {t:a.innerText.trim(), h:a.getAttribute('href'), color:getComputedStyle(a).color} : null; }")
    report["checks"]["히어로-등록하기"] = an.evaluate("() => [...document.querySelectorAll('.fa-cta a')].map(a=>[a.innerText.trim(), a.getAttribute('href')])")
    report["checks"]["하단밴드-등록하기"] = an.evaluate("() => { const a=document.querySelector('.fa-band a'); return a ? [a.innerText.trim(), a.getAttribute('href')] : null; }")
    # 390 캡처
    an.set_viewport_size({"width": 390, "height": 844}); an.wait_for_timeout(500)
    over(an, "비회원-목록-390")
    shot(an, "02-결혼정보-A안-390.jpg")
    an.fill("input[data-f='q']", "형제"); an.click("[data-act='search']"); an.wait_for_timeout(600)
    report["checks"]["390-검색-형제"] = row_texts(an)
    an.fill("input[data-f='q']", ""); an.click("[data-act='search']"); an.wait_for_timeout(500)
    an.set_viewport_size({"width": 1440, "height": 950}); an.wait_for_timeout(300)
    # 등록 버튼 → 등록 폼
    an.click("#board .toolbar a.btn"); an.wait_for_timeout(1800)
    report["checks"]["등록버튼-이동"] = {"url": an.url.split("/")[-1], "form": an.evaluate("() => !!document.getElementById('writeForm')")}
    # 비회원 제목 클릭 → 회원가입
    an.goto(BASE + "family.html", wait_until="load"); an.wait_for_timeout(2200)
    an.click("#board table.tbl tbody td.ti a"); an.wait_for_timeout(2500)
    report["checks"]["비회원-제목클릭-URL"] = an.url.split("/")[-1][:120]
    report["checks"]["비회원-제목클릭-회원가입탭"] = an.evaluate("() => { const t=document.getElementById('tabJoin'); return !!t && t.getAttribute('aria-selected')==='true'; }")
    shot(an, "18-비회원-제목클릭-회원가입-1440.jpg")
    anon_ctx.close()

    # ── 5. 승인 전 회원 → 상세 차단 → 관리자 승인 → 자동 열림 ──
    mctx = browser.new_context(viewport={"width": 1440, "height": 950})
    m = mctx.new_page(); attach(m, "C-member")
    m.goto(BASE + "join.html", wait_until="load"); m.wait_for_timeout(1500)
    m.fill("#j_name", MEM_NAME); m.fill("#j_church", "시험교회"); m.fill("#j_presby", "서울강동노회")
    m.fill("#j_tel", "010-0000-0000"); m.fill("#j_id", MEM_ID); m.fill("#j_pw", MEM_PW); m.fill("#j_pw2", MEM_PW)
    m.check("#j_agree"); m.click("#joinForm button[type=submit]")
    m.wait_for_selector("#joinDone:not([hidden])", timeout=20000); m.wait_for_timeout(600)
    report["checks"]["가입직후-로그인"] = m.evaluate("() => { const a=CIUI.Store.auth(); return a ? {id:a.id, status:a.status} : null; }")
    m.goto(BASE + "family.html", wait_until="load"); m.wait_for_timeout(2400)
    report["checks"]["승인전회원-목록-행수"] = len(row_texts(m))
    m.goto(BASE + "item.html?b=family&no=3", wait_until="load"); m.wait_for_timeout(2800)
    report["checks"]["승인전-상세-차단문구"] = m.evaluate("() => document.getElementById('detail').innerText.replace(/\\s+/g,' ').slice(0,160)")
    report["checks"]["승인전-상세-제목안보임"] = m.evaluate("() => document.getElementById('detail').innerText.indexOf('믿음 안에서 만나기를 소망하는 형제입니다')<0")
    shot(m, "19-승인전회원-상세차단-1440.jpg")
    # 관리자: 회원 승인
    ad.goto(BASE + "admin.html#members", wait_until="load"); ad.wait_for_timeout(2600)
    if ad.query_selector("[data-tab='members']"): ad.click("[data-tab='members']"); ad.wait_for_timeout(900)
    if ad.query_selector("[data-mok='%s']" % MEM_ID):
        ad.click("[data-mok='%s']" % MEM_ID); ad.wait_for_timeout(2200)
    try:
        m.wait_for_function("() => document.getElementById('detail') && document.getElementById('detail').innerText.indexOf('믿음 안에서 만나기를 소망하는 형제입니다')>=0", timeout=15000)
    except Exception as e:
        report["checks"]["승인후-자동열림-실패"] = str(e)[:160]
    m.wait_for_timeout(800)
    report["checks"]["승인후-상세-열림"] = m.evaluate("() => document.getElementById('detail').innerText.indexOf('믿음 안에서 만나기를 소망하는 형제입니다')>=0")
    report["checks"]["승인후-상세-연락처"] = m.evaluate("() => document.getElementById('detail').innerText.indexOf('test@example.com')>=0")
    shot(m, "20-승인후회원-상세열림-1440.jpg")
    mctx.close()

    # ── 6. TJY323 별칭으로 회원 로그인 화면에서 로그인 → 목록·상세·관리자 화면 ──
    tctx = browser.new_context(viewport={"width": 1440, "height": 950})
    t = tctx.new_page(); attach(t, "D-tjy323")
    t.goto(BASE + "family-login.html?tab=login", wait_until="load"); t.wait_for_timeout(1800)
    report["checks"]["TJY323-로그인탭-열림"] = t.evaluate("() => { const tb=document.getElementById('tabLogin'); return !!tb && tb.getAttribute('aria-selected')==='true'; }")
    t.fill("#loginId", "TJY323"); t.fill("#loginPw", PJY_PW); t.click("#loginForm button[type=submit]")
    t.wait_for_timeout(6500); t.wait_for_timeout(1500)
    report["checks"]["TJY323-로그인후-URL"] = t.url.split("/")[-1][:100]
    report["checks"]["TJY323-관리자상태"] = t.evaluate("() => ({admin: CIUI.Store.isAdmin(), auth: (CIUI.Store.auth()||{}).id||'', util: document.querySelector('.bn-util') ? document.querySelector('.bn-util').innerText.replace(/\\s+/g,' ').trim() : ''})")
    report["checks"]["TJY323-결혼정보-행수"] = len(row_texts(t))
    over(t, "TJY323-목록-1440")
    shot(t, "21-TJY323-로그인후-결혼정보-목록-1440.jpg")
    t.click("#board table.tbl tbody td.ti a"); t.wait_for_timeout(3000)
    report["checks"]["TJY323-상세-열림"] = t.evaluate("() => { const d=document.getElementById('detail'); return d ? d.innerText.replace(/\\s+/g,' ').slice(0,140) : ''; }")
    shot(t, "22-TJY323-결혼정보-상세-1440.jpg")
    t.goto(BASE + "admin.html", wait_until="load"); t.wait_for_timeout(2800)
    report["checks"]["TJY323-관리자화면-보임"] = t.evaluate("() => !!document.querySelector('[data-tab]') && document.body.innerText.indexOf('관리자 화면')>=0")
    tctx.close()

    # ── 7. 기존 관리자 로그인 회귀 + 오답 거부 ──
    for label, ident, pw in [("Church-1004", "Church", OLD_DEFAULT_INPUT), ("이메일-기본비번", OLD_EMAIL, OLD_DEFAULT_PW)]:
        c = browser.new_context(viewport={"width": 1440, "height": 950})
        pg = c.new_page(); attach(pg, label)
        pg.goto(BASE + "admin.html", wait_until="load"); pg.wait_for_timeout(1600)
        pg.fill("#al_id", ident); pg.fill("#al_pw", pw); pg.click("#al_btn")
        try:
            pg.wait_for_selector("[data-tab='pending']", timeout=25000); ok = True
        except Exception:
            ok = False
        report["checks"]["회귀-관리자로그인-" + label] = ok
        c.close()

    c = browser.new_context(viewport={"width": 1440, "height": 950})
    pg = c.new_page(); attach(pg, "오답시험")
    pg.goto(BASE + "admin.html", wait_until="load"); pg.wait_for_timeout(1600)
    pg.fill("#al_id", PJY_ID); pg.fill("#al_pw", "wrong-pw-0000"); pg.click("#al_btn")
    pg.wait_for_timeout(3500)
    report["checks"]["pjy323-오답-거부"] = pg.evaluate("() => ({err: document.getElementById('al_err') ? document.getElementById('al_err').innerText : '', stillLogin: !!document.getElementById('al_id')})")
    c.close()

    browser.close()

tok = admin_token()
report["checks"]["뒤처리-삭제"] = cleanup(tok)
rest_posts = fs_list("posts", tok); rest_members = fs_list("members", tok)
report["checks"]["뒤처리-남은글"] = len(rest_posts)
report["checks"]["뒤처리-회원"] = [(val(d).get("id"), val(d).get("status"), val(d).get("role")) for d in rest_members]
httpd.shutdown()

json.dump(report, open(os.path.join(OUT, "verify-report.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps(report["checks"], ensure_ascii=False, indent=1))
print("--- console errors:", {k: v for k, v in report["console"].items() if v})
print("--- overflow:", {k: v for k, v in report["overflow"].items() if v["scrollW-clientW"] != 0})
print("shots:", len(report["shots"]))
