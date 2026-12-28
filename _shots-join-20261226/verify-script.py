import os, json, threading, functools, http.server, socketserver, urllib.request, re, sys
os.environ['LD_LIBRARY_PATH'] = '/workspace/.render-libs/lib'
from playwright.sync_api import sync_playwright

ROOT = '/workspace/work/churchinfo-deploy'
OUT = os.path.join(ROOT, '_shots-join-20261226')
os.makedirs(OUT, exist_ok=True)
PORT = 8767
API = 'AIzaSyCcWtmSWy1QFXv7R7S7umJzJ4BNvnwmxn4'
PROJ = 'churchinfo-team'

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{PORT}/"

PCID = 'zztest2626'
MOBID = 'zztestm26'
TNAME = '점검용테스트'

def rest(url, token=None, body=None):
    hdr = {'Content-Type': 'application/json'}
    if token: hdr['Authorization'] = 'Bearer ' + token
    data = json.dumps(body).encode() if body else None
    req = urllib.request.Request(url, data=data, headers=hdr)
    try:
        return json.loads(urllib.request.urlopen(req, timeout=30).read())
    except urllib.error.HTTPError as e:
        return {'_error': e.code, '_body': e.read().decode()[:300]}

def admin_token():
    r = rest(f'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={API}',
             body={'email': 'admin@churchinfo.kr', 'password': '1004-churchinfo', 'returnSecureToken': True})
    return r.get('idToken')

def get_doc(col, did, token=None):
    return rest(f'https://firestore.googleapis.com/v1/projects/{PROJ}/databases/(default)/documents/{col}/{did}?key={API}', token)

def fvals(doc):
    out = {}
    for k, v in (doc.get('fields') or {}).items():
        for t, val in v.items():
            out[k] = val
    return out

R = {'steps': [], 'console': {}}
def note(k, v):
    R['steps'].append({'k': k, 'v': v})
    print(k, '=>', json.dumps(v, ensure_ascii=False)[:400])

def new_ctx(b, w, h, session=None):
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
    if session:
        ctx.add_init_script("try{sessionStorage.setItem('ci_auth_v4', %s);}catch(e){}" % json.dumps(json.dumps(session)))
    return ctx

def attach(pg, tag, errs):
    def on_console(m):
        if m.type == 'error':
            errs.append({'tag': tag, 'text': m.text[:300]})
    pg.on('console', on_console)
    pg.on('pageerror', lambda e: errs.append({'tag': tag, 'text': 'pageerror: ' + str(e)[:300]}))

def shot(pg, name, full=False):
    p = os.path.join(OUT, name)
    pg.screenshot(path=p, full_page=full, type='jpeg', quality=82)
    return p

def wait_idle(pg, ms=1500):
    pg.wait_for_timeout(ms)

errs = []

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])

    # ───────── 1-3. PC: 상단 진입 · 동의 미체크 차단 · 동의 후 가입 ─────────
    ctx = new_ctx(b, 1440, 900)
    pg = ctx.new_page(); attach(pg, 'pc-index', errs)
    pg.goto(BASE + 'index.html', wait_until='load'); wait_idle(pg, 2500)
    note('pc-util', pg.eval_on_selector('.bn-util', 'e=>e.innerText.replace(/\\s+/g," ").trim()'))
    note('pc-util-links', pg.eval_on_selector_all('.bn-util a', 'els=>els.map(a=>[a.textContent.trim(), a.getAttribute("href")])'))
    shot(pg, '01-index-util-1440.jpg')

    attach(pg, 'pc-join', errs)
    pg.goto(BASE + 'join.html', wait_until='load')
    pg.wait_for_selector('#joinForm', timeout=15000); wait_idle(pg, 1200)
    note('join-initial', pg.evaluate("({btn:document.getElementById('joinSubmit').disabled, err:document.getElementById('agreeErr').className, hint:!document.getElementById('agreeHint').hidden, termsReq:document.getElementById('j_terms').required, agreeReq:document.getElementById('j_agree').required})"))
    shot(pg, '02-join-unchecked-1440.jpg', full=True)

    pg.check('#j_terms'); pg.wait_for_timeout(300)
    note('after-terms-only', pg.evaluate("({btn:document.getElementById('joinSubmit').disabled, err:document.getElementById('agreeErr').className, errText:document.getElementById('agreeErr').innerText})"))
    shot(pg, '03-join-partial-1440.jpg', full=True)

    # 동의 미체크 상태로 제출 강제 → 막혀야 함
    pg.evaluate("document.getElementById('joinForm').requestSubmit()")
    pg.wait_for_timeout(600)
    note('blocked-submit', pg.evaluate("({doneHidden:document.getElementById('joinDone').hidden, btnDisabled:document.getElementById('joinSubmit').disabled})"))

    pg.check('#j_agree'); pg.wait_for_timeout(200)
    note('after-both', pg.evaluate("({btn:document.getElementById('joinSubmit').disabled, err:document.getElementById('agreeErr').className, hintHidden:document.getElementById('agreeHint').hidden})"))
    pg.fill('#j_name', TNAME); pg.fill('#j_church', '점검용교회'); pg.fill('#j_presby', '서울강동노회')
    pg.select_option('#j_role', '목사'); pg.fill('#j_email', 'zztest@example.com'); pg.fill('#j_tel', '010-0000-0000')
    pg.fill('#j_id', PCID); pg.fill('#j_pw', 'test2626'); pg.fill('#j_pw2', 'test2626')
    pg.click('#joinSubmit')
    try:
        pg.wait_for_selector('#joinDone', state='visible', timeout=30000)
    except Exception as e:
        note('pc-join-done-timeout', str(e)[:200])
    wait_idle(pg, 800)
    note('pc-join-done', pg.evaluate("({doneVisible:!document.getElementById('joinDone').hidden, text:document.getElementById('joinDone').innerText.replace(/\\s+/g,' ').slice(0,200), sess:sessionStorage.getItem('ci_auth_v4')})"))
    shot(pg, '04-join-done-1440.jpg', full=True)

    d = get_doc('members', PCID)
    note('members-doc', fvals(d) if '_error' not in d else d)
    d2 = get_doc('memberProfiles', PCID, admin_token())
    note('profile-doc', fvals(d2) if '_error' not in d2 else d2)

    # ───────── 4. PC 비로그인: 결혼정보 상세·글쓰기 차단 ─────────
    ctxa = new_ctx(b, 1440, 900)
    ag = ctxa.new_page(); attach(ag, 'pc-anon-family', errs)
    ag.goto(BASE + 'family.html', wait_until='load')
    ag.wait_for_selector('.fl-row', timeout=20000); wait_idle(ag, 1200)
    note('family-anon-links', ag.evaluate("""({detail:Array.from(document.querySelectorAll('a.fl-more')).slice(0,3).map(a=>a.getAttribute('href')),
        write:Array.from(document.querySelectorAll('a.btn.btn-navy')).filter(a=>a.textContent.trim()==='등록').map(a=>a.getAttribute('href'))})"""))
    shot(ag, '05-family-list-anon-1440.jpg')

    ag.goto(BASE + 'write.html?b=family', wait_until='load'); wait_idle(ag, 4000)
    note('write-anon-url', ag.url.replace(BASE, ''))
    shot(ag, '06-family-write-anon-1440.jpg')

    ag.goto(BASE + 'item.html?b=family&no=12', wait_until='load'); wait_idle(ag, 4000)
    note('detail-anon-url', ag.url.replace(BASE, ''))
    shot(ag, '07-family-detail-anon-1440.jpg')

    # 다른 게시판 글쓰기는 그대로 열림
    ag.goto(BASE + 'write.html?b=market', wait_until='load'); wait_idle(ag, 3500)
    note('market-write-anon', ag.evaluate("({url:location.pathname, form:!!document.getElementById('writeForm')})"))

    # ───────── 4b. 승인대기 회원(로그인 상태) → 차단 ─────────
    pend = {'id': PCID, 'name': TNAME, 'admin': False, 'status': '승인대기'}
    ctxp = new_ctx(b, 1440, 900, pend)
    pp = ctxp.new_page(); attach(pp, 'pc-pending', errs)
    pp.goto(BASE + 'item.html?b=family&no=12', wait_until='load'); wait_idle(pp, 5000)
    note('pending-detail', pp.evaluate("document.body.innerText.replace(/\\s+/g,' ').slice(0,260)"))
    shot(pp, '08-family-detail-pending-1440.jpg')

    pp.goto(BASE + 'write.html?b=family', wait_until='load'); wait_idle(pp, 5000)
    note('pending-write', pp.evaluate("document.body.innerText.replace(/\\s+/g,' ').slice(0,260)"))
    shot(pp, '09-family-write-pending-1440.jpg')

    # ───────── 4c. 세션에 옛 ‘승인’이 남은 회원(서버는 승인대기) → 차단 ─────────
    stale = {'id': PCID, 'name': TNAME, 'admin': False, 'status': '승인'}
    ctxs = new_ctx(b, 1440, 900, stale)
    sp = ctxs.new_page(); attach(sp, 'pc-stale', errs)
    sp.goto(BASE + 'item.html?b=family&no=12', wait_until='load'); wait_idle(sp, 6000)
    note('stale-detail', sp.evaluate("document.body.innerText.replace(/\\s+/g,' ').slice(0,200)"))
    note('stale-detail-sess', sp.evaluate("sessionStorage.getItem('ci_auth_v4')"))
    shot(sp, '10-stale-approved-detail-blocked-1440.jpg')
    sp.goto(BASE + 'write.html?b=family', wait_until='load'); wait_idle(sp, 6000)
    note('stale-write', sp.evaluate("document.body.innerText.replace(/\\s+/g,' ').slice(0,200)"))
    shot(sp, '10b-stale-approved-write-blocked-1440.jpg')

    # ───────── 5. 관리자: 마스터 열쇠 로그인 → 회원 승인·취소·반려·삭제 ─────────
    ctxad = new_ctx(b, 1440, 900)
    ad = ctxad.new_page(); attach(ad, 'pc-admin', errs)
    ad.on('dialog', lambda dlg: dlg.accept())
    ad.goto(BASE + 'admin.html', wait_until='load')
    ad.wait_for_selector('#alogin', timeout=20000); wait_idle(ad, 800)
    ad.fill('#al_id', ''); ad.fill('#al_pw', 'Church0515'); ad.click('#al_btn')
    ad.wait_for_selector('.atab[data-tab="members"]', timeout=30000); wait_idle(ad, 1200)
    ad.click('.atab[data-tab="members"]'); ad.wait_for_selector('.atbl', timeout=15000); wait_idle(ad, 600)
    note('admin-member-rows', ad.evaluate("Array.from(document.querySelectorAll('.atbl tbody tr')).map(t=>t.innerText.replace(/\\s+/g,' ').trim())"))
    shot(ad, '11-admin-members-1440.jpg', full=True)

    ad.click('[data-mok="zztest2626"]'); wait_idle(ad, 2500)
    note('admin-after-approve', ad.evaluate("(document.querySelector('.atbl tbody tr:nth-child(3)')||document.querySelector('.atbl')).innerText.replace(/\\s+/g,' ').slice(0,200)"))
    shot(ad, '12-admin-approved-1440.jpg', full=True)

    # 승인된 회원 → 상세·등록 열림
    ctxok = new_ctx(b, 1440, 900, pend)
    okp = ctxok.new_page(); attach(okp, 'pc-approved', errs)
    okp.goto(BASE + 'item.html?b=family&no=12', wait_until='load'); wait_idle(okp, 6000)
    note('approved-detail', okp.evaluate("({sheet:!!document.querySelector('.fd-sheet, .sheet.detail'), text:document.body.innerText.replace(/\\s+/g,' ').slice(0,160)})"))
    shot(okp, '13-family-detail-approved-1440.jpg')

    okp.goto(BASE + 'write.html?b=family', wait_until='load'); wait_idle(okp, 6000)
    note('approved-write', okp.evaluate("({form:!!document.getElementById('writeForm'), title:document.getElementById('pageTitle')?document.getElementById('pageTitle').innerText:''})"))
    shot(okp, '14-family-write-approved-1440.jpg', full=True)
    # 등록 화면에서 승인 상태가 유지되는지: 목록의 등록 버튼 href
    okp.goto(BASE + 'family.html', wait_until='load'); okp.wait_for_selector('.fl-row', timeout=20000); wait_idle(okp, 1200)
    note('approved-family-links', okp.evaluate("""({detail:Array.from(document.querySelectorAll('a.fl-more')).slice(0,2).map(a=>a.getAttribute('href')),
        write:Array.from(document.querySelectorAll('a.btn.btn-navy')).filter(a=>a.textContent.trim()==='등록').map(a=>a.getAttribute('href'))})"""))

    # 승인 취소
    ad.click('[data-mhold="zztest2626"]'); wait_idle(ad, 2500)
    note('admin-after-hold', ad.evaluate("Array.from(document.querySelectorAll('.atbl tbody tr')).map(t=>t.innerText.replace(/\\s+/g,' ').trim())"))
    shot(ad, '15-admin-hold-1440.jpg', full=True)

    # 옛 세션(승인)으로 승인 취소 뒤 상세 접근 → 막힘
    ctxs2 = new_ctx(b, 1440, 900, stale)
    s2 = ctxs2.new_page(); attach(s2, 'pc-stale2', errs)
    s2.goto(BASE + 'item.html?b=family&no=12', wait_until='load'); wait_idle(s2, 6000)
    note('revoked-stale-detail', s2.evaluate("document.body.innerText.replace(/\\s+/g,' ').slice(0,160)"))
    shot(s2, '15b-stale-after-revoke-blocked-1440.jpg')

    # 반려
    ad.click('[data-mrj="zztest2626"]'); wait_idle(ad, 2500)
    note('admin-after-reject', ad.evaluate("Array.from(document.querySelectorAll('.atbl tbody tr')).map(t=>t.innerText.replace(/\\s+/g,' ').trim())"))
    shot(ad, '16-admin-rejected-1440.jpg', full=True)

    # 반려 상태 회원 화면
    ctr = new_ctx(b, 1440, 900, {'id': PCID, 'name': TNAME, 'admin': False, 'status': '반려'})
    rp = ctr.new_page(); attach(rp, 'pc-rejected', errs)
    rp.goto(BASE + 'item.html?b=family&no=12', wait_until='load'); wait_idle(rp, 5000)
    note('rejected-detail', rp.evaluate("document.body.innerText.replace(/\\s+/g,' ').slice(0,120)"))

    # 관리자 상세(예시 글 sample:1 포함) 열림 확인
    ad.goto(BASE + 'item.html?b=family&no=12', wait_until='load'); wait_idle(ad, 6000)
    note('admin-detail', ad.evaluate("({fd:!!document.querySelector('.fd-sheet'), text:document.body.innerText.replace(/\\s+/g,' ').slice(0,120)})"))
    shot(ad, '17-admin-detail-open-1440.jpg')

    # ───────── 3b. 모바일 390 ─────────
    ctxm = new_ctx(b, 390, 844)
    mp = ctxm.new_page(); attach(mp, 'mob-index', errs)
    mp.goto(BASE + 'index.html', wait_until='load'); wait_idle(mp, 2500)
    note('mob-util', mp.eval_on_selector('.bn-util', 'e=>e.innerText.replace(/\\s+/g," ").trim()'))
    shot(mp, '01-index-util-390.jpg')
    attach(mp, 'mob-join', errs)
    mp.goto(BASE + 'join.html', wait_until='load'); mp.wait_for_selector('#joinForm', timeout=15000); wait_idle(mp, 1200)
    shot(mp, '02-join-unchecked-390.jpg', full=True)
    mp.check('#j_terms'); mp.wait_for_timeout(300)
    shot(mp, '03-join-partial-390.jpg', full=True)
    mp.check('#j_agree')
    mp.fill('#j_name', TNAME); mp.fill('#j_church', '점검용교회'); mp.fill('#j_presby', '서울강동노회')
    mp.select_option('#j_role', '목사'); mp.fill('#j_tel', '010-0000-0000')
    mp.fill('#j_id', MOBID); mp.fill('#j_pw', 'test2626'); mp.fill('#j_pw2', 'test2626')
    mp.click('#joinSubmit')
    try:
        mp.wait_for_selector('#joinDone', state='visible', timeout=30000)
    except Exception as e:
        note('mob-join-done-timeout', str(e)[:200])
    wait_idle(mp, 800)
    note('mob-join-done', mp.evaluate("document.getElementById('joinDone').innerText.replace(/\\s+/g,' ').slice(0,160)"))
    shot(mp, '04-join-done-390.jpg', full=True)
    # 모바일 가로 넘침 검사
    note('mob-overflow', mp.evaluate("document.documentElement.scrollWidth - window.innerWidth"))

    ctxma = new_ctx(b, 390, 844)
    ma = ctxma.new_page(); attach(ma, 'mob-anon', errs)
    ma.goto(BASE + 'family.html', wait_until='load'); ma.wait_for_selector('.fl-row', timeout=20000); wait_idle(ma, 1200)
    shot(ma, '05-family-list-anon-390.jpg')
    ma.goto(BASE + 'write.html?b=family', wait_until='load'); wait_idle(ma, 4000)
    note('mob-write-anon-url', ma.url.replace(BASE, ''))
    shot(ma, '06-family-write-anon-390.jpg')
    ma.goto(BASE + 'item.html?b=family&no=12', wait_until='load'); wait_idle(ma, 4000)
    note('mob-detail-anon-url', ma.url.replace(BASE, ''))
    shot(ma, '07-family-detail-anon-390.jpg')

    ctxmp = new_ctx(b, 390, 844, pend)
    mpp = ctxmp.new_page(); attach(mpp, 'mob-pending', errs)
    mpp.goto(BASE + 'item.html?b=family&no=12', wait_until='load'); wait_idle(mpp, 5000)
    shot(mpp, '08-family-detail-pending-390.jpg')
    mpp.goto(BASE + 'write.html?b=family', wait_until='load'); wait_idle(mpp, 5000)
    shot(mpp, '09-family-write-pending-390.jpg')

    # ───────── 정리: 시험 회원 삭제 + 확인 ─────────
    ad.goto(BASE + 'admin.html#members', wait_until='load'); wait_idle(ad, 4500)
    if not ad.query_selector('.atbl'):
        ad.click('.atab[data-tab="members"]'); wait_idle(ad, 600)
    for tid in (PCID, MOBID):
        el = ad.query_selector(f'[data-mdel="{tid}"]')
        if el:
            el.click(); wait_idle(ad, 2500)
        else:
            note('cleanup-missing-btn', tid)
    note('after-cleanup-rows', ad.evaluate("Array.from(document.querySelectorAll('.atbl tbody tr')).map(t=>t.innerText.replace(/\\s+/g,' ').trim())"))
    ad.screenshot(path=os.path.join(OUT, '18-admin-after-cleanup-1440.jpg'), full_page=True, type='jpeg', quality=82)

    tok = admin_token()
    for tid in (PCID, MOBID):
        note('verify-deleted-' + tid + '-members', get_doc('members', tid))
        note('verify-deleted-' + tid + '-profile', get_doc('memberProfiles', tid, tok))

    b.close()

R['console'] = errs
with open(os.path.join(OUT, 'verify-result.json'), 'w', encoding='utf-8') as f:
    json.dump(R, f, ensure_ascii=False, indent=1)
print('CONSOLE ERRORS:', len(errs), errs[:6])
httpd.shutdown()
