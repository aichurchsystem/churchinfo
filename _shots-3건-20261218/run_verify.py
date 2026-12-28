# -*- coding: utf-8 -*-
"""교회정보팀 남은 세 가지 — 2026-12-18 로컬 검증·캡처
   ① 비회원 결혼정보 목록 ② 비회원 제목 클릭 → 회원가입 ③ 승인 전 회원 상세 차단
   ④ 승인 후 상세 자동 열림 ⑤ 목록 ‘등록’ 버튼(비회원·승인 전·승인 후)
   + 교회건물 제목 블록 비교 + 예시 글 65건 전/후(로컬 모드)
   실제 Firestore(churchinfo-team)에 시험 글 1건·시험 회원 1명을 만들고 끝나면 지웁니다."""
import json, os, sys, time, threading, functools, http.server, socketserver, subprocess
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "_shots-3건-20261218")
PORT = 8841
BASE = "http://127.0.0.1:%d/" % PORT
os.makedirs(OUT, exist_ok=True)

# 시험용 사진 (800x800 JPG)
PHOTO = os.path.join(OUT, "_test-photo.jpg")
im = Image.new("RGB", (800, 800), (214, 226, 240))
d = ImageDraw.Draw(im)
for i in range(800):
    d.line([(0, i), (800, i)], fill=(190 + i // 20, 210, 235 - i // 16))
d.rectangle([200, 180, 600, 620], outline=(60, 100, 150), width=8)
d.ellipse([320, 300, 480, 460], fill=(240, 220, 200))
im.save(PHOTO, "JPEG", quality=85)

OLD_DATA = subprocess.check_output(["git", "-C", ROOT, "show", "HEAD:assets/js/data.js"]).decode("utf-8")

MEM_ID = "test1218a"
MEM_PW = "test1234"
MEM_NAME = "시험성도"
POST_TITLE = "결혼정보 등록 시험 글 (검증용)"

KEY = "AIzaSyCcWtmSWy1QFXv7R7S7umJzJ4BNvnwmxn4"
PROJECT = "churchinfo-team"

def admin_token():
    import urllib.request
    req = urllib.request.Request("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + KEY,
        data=json.dumps({"email": "admin@churchinfo.kr", "password": "1004-churchinfo", "returnSecureToken": True}).encode(),
        headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r: return json.load(r)["idToken"]

def fs_list(col, tok):
    import urllib.request
    out, page = [], ""
    while True:
        url = "https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/%s?pageSize=100%s" % (PROJECT, col, ("&pageToken=" + page) if page else "")
        req = urllib.request.Request(url, headers={"Authorization": "Bearer " + tok})
        with urllib.request.urlopen(req, timeout=30) as r: d = json.load(r)
        out += d.get("documents", [])
        page = d.get("nextPageToken", "")
        if not page: break
    return out

def fs_delete(path, tok):
    import urllib.request, urllib.error
    req = urllib.request.Request("https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/%s" % (PROJECT, path),
        headers={"Authorization": "Bearer " + tok}, method="DELETE")
    try:
        with urllib.request.urlopen(req, timeout=30) as r: return r.status
    except urllib.error.HTTPError as e:
        return e.code

def cleanup_test_data():
    import urllib.request, urllib.error
    tok = admin_token()
    removed = []
    for d in fs_list("posts", tok):
        f = d.get("fields", {})
        title = f.get("title", {}).get("stringValue", "")
        if POST_TITLE in title:
            removed.append(d["name"].split("/documents/")[-1]); fs_delete(d["name"].split("/documents/")[-1], tok)
    for p in ["members/" + MEM_ID, "memberProfiles/" + MEM_ID]:
        code = fs_delete(p, tok)
        if code == 200: removed.append(p)
    return removed

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

print("사전 정리:", cleanup_test_data())

socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

OVER_JS = """() => { const vw = document.documentElement.clientWidth; const out = [];
  document.querySelectorAll('body *').forEach(el => { const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    if (r.right > vw + 0.5 || r.left < -0.5) { const st = getComputedStyle(el);
      if (st.position === 'fixed' || st.visibility === 'hidden' || st.display === 'none') return;
      out.push(el.tagName + '.' + String(el.className).slice(0, 40)); } });
  return { vw, sw: document.documentElement.scrollWidth, offenders: out.slice(0, 8) }; }"""

report = {"shots": [], "checks": {}, "console": {}, "overflow": {}}

def attach(page, key):
    errs, pe = [], []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: pe.append(str(e)))
    report["console"][key] = errs + pe
    return errs

def shot(page, name, full=True):
    p = os.path.join(OUT, name)
    page.screenshot(path=p, full_page=full, type="jpeg", quality=88)
    report["shots"].append(os.path.basename(p))

def over(page, key):
    o = page.evaluate(OVER_JS)
    report["overflow"][key] = {"scrollW-clientW": o["sw"] - o["vw"], "offenders": o["offenders"]}
    return o["sw"] - o["vw"]

with sync_playwright() as pw:
    browser = pw.chromium.launch()

    # ── A. 비회원: 등록 폼(빈 화면) → 사진 없이 막힘 → 사진 넣고 등록 완료 ──
    a_ctx = browser.new_context(viewport={"width": 1440, "height": 950})
    a = a_ctx.new_page(); attach(a, "A-write-1440")
    a.goto(BASE + "write.html?b=family", wait_until="load"); a.wait_for_timeout(1500)
    shot(a, "01-등록폼-비어있음-1440.jpg")
    over(a, "01-등록폼-1440")
    report["checks"]["등록폼-제목"] = a.title()
    report["checks"]["등록폼-항목"] = a.evaluate("() => [...document.querySelectorAll('#writeForm .frow > label')].map(e=>e.innerText.replace(/\\s+/g,' ').trim())")
    a.set_viewport_size({"width": 390, "height": 950}); a.wait_for_timeout(400)
    shot(a, "01-등록폼-비어있음-390.jpg"); over(a, "01-등록폼-390")
    a.set_viewport_size({"width": 1440, "height": 950}); a.wait_for_timeout(300)

    a.fill("#f_title", POST_TITLE)
    a.select_option("#f_div", label="결혼정보")
    a.select_option("#f_marital", label="초혼")
    a.select_option("#f_gender", label="여")
    a.fill("#f_writer", "시험작성자")
    a.fill("#f_birth", "1990-01-01")
    a.fill("#f_edu", "대학교 졸업")
    a.fill("#f_contact", "test@example.com")
    a.fill("#f_addr", "서울 광진구")
    a.fill("#f_church", "시험교회")
    a.fill("#f_pastor", "시험목사")
    a.select_option("#f_presby", label="서울강동노회")
    a.fill("#f_spouse", "신앙이 돈독하고 가정적인 분")
    a.fill("#f_intro", "자기소개 시험 내용입니다. 신앙 생활 10년.")
    a.fill("#f_etc", "자격증: 없음")
    a.fill("#f_pw", "1234")
    a.check("#f_agree")
    # 사진 없이 등록 → 막힘
    a.click("#submitBtn"); a.wait_for_timeout(700)
    report["checks"]["사진없이-막힘-안내보임"] = a.evaluate("() => { const e=document.getElementById('err_photo'); return !!e && !e.hidden && e.innerText.indexOf('사진을 꼭 올려 주세요')>=0; }")
    report["checks"]["사진없이-URL유지"] = a.url.endswith("write.html?b=family")
    shot(a, "02-사진없이-등록-막힘-1440.jpg")
    # 사진 넣고 등록
    a.set_input_files("#f_photo", PHOTO)
    a.wait_for_timeout(1200)
    report["checks"]["사진-미리보기보임"] = a.evaluate("() => { const t=document.getElementById('thumb_photo'); return !!t && !t.hidden && !!t.querySelector('img').src; }")
    shot(a, "02b-사진-미리보기-1440.jpg")
    a.click("#submitBtn"); a.wait_for_timeout(3000)
    done_txt = a.evaluate("() => document.getElementById('form').innerText.replace(/\\s+/g,' ')")
    report["checks"]["등록완료-안내"] = done_txt
    report["checks"]["등록완료-문구포함"] = ("등록되었습니다" in done_txt) and ("관리자 확인 후 게시됩니다" in done_txt)
    shot(a, "03-등록완료-안내-1440.jpg")
    a.set_viewport_size({"width": 390, "height": 950}); a.wait_for_timeout(400)
    shot(a, "03-등록완료-안내-390.jpg"); over(a, "03-등록완료-390")
    a.close(); a_ctx.close()

    # ── B. 관리자: 시험 글 승인 ──
    ad_ctx = browser.new_context(viewport={"width": 1440, "height": 950})
    ad_ctx.on("dialog", lambda d: d.accept())
    ad = ad_ctx.new_page(); attach(ad, "B-admin")
    ad.goto(BASE + "admin.html", wait_until="load"); ad.wait_for_timeout(1500)
    ad.fill("#al_id", "Church"); ad.fill("#al_pw", "1004"); ad.click("button[type=submit]")
    ad.wait_for_selector("[data-tab='pending']", timeout=20000); ad.wait_for_timeout(500)
    report["checks"]["관리자-승인대기글"] = ad.evaluate("() => [...document.querySelectorAll('[data-ap]')].map(b=>b.getAttribute('data-ap'))")
    ad.click("[data-ap='family|1']")
    ad.wait_for_timeout(2500)
    report["checks"]["관리자-승인후-대기글"] = ad.evaluate("() => [...document.querySelectorAll('[data-ap]')].map(b=>b.getAttribute('data-ap'))")

    # ── C. 비회원: 목록(한 줄 보임) → 제목 클릭 → 회원가입 ──
    anon_ctx = browser.new_context(viewport={"width": 1440, "height": 950})
    an = anon_ctx.new_page(); attach(an, "C-family-anon-1440")
    an.goto(BASE + "family.html", wait_until="load"); an.wait_for_timeout(2500)
    body = an.evaluate("() => document.body.innerText.replace(/\\s+/g,' ')")
    rows = an.evaluate("() => [...document.querySelectorAll('#board table.tbl tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
    report["checks"]["비회원-목록-헤더"] = an.evaluate("() => [...document.querySelectorAll('#board table.tbl thead th')].map(e=>e.innerText)")
    report["checks"]["비회원-목록-행"] = rows
    report["checks"]["비회원-목록-로그인막대없음"] = an.evaluate("() => !document.querySelector('.gatebar')")
    report["checks"]["비회원-목록-개인정보비노출"] = ("test@example.com" not in body) and ("광진구" not in body) and ("생년월일" not in body)
    report["checks"]["비회원-목록-등록버튼"] = an.evaluate("() => { const b=[...document.querySelectorAll('#board .toolbar a.btn')].map(x=>({t:x.innerText, h:x.getAttribute('href'), box:(r=>({x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}))(x.getBoundingClientRect())})); return b; }")
    shot(an, "04-비회원-목록-1440.jpg"); over(an, "04-비회원-목록-1440")
    an.set_viewport_size({"width": 390, "height": 950}); an.wait_for_timeout(400)
    shot(an, "04-비회원-목록-390.jpg"); over(an, "04-비회원-목록-390")
    an.set_viewport_size({"width": 1440, "height": 950}); an.wait_for_timeout(300)
    # 목록에서 등록 버튼 자리·크기 비교용(다른 게시판 글쓰기 버튼)
    an.goto(BASE + "recruit.html", wait_until="load"); an.wait_for_timeout(1800)
    report["checks"]["다른게시판-글쓰기버튼"] = an.evaluate("() => [...document.querySelectorAll('#board .toolbar a.btn')].map(x=>({t:x.innerText, box:(r=>({x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}))(x.getBoundingClientRect())}))")
    an.goto(BASE + "family.html", wait_until="load"); an.wait_for_timeout(2000)
    # 비회원이 제목 클릭 → 회원가입 창
    an.click("#board table.tbl tbody td.ti a"); an.wait_for_timeout(2500)
    report["checks"]["비회원-제목클릭-URL"] = an.url
    report["checks"]["비회원-제목클릭-회원가입탭"] = an.evaluate("() => { const t=document.getElementById('tabJoin'); return !!t && t.getAttribute('aria-selected')==='true'; }")
    report["checks"]["비회원-제목클릭-가입폼보임"] = an.evaluate("() => { const f=document.getElementById('joinForm'); return !!f && !f.hidden && f.offsetHeight>0; }")
    shot(an, "05-비회원-제목클릭-회원가입-1440.jpg"); over(an, "05-비회원-제목클릭-1440")
    an.set_viewport_size({"width": 390, "height": 950}); an.wait_for_timeout(400)
    shot(an, "05-비회원-제목클릭-회원가입-390.jpg"); over(an, "05-비회원-제목클릭-390")
    # 비회원 등록 버튼 → 등록 화면 열림
    an.set_viewport_size({"width": 1440, "height": 950}); an.wait_for_timeout(200)
    an.goto(BASE + "family.html", wait_until="load"); an.wait_for_timeout(2000)
    an.click("#board .toolbar a.btn"); an.wait_for_timeout(1800)
    report["checks"]["비회원-등록버튼-결과"] = {"url": an.url, "hasForm": an.evaluate("() => !!document.getElementById('writeForm')")}
    an.close(); anon_ctx.close()

    # ── D. 회원가입(즉시 로그인·승인대기) → 승인 전 상세 차단 ──
    m_ctx = browser.new_context(viewport={"width": 1440, "height": 950})
    m = m_ctx.new_page(); attach(m, "D-member")
    loads = []
    m.on("load", lambda: loads.append(time.time()))
    m.goto(BASE + "join.html", wait_until="load"); m.wait_for_timeout(1200)
    m.fill("#j_name", MEM_NAME); m.fill("#j_church", "시험교회"); m.fill("#j_presby", "서울강동노회")
    m.fill("#j_tel", "010-0000-0000"); m.fill("#j_id", MEM_ID); m.fill("#j_pw", MEM_PW); m.fill("#j_pw2", MEM_PW)
    m.check("#j_agree"); m.click("#joinForm button[type=submit]")
    m.wait_for_selector("#joinDone:not([hidden])", timeout=20000); m.wait_for_timeout(500)
    report["checks"]["가입직후-로그인상태"] = m.evaluate("() => { const a=CIUI.Store.auth(); return a ? {id:a.id, name:a.name, status:a.status} : null; }")
    report["checks"]["가입직후-안내"] = m.evaluate("() => { const d=document.getElementById('joinDone'); return d && !d.hidden ? d.innerText.replace(/\\s+/g,' ') : null; }")
    shot(m, "06-가입직후-접수안내-1440.jpg"); over(m, "06-가입직후-1440")
    # 승인 전 회원 목록(등록 버튼 상태)
    m.goto(BASE + "family.html", wait_until="load"); m.wait_for_timeout(2200)
    report["checks"]["승인전회원-목록-보임"] = m.evaluate("() => [...document.querySelectorAll('#board table.tbl tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
    shot(m, "07-승인전회원-목록-1440.jpg")
    report["checks"]["승인전-목록-등록버튼"] = m.evaluate("() => [...document.querySelectorAll('#board .toolbar a.btn')].map(x=>({t:x.innerText,h:x.getAttribute('href')}))")
    # 승인 전 상세 차단
    loads.clear()
    m.goto(BASE + "item.html?b=family&no=1", wait_until="load"); m.wait_for_timeout(2800)
    report["checks"]["승인전-상세-차단문구"] = m.evaluate("() => document.getElementById('detail').innerText.replace(/\\s+/g,' ')")
    shot(m, "08-승인전-상세차단-1440.jpg"); over(m, "08-승인전-상세차단-1440")
    m.set_viewport_size({"width": 390, "height": 950}); m.wait_for_timeout(400)
    shot(m, "08-승인전-상세차단-390.jpg"); over(m, "08-승인전-상세차단-390")
    m.set_viewport_size({"width": 1440, "height": 950}); m.wait_for_timeout(300)
    loads_before_approval = len(loads)

    # ── E. 관리자: (새 회원이 들어왔으니 새로고침해) 회원 승인 → 회원 화면이 다시 로그인/새로고침 없이 열림 ──
    ad.goto(BASE + "admin.html#members", wait_until="load"); ad.reload(wait_until="load"); ad.wait_for_selector("[data-tab='members']", timeout=20000); ad.wait_for_timeout(2000)
    ad.click("[data-tab='members']"); ad.wait_for_timeout(800)
    report["checks"]["관리자-회원목록"] = ad.evaluate("() => [...document.querySelectorAll('.atbl tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
    print("DEBUG mok:", ad.evaluate("() => [...document.querySelectorAll('[data-mok]')].map(b=>b.getAttribute('data-mok'))"))
    print("DEBUG rows:", report["checks"]["관리자-회원목록"])
    print("DEBUG admin?") , ad.evaluate("() => ({isAdmin: CIUI.Store.isAdmin(), tab: location.hash, members: CIUI.Store.members().length})")
    ad.click("[data-mok='%s']" % MEM_ID); ad.wait_for_timeout(2500)
    report["checks"]["관리자-승인후-회원목록"] = ad.evaluate("() => [...document.querySelectorAll('.atbl tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
    # 회원 페이지가 자동으로 열릴 때까지
    try:
        m.wait_for_function("() => { const d=document.getElementById('detail'); return d && d.innerText.indexOf('test@example.com')>=0; }", timeout=15000)
    except Exception as e:
        report["checks"]["승인후-자동열림-대기실패"] = str(e)[:200]
    m.wait_for_timeout(800)
    report["checks"]["승인후-자동열림-재로드없음"] = (len(loads) == loads_before_approval)
    report["checks"]["승인후-상세내용"] = m.evaluate("() => document.getElementById('detail').innerText.replace(/\\s+/g,' ').slice(0, 600)")
    report["checks"]["승인후-상세-연락처보임"] = m.evaluate("() => document.getElementById('detail').innerText.indexOf('test@example.com')>=0")
    shot(m, "09-승인후-상세자동열림-1440.jpg"); over(m, "09-승인후-상세열림-1440")
    m.set_viewport_size({"width": 390, "height": 950}); m.wait_for_timeout(400)
    shot(m, "09-승인후-상세자동열림-390.jpg"); over(m, "09-승인후-상세열림-390")
    m.set_viewport_size({"width": 1440, "height": 950}); m.wait_for_timeout(300)
    # 승인 후 회원 목록
    m.goto(BASE + "family.html", wait_until="load"); m.wait_for_timeout(2200)
    shot(m, "10-승인후회원-목록-1440.jpg")
    report["checks"]["승인후-목록-등록버튼"] = m.evaluate("() => [...document.querySelectorAll('#board .toolbar a.btn')].map(x=>({t:x.innerText,h:x.getAttribute('href')}))")
    m.close(); m_ctx.close()

    # ── F. 교회건물 제목 블록(다른 게시판과 비교) ──
    f_ctx = browser.new_context(viewport={"width": 1440, "height": 950})
    fp = f_ctx.new_page(); attach(fp, "F-building-1440")
    for name in ["building", "local", "mou"]:
        fp.goto(BASE + name + ".html", wait_until="load"); fp.wait_for_timeout(2000)
        info = fp.evaluate("""() => { const hd=document.querySelector('#board .listhead');
            if(!hd) return null; const h2=hd.querySelector('h2'), p=hd.querySelector('p');
            const cs=e=>{const s=getComputedStyle(e);return {fs:s.fontSize, fw:s.fontWeight, color:s.color, mt:s.marginTop, mb:s.marginBottom}};
            const r=e=>{const b=e.getBoundingClientRect(); return {x:Math.round(b.x), y:Math.round(b.y), w:Math.round(b.width), h:Math.round(b.height)}};
            return {text: hd.innerText.replace(/\\s+/g,' '), h2: h2?h2.innerText:null, p: p?p.innerText:null, h2s: h2?cs(h2):null, ps: p?cs(p):null, box:r(hd), h2box: h2?r(h2):null}; }""")
        report["checks"]["listhead-" + name] = info
        shot(fp, "11-제목블록-%s-1440.jpg" % name, full=False)
    fp.goto(BASE + "building.html", wait_until="load"); fp.wait_for_timeout(1800)
    shot(fp, "12-교회건물-제목블록-전체-1440.jpg"); over(fp, "12-교회건물-1440")
    fp.set_viewport_size({"width": 390, "height": 950}); fp.wait_for_timeout(400)
    shot(fp, "12-교회건물-제목블록-전체-390.jpg"); over(fp, "12-교회건물-390")
    fp.close()
    # 나란히 비교 이미지 (건물·농어촌·MOU 상단 크롭)
    imgs = []
    for name in ["building", "local", "mou"]:
        img = Image.open(os.path.join(OUT, "11-제목블록-%s-1440.jpg" % name))
        imgs.append(img.crop((0, 250, img.width, 520)))
    cmp = Image.new("RGB", (imgs[0].width, sum(i.height for i in imgs) + 20), (255, 255, 255))
    y = 0
    for i in imgs:
        cmp.paste(i, (0, y)); y += i.height + 10
    cmp.save(os.path.join(OUT, "13-제목블록-비교-건물-농어촌-MOU.jpg"), quality=88)
    report["shots"].append("13-제목블록-비교-건물-농어촌-MOU.jpg")
    f_ctx.close()

    # ── G. 예시 글 65건 — 로컬 모드(서버 차단) 전/후 (별도 컨텍스트로 캐시 분리) ──
    for name in ["building", "family", "recruit"]:
        b_ctx = browser.new_context(viewport={"width": 1440, "height": 950})
        b_ctx.route("**/assets/vendor/firebase-*.js", lambda r: r.abort())
        b_ctx.route("**/assets/js/data.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=OLD_DATA, headers={"Cache-Control": "no-store"}))
        gp = b_ctx.new_page()
        gp.goto(BASE + name + ".html", wait_until="load"); gp.wait_for_timeout(1000)
        before = gp.evaluate("() => ({mode: CIUI.Store.mode(), rows: document.querySelectorAll('#board table.tbl tbody tr').length, hasEmpty: document.body.innerText.indexOf('등록된 게시글이 없습니다')>=0})")
        shot(gp, "14-예시글-전-로컬-%s-1440.jpg" % name)
        gp.close(); b_ctx.close()
        a2_ctx = browser.new_context(viewport={"width": 1440, "height": 950})
        a2_ctx.route("**/assets/vendor/firebase-*.js", lambda r: r.abort())
        gp2 = a2_ctx.new_page(); attach(gp2, "G-local-after-" + name)
        gp2.goto(BASE + name + ".html", wait_until="load"); gp2.wait_for_timeout(1000)
        after = gp2.evaluate("() => ({mode: CIUI.Store.mode(), rows: document.querySelectorAll('#board table.tbl tbody tr').length, hasEmpty: document.body.innerText.indexOf('등록된 게시글이 없습니다')>=0, exampleFlag: CIUI.Store.posts(document.getElementById('board').getAttribute('data-board'),{all:true}).filter(p=>p.example).length})")
        shot(gp2, "15-예시글-후-로컬-%s-1440.jpg" % name)
        report["checks"]["예시글-%s-전" % name] = before
        report["checks"]["예시글-%s-후" % name] = after
        gp2.close(); a2_ctx.close()

    # ── H. 뒤처리: 시험 글·시험 회원 삭제 ──
    ad.goto(BASE + "admin.html#posts", wait_until="load"); ad.reload(wait_until="load"); ad.wait_for_timeout(2500)
    if ad.query_selector("[data-tab='posts']"):
        ad.click("[data-tab='posts']"); ad.wait_for_timeout(500)
    ad.click("[data-b='family']"); ad.wait_for_timeout(600)
    if ad.query_selector("[data-del='1']"):
        ad.click("[data-del='1']"); ad.wait_for_timeout(2000)
    ad.click("[data-tab='members']"); ad.wait_for_timeout(800)
    if ad.query_selector("[data-mdel='%s']" % MEM_ID):
        ad.click("[data-mdel='%s']" % MEM_ID); ad.wait_for_timeout(2000)
    report["checks"]["뒤처리-잔여"] = ad.evaluate("() => ({posts: ['recruit','support','building','market','mou','local','family'].map(k=>[k, CIUI.Store.posts(k,{all:true}).length]), members: CIUI.Store.members().length})")
    ad.close(); ad_ctx.close()
    browser.close()
    tok = admin_token()
    report["checks"]["뒤처리-REST"] = {"posts": len(fs_list("posts", tok)), "members": len(fs_list("members", tok)), "memberProfiles": len(fs_list("memberProfiles", tok)), "notices": len(fs_list("notices", tok))}
httpd.shutdown()

json.dump(report, open(os.path.join(OUT, "verify-report.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps(report["checks"], ensure_ascii=False, indent=1)[:7000])
print("--- console errors:", {k: v for k, v in report["console"].items() if v})
print("--- overflow:", {k: v for k, v in report["overflow"].items() if v["scrollW-clientW"] != 0})
print("shots:", len(report["shots"]))
