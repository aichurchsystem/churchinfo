import re, pathlib

src = pathlib.Path('/workspace/work/churchinfo-deploy/family.html').read_text(encoding='utf-8')

css = """
<style id="fa-list-시안">
body.pg-family{background:#FFFBF1!important}
.fa-page{--fa-bg:#FFFBF1;--fa-paper:#FFFFFF;--fa-paper2:#FBF3E2;--fa-line:#EFE1C7;
  --fa-gold:#D2AE6A;--fa-gold2:#F0DDB0;--fa-gold3:#FAF0D8;--fa-muted:#8B7F69;
  --fa-ink:#2E2A24;--fa-ink2:#4B453B}

.fl-list{margin-top:22px;border-top:2px solid var(--fa-line)}
.fl-head,.fl-row{display:grid;
  grid-template-columns:62px 92px 66px minmax(320px,2.1fr) 62px 58px 92px 116px 164px 84px;
  align-items:center;gap:12px;padding:13px 14px}
.fl-head{font-size:15px;font-weight:800;letter-spacing:.03em;color:#7E7259;
  background:var(--fa-paper2);border-bottom:1px solid var(--fa-line)}
.fl-row{background:var(--fa-paper);border-bottom:1px solid var(--fa-line);transition:background .12s}
.fl-row:nth-child(even){background:#FFFDF8}
.fl-row:hover{background:var(--fa-gold3)}
.fl-photo{width:96px;height:72px;border-radius:11px;overflow:hidden;background:#F2EADB}
.fl-photo img{width:100%;height:100%;object-fit:cover;display:block}
.fl-no{font-size:16px;font-weight:800;color:var(--fa-muted);letter-spacing:.03em}
.fl-sex{display:inline-flex;align-items:center;justify-content:center;height:31px;padding:0 13px;
  border-radius:999px;font-size:15px;font-weight:800;background:#FBF1E2;color:#8A5A2B;
  border:1px solid rgba(210,174,106,.6);width:fit-content}
.fl-sex.w{background:#FBF0F2;color:#A75A6E;border-color:rgba(196,140,155,.55)}
.fl-namebox{display:flex;flex-direction:column;gap:2px;min-width:0;padding:2px 0}
.fl-sexcell{display:flex;align-items:center;justify-content:center;align-self:start;padding-top:4px}
.fl-head-txt{font-size:16.5px;font-weight:800;color:#6B5A3C;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fl-story{font-size:14.5px;color:#93866F;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fl-name{font-family:var(--fa-serif);font-size:25px;font-weight:700;color:var(--fa-ink);letter-spacing:.02em}
.fl-name small{font-size:17.5px;font-weight:600;color:var(--fa-muted);margin-left:9px;letter-spacing:0}
.fl-cell{font-size:18px;color:var(--fa-ink2);white-space:nowrap}
.fl-tel{font-variant-numeric:tabular-nums;letter-spacing:.01em;color:#8E8270;font-size:17px;white-space:nowrap}
.fl-tag{display:inline-flex;align-items:center;height:31px;padding:0 13px;border-radius:999px;
  font-size:14.5px;font-weight:800;border:1px solid transparent;width:fit-content;letter-spacing:.01em}
.fl-tag.tg{background:#FBF0DC;color:#84601D;border-color:#EFDCB6}
.fl-tag.tg2{background:#EDF2FA;color:#3B5786;border-color:#D4E0F0}
.fl-tag.s1{background:#EAF3E6;color:#39642E;border-color:#CFE2C7}
.fl-tag.s2{background:#F7E7EA;color:#8A3E53;border-color:#EFD3D9}
.fl-tag.s3{background:#EFEDE9;color:#6F6A65;border-color:#E0DCD5}
.fl-more{font-size:16.5px;font-weight:800;color:#8A5A2B;text-decoration:none;text-align:right}
.fl-more:hover{text-decoration:underline}
.fl-note{margin:16px 2px 0;font-size:15px;color:var(--fa-muted)}
@media(max-width:1300px){
  .fl-head,.fl-row{grid-template-columns:62px 96px 76px minmax(150px,1fr) 78px 74px 96px 120px 136px 92px;gap:12px;padding:13px 12px}
  .fl-photo{width:96px;height:72px}
  .fl-name{font-size:21px}
  .fl-cell,.fl-tel{font-size:15.5px}
}

@media(max-width:820px){
  .fl-head{display:none}
  .fl-list{margin-top:14px}
  .fl-row{display:flex;flex-wrap:wrap;align-items:center;gap:9px 10px;padding:14px 14px 12px}
  .fl-photo{width:74px;height:74px;order:1}
  .fl-name{order:2;font-size:21px;flex:1 1 auto}
  .fl-sex{order:3;height:30px;font-size:14px;padding:0 12px}
  .fl-no{order:0;flex:0 0 100%;font-size:13px;color:#A99C86}
  .fl-cell,.fl-tel{order:4;font-size:14.5px}
  .fl-cell{gap:6px}
  .fl-cell::before{content:"";}
  .fl-tag{height:30px;font-size:14px;padding:0 12px}
  .fl-more{order:5;flex:0 0 100%;text-align:right;font-size:15px}
  .fl-row > div:has(.fl-tag){order:4}
}

@media(max-width:760px){
  .fl-head{display:none}
  .fl-list{border-top:0;display:block}
  .fl-row{display:grid;grid-template-columns:104px 1fr;grid-template-areas:
    "photo name" "photo meta" "photo tags" "photo tel";gap:4px 12px;padding:14px;border:1px solid var(--fa-line);
    border-radius:14px;margin-bottom:12px;position:relative}
  .fl-no{position:absolute;right:12px;top:12px;font-size:13px}
  .fl-photo{grid-area:photo;width:104px;height:132px;border-radius:10px}
  .fl-row > div:nth-of-type(2){grid-area:name;display:flex;align-items:center;gap:8px}
  .fl-row > div:nth-of-type(3){grid-area:meta;display:flex;flex-wrap:wrap;gap:6px 12px;font-size:14px}
  .fl-row > div:nth-of-type(4),.fl-row > div:nth-of-type(5){display:none}
  .fl-row > div:nth-of-type(6),.fl-row > div:nth-of-type(7){grid-area:tags;display:inline-flex;gap:6px}
  .fl-tel{grid-area:tel;font-size:14.5px}
  .fl-more{grid-area:tags;justify-self:end;align-self:center;font-size:14px}
  .fl-name{font-size:21px}
}
</style>
"""

rows = [
    (12, 'f1-ai.jpg', '여', '김', '1996년생', '서울', '초혼', '배우자', '배우자 구함', 's1',
     '서울에 다니는 청년입니다', '주일이 기다려지는 신앙생활을 하고 있습니다. 청년부 찬양팀으로 섬기고 있어요.'),
    (11, 'm1-ai.jpg', '남', '이', '1991년생', '경기', '재혼', '선교사', '데이트 중', 's2',
     '선교사를 준비하고 있습니다', '내년에 선교지로 떠날 준비를 하고 있습니다. 함께 기도하며 걸어갈 동역자를 기다립니다.'),
    (10, 'f2-ai.jpg', '여', '박', '1998년생', '부산', '초혼', '배우자', '배우자 구함', 's1',
     '부산에서 교사로 일합니다', '아이들을 가르치며 보냅니다. 맑은 마음으로 가정을 세우고 싶습니다.'),
    (9, 'm2-ai.jpg', '남', '최', '1993년생', '서울', '초혼', '배우자', '완료', 's3',
     '자경교회 목사입니다', '작은 교회를 섬기고 있습니다. 함께 기도할 수 있는 한 사람을 만나고 싶습니다.'),
    (8, 'f3-ai.jpg', '여', '정', '1994년생', '대전', '재혼', '선교사', '데이트 중', 's2',
     '선교사를 준비하고 있습니다', '선교의 자리에서 사람을 사랑하며 살고 싶습니다. 기도로 함께 걸어갈 분을 기다립니다.'),
    (7, 'm3-ai.jpg', '남', '한', '1990년생', '인천', '초혼', '배우자', '완료', 's3',
     '인천에서 직장을 다닙니다', '기도와 말씀으로 가정을 세우기 원합니다. 조용한 신앙생활을 하고 있습니다.'),
    (6, 'f4-ai.jpg', '여', '윤', '2000년생', '대구', '초혼', '배우자', '배우자 구함', 's1',
     '대구에서 청년입니다', '조용한 사랑으로 은혜를 전하고 싶습니다. 교회 학교에서 섬기고 있어요.'),
    (5, 'm4-ai.jpg', '남', '오', '1997년생', '광주', '초혼', '선교사', '데이트 중', 's2',
     '광주에서 선교사를 준비합니다', '먼 땅에서도 함께 할 동역자를 기다립니다. 신학을 공부하고 있습니다.'),
    (4, 'f5-ai.jpg', '여', '서', '1989년생', '서울', '재혼', '배우자', '완료', 's3',
     '서울에서 일하고 있습니다', '서로의 믿음을 지켜 주는 가정을 꿈꿉니다. 차분한 사람입니다.'),
    (3, 'm5-ai.jpg', '남', '강', '1986년생', '울산', '초혼', '배우자', '배우자 구함', 's1',
     '울산에서 회사를 다니고 있습니다', '말씀 앞에 바르게 서는 가정을 이루고 싶습니다.'),
]

def row(no, fn, sex, sur, birth, region, mar, target, state, st, head_txt, story):
    w = ' w' if sex == '여' else ''
    tg = 'tg2' if target == '선교사' else 'tg'
    return f'''      <div class="fl-row">
        <span class="fl-no">No. {no}</span>
        <div class="fl-photo"><img src="assets/img/_시안/{fn}" alt="{sur} 씨 등록 사진"></div>
        <div class="fl-sexcell"><span class="fl-sex{w}">{sex}</span></div>
        <div class="fl-namebox">
          <span class="fl-name">{sur}○○ <small>{birth}</small></span>
          <span class="fl-head-txt">{head_txt}</span>
          <span class="fl-story">{story}</span>
        </div>
        <div class="fl-cell">{region}</div>
        <div class="fl-cell">{mar}</div>
        <div><span class="fl-tag {tg}">{target}</span></div>
        <div><span class="fl-tag {st}">{state}</span></div>
        <div class="fl-tel">010-○○○○-○○○○</div>
        <a class="fl-more" href="#">상세보기</a>
      </div>'''

head = '''      <div class="fl-head">
        <span>번호</span><span>사진</span><span>성별</span><span>이름</span><span>지역</span>
        <span>혼인</span><span>대상</span><span>상태</span><span>연락처</span><span></span>
      </div>'''

list_html = ('<div id="board" data-board="family" class="fl-list">\n' + head + '\n'
             + '\n'.join(row(*r) for r in rows)
             + '\n</div>\n<p class="fl-note">사진·성별·이름(성)·지역·혼인·대상·상태만 공개되며, 연락처와 상세 내용은 승인된 회원만 볼 수 있습니다.</p>')

out = src.replace('<div id="board" data-board="family" class="fa-board"></div>', list_html)
if 'fl-list' not in out:
    out = re.sub(r'<div id="board"[^>]*></div>', list_html, out, count=1)
out = out.replace('</head>', css + '</head>')
for tag in ['assets/vendor/firebase-app-compat.js', 'assets/vendor/firebase-auth-compat.js',
            'assets/vendor/firebase-firestore-compat.js', 'assets/js/firebase-config.js',
            'assets/js/data.js', 'assets/js/ui.js', 'assets/js/chrome.js', 'assets/js/list.js']:
    out = re.sub(r'<script src="%s[^"]*"></script>\n?' % re.escape(tag), '', out)

pathlib.Path('/workspace/work/churchinfo-deploy/_시안-family-list.html').write_text(out, encoding='utf-8')
print('written', len(out))
