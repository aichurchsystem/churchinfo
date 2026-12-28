import re, pathlib

src = pathlib.Path('/workspace/work/churchinfo-deploy/family.html').read_text(encoding='utf-8')

cards_css = """
<style id="fa-card-시안">
/* ── 결혼정보 목록 카드 시안 2026-12-19 ── */
.fa-board{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;margin-top:22px}
@media(max-width:1080px){.fa-board{grid-template-columns:repeat(2,1fr)}}
@media(max-width:700px){.fa-board{grid-template-columns:1fr;gap:16px}}
.fc{background:var(--fa-paper);border:1px solid var(--fa-line);border-radius:18px;overflow:hidden;
  box-shadow:0 14px 34px rgba(90,68,40,.10);display:flex;flex-direction:column}
.fc-photo{position:relative;aspect-ratio:4/5;background:#F2EADB;overflow:hidden}
.fc-photo img{width:100%;height:100%;object-fit:cover;display:block}
.fc-no{position:absolute;left:12px;bottom:12px;height:28px;padding:0 11px;border-radius:8px;
  font-size:12.5px;font-weight:800;letter-spacing:.06em;display:inline-flex;align-items:center;
  background:rgba(30,25,20,.62);color:#F8EFDA;backdrop-filter:blur(3px)}
.fc-sex{position:absolute;left:12px;top:12px;height:30px;padding:0 13px;border-radius:999px;
  font-size:13.5px;font-weight:800;letter-spacing:.04em;display:inline-flex;align-items:center;
  background:rgba(255,253,248,.94);color:#8A5A2B;border:1px solid rgba(210,174,106,.75)}
.fc-sex.w{color:#A75A6E;border-color:rgba(196,140,155,.7)}
.fc-mar{position:absolute;right:12px;top:12px;height:30px;padding:0 12px;border-radius:999px;
  font-size:13px;font-weight:700;display:inline-flex;align-items:center;
  background:rgba(43,35,48,.72);color:#F8EFDA;backdrop-filter:blur(3px)}
.fc-body{padding:18px 18px 20px;display:flex;flex-direction:column;gap:9px;flex:1}
.fc-name{font-family:var(--fa-serif);font-size:25px;font-weight:700;color:var(--fa-ink);letter-spacing:.02em}
.fc-name small{font-size:15px;font-weight:600;color:var(--fa-muted);margin-left:8px;letter-spacing:0}
.fc-row{display:flex;align-items:center;gap:8px;font-size:15.5px;color:var(--fa-ink2)}
.fc-row .k{font-size:13px;font-weight:700;color:var(--fa-muted);min-width:52px;letter-spacing:.02em}
.fc-tel{font-variant-numeric:tabular-nums;letter-spacing:.14em;color:#A2967F}
.fc-state{display:inline-flex;align-items:center;height:26px;padding:0 11px;border-radius:999px;
  font-size:13px;font-weight:700;border:1px solid transparent}
.fc-state.st.s1{background:#EAF3E6;color:#3F6B34;border-color:#CFE2C7}
.fc-state.st.s2{background:#F7E7EA;color:#8E4257;border-color:#EFD3D9}
.fc-state.st.s3{background:#EFEDE9;color:#7A7570;border-color:#E0DCD5}
.fc-lock{margin-top:auto;padding-top:12px;border-top:1px dashed var(--fa-line);
  display:flex;align-items:center;justify-content:space-between;gap:10px}
.fc-lock span{font-size:13.5px;color:var(--fa-muted)}
.fc-lock a{font-size:14px;font-weight:800;color:#8A5A2B;text-decoration:none;white-space:nowrap}
.fc-lock a:hover{text-decoration:underline}
.fa-listnote{margin:16px 2px 0;font-size:14px;color:var(--fa-muted);display:flex;align-items:center;gap:8px}
.fa-listnote i{width:18px;height:18px;border-radius:50%;background:var(--fa-gold3);color:#7A5A28;
  font-size:12px;font-weight:800;font-style:normal;display:inline-flex;align-items:center;justify-content:center}
</style>

<!-- 밝기 A안 적용(시안 확인용) -->
<style id="fa-bright-시안">
body.pg-family{background:#FFFBF1!important}
.fa-page{--fa-bg:#FFFBF1;--fa-paper:#FFFFFF;--fa-paper2:#FBF3E2;--fa-line:#EFE1C7;
  --fa-gold:#D2AE6A;--fa-gold2:#F0DDB0;--fa-gold3:#FAF0D8;--fa-muted:#93866F;
  --fa-veil:rgba(43,35,48,.22)}
.fa-hero .fa-veil{background:
  linear-gradient(180deg,rgba(0,0,0,.30) 0%,rgba(0,0,0,.06) 20%,rgba(0,0,0,0) 32%),
  radial-gradient(58% 74% at 50% 46%,rgba(0,0,0,.12),transparent 72%),
  linear-gradient(180deg,rgba(0,0,0,.06) 0%,var(--fa-veil) 46%,rgba(0,0,0,.18) 100%)}
</style>
"""

data = [
    (12, "f1.jpg", "여", "w", "김", "서울", "초혼", "1996년생", "배우자 구함", " .s1"),
    (11, "m1.jpg", "남", "", "이", "경기", "재혼", "1991년생", "데이트 중", " .s2"),
    (10, "f2.jpg", "여", "w", "박", "부산", "초혼", "1998년생", "마감", " .s3"),
    (9, "m2.jpg", "남", "", "최", "서울", "초혼", "1993년생", "배우자 구함", " .s1"),
    (8, "f3.jpg", "여", "w", "정", "대전", "재혼", "1994년생", "데이트 중", " .s2"),
    (7, "m3.jpg", "남", "", "한", "인천", "초혼", "1990년생", "완료", " .s3"),
    (6, "f4.jpg", "여", "w", "윤", "대구", "초혼", "1995년생", "완료", " .s3"),
]

def card(no, fn, sex, cls, surname, region, mar, birth, state="게시중", stcls=""):
    return f'''      <article class="fc">
        <div class="fc-photo">
          <img src="assets/img/_시안/{fn}" alt="{sex} 등록 사진" loading="lazy">
          <span class="fc-no">No. {no}</span>
          <span class="fc-sex {cls}">{sex}</span>
          <span class="fc-mar">{mar}</span>
        </div>
        <div class="fc-body">
          <div class="fc-name" title="등록 이름">{surname}○○ <small>{birth}</small></div>
          <div class="fc-row"><span class="k">지역</span><span>{region}</span></div>
          <div class="fc-row"><span class="k">혼인</span><span>{mar}</span></div>
          <div class="fc-row"><span class="k">연락처</span><span class="fc-tel">010-○○○○-○○○○</span></div>
          <div class="fc-row"><span class="k">상태</span><span class="fc-state st{stcls}">{state}</span></div>
          <div class="fc-lock"><span>상세 내용은 로그인 후</span><a href="#">상세보기</a></div>
        </div>
      </article>'''

board_html = ('<div id="board" data-board="family" class="fa-board">\n'
              + "\n".join(card(*d) for d in data)
              + '\n    </div>\n<p class="fa-listnote"><i>i</i>사진·성별·성씨·지역·혼인 여부만 공개되며, 이름·연락처·상세는 승인된 회원만 볼 수 있습니다.</p>')

out = src.replace('<div id="board" data-board="family" class="fa-board"></div>', board_html)
out = out.replace('</head>', cards_css + '</head>')
# 시안에서는 파이어베이스/목록 스크립트를 끈다
for tag in ['assets/vendor/firebase-app-compat.js','assets/vendor/firebase-auth-compat.js',
            'assets/vendor/firebase-firestore-compat.js','assets/js/firebase-config.js',
            'assets/js/data.js','assets/js/ui.js','assets/js/chrome.js','assets/js/list.js']:
    out = re.sub(r'<script src="%s[^"]*"></script>\n?' % re.escape(tag), '', out)

pathlib.Path('/workspace/work/churchinfo-deploy/_시안-family-20261219.html').write_text(out, encoding='utf-8')
print('written', len(out))
