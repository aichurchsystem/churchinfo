from playwright.sync_api import sync_playwright
import http.server, socketserver, threading, functools, os
os.chdir('/workspace/work/churchinfo-deploy')
H=functools.partial(http.server.SimpleHTTPRequestHandler)
srv=socketserver.TCPServer(("127.0.0.1", 8099), H); srv.allow_reuse_address=True
threading.Thread(target=srv.serve_forever, daemon=True).start()
out='_shots-노회제거-20261219'; os.makedirs(out, exist_ok=True)
pages=[('recruit','목회자모집'),('support','목회자지원'),('building','교회건물'),('local','농어촌'),('write.html?b=local','상품등록')]
with sync_playwright() as p:
    b=p.chromium.launch()
    for i,(u,n) in enumerate(pages):
        pg=b.new_page(viewport={'width':1440,'height':1000})
        errs=[]; pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        url=f'http://127.0.0.1:8099/{u}' if u.endswith('.html') or '?' in u else f'http://127.0.0.1:8099/board.html?b={u}'
        pg.goto(url, wait_until='networkidle')
        pg.wait_for_timeout(800)
        pg.screenshot(path=f'{out}/{i+1}-{n}.jpg', quality=80, type='jpeg', full_page=False)
        print(n, 'errors', len(errs), errs[:2])
        pg.close()
    b.close()
srv.shutdown()
