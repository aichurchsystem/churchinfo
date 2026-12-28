# -*- coding: utf-8 -*-
"""히어로 시안 3종 생성 — 2026-12-19
family.html(결혼정보, 픽스본)의 전체 배경 히어로 구조를
market.html(교회정보)·recruit.html(목회정보)·local.html(농어촌 교회 지원)에 옮긴
임시 시안 HTML 3개를 만든다. 라이브 본 페이지는 건드리지 않는다.
"""
import pathlib

ROOT = pathlib.Path("/workspace/work/churchinfo-deploy")

SERIF = '"Noto Serif CJK KR","Noto Serif KR","Nanum Myeongjo",Batang,"바탕",Georgia,serif'

HERO_BASE = """
/* ─────────────────────────────────────────────────────────────
   {label} 히어로 시안 — 2026-12-19 (임시 파일 전용)
   ▸ 결혼정보 family.html 픽스본(전체 배경 히어로 · 상단 띠 없음 · 흰 외곽선 제목 · 하단 안내문)을 그대로 옮겼습니다.
   ▸ 실제 적용은 목사님 픽스 뒤에 합니다.
   ───────────────────────────────────────────────────────────── */
body.{pg}{{background:{bg}}}
body.{pg} .page{{padding:0 0 44px}}
.ci-hero{{position:relative;overflow:hidden;isolation:isolate;min-height:600px;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff}}
.ci-hero .ci-bg{{position:absolute;inset:0;z-index:-3;background:url("{img}") 50% 45%/cover no-repeat}}
.ci-hero .ci-veil{{position:absolute;inset:0;z-index:-2;background:{veil}}}
.ci-hero::after{{content:"";position:absolute;left:0;right:0;bottom:-1px;height:120px;z-index:-1;background:linear-gradient(180deg,transparent,{bg});pointer-events:none}}
.ci-hero .ci-spark{{position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:
  radial-gradient(circle at 12% 26%,rgba(255,240,200,.85) 0 2px,transparent 3px),
  radial-gradient(circle at 84% 18%,rgba(255,240,200,.85) 0 2.5px,transparent 4px),
  radial-gradient(circle at 72% 62%,rgba(255,240,200,.7) 0 2px,transparent 3px),
  radial-gradient(circle at 26% 70%,rgba(255,240,200,.65) 0 2px,transparent 3px),
  radial-gradient(circle at 50% 12%,rgba(255,255,255,.8) 0 1.5px,transparent 3px),
  radial-gradient(circle at 92% 46%,rgba(255,240,200,.6) 0 1.6px,transparent 3px)}}
.ci-hero-in{{position:static;padding:150px 24px 64px;width:100%;max-width:1080px;margin:0 auto}}
.ci-kicker{{display:inline-flex;align-items:center;gap:14px;font-size:12.5px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:{kink};margin-bottom:18px;text-shadow:{ksh}}}
.ci-kicker::before,.ci-kicker::after{{content:"";width:46px;height:1px;background:linear-gradient(90deg,transparent,{line})}}
.ci-kicker::after{{background:linear-gradient(90deg,{line},transparent)}}
.ci-hero .ci-orn{{display:block;width:220px;height:1px;margin:0 auto 22px;background:linear-gradient(90deg,transparent,{line},transparent);position:relative}}
.ci-hero .ci-orn::after{{content:"❦";position:absolute;left:50%;top:-13px;transform:translateX(-50%);font-size:16px;color:{line}}}
.ci-hero h1{{font-family:{serif};font-weight:700;font-size:58px;line-height:1.28;letter-spacing:-0.01em;margin:0 0 16px;display:inline-block;color:{tink};text-shadow:{tsh}}}
.ci-hero h1 em{{font-style:normal;color:{tem};text-shadow:{tsh}}}
.ci-cta{{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}}
.ci-btn{{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:50px;padding:0 28px;border-radius:999px;font-size:16.5px;font-weight:700;letter-spacing:.01em;cursor:pointer;border:1px solid transparent;transition:.15s;text-decoration:none}}
.ci-btn-gold{{background:{btng};color:{btngt};box-shadow:{btnsh}}}
.ci-btn-gold:hover{{filter:brightness(1.05)}}
.ci-btn-ghost{{background:{btngo};color:{btngot};border-color:{btngob};backdrop-filter:blur(4px)}}
.ci-btn-ghost:hover{{background:{btngoh}}}
.ci-hero-note{{position:absolute;left:0;right:0;bottom:8px;margin:0 auto;max-width:1000px;display:block;padding:0 20px;border:0;border-radius:0;background:none;box-shadow:none;text-align:center;color:{nink};font-size:15px;font-weight:700;line-height:1.6;letter-spacing:-.01em;text-shadow:{nsh}}}
/* 빵 부스러기 — 결혼정보와 같은 자리 */
.crumb{{color:{crumb};margin:18px 2px 6px;font-size:13.5px;letter-spacing:-.01em}}
.crumb a:hover{{color:{line}}}
.crumb .sp{{color:{crumbsp}}}
.crumb b{{color:{crumbb};font-weight:700}}
@media (max-width:900px){{
  .ci-hero-in{{padding:150px 16px 64px}}
  .ci-hero h1{{font-size:34px}}
  .ci-kicker{{font-size:11px}}
  .ci-btn{{height:46px;padding:0 22px;font-size:15.5px}}
  .crumb{{margin:14px 2px 4px}}
}}
@media (max-width:760px){{
  .ci-hero-note{{font-size:13px;bottom:6px;padding:0 12px;line-height:1.55}}
}}
"""

# ── 밝은 사진 위 상단(흰 유리 메뉴) — family 픽스본 그대로 ──
HEAD_LIGHT = """
body.{pg} .bn{{position:absolute;top:0;left:0;right:0;z-index:6;background:transparent;border-bottom:0}}
body.{pg} .bn .bn-pic{{display:none}}
body.{pg} .bn::before{{background:{top}}}
body.{pg} .bn::after{{display:none}}
body.{pg} .bn-in{{min-height:0;padding:16px 0 0}}
body.{pg} .bn-title{{display:none}}
body.{pg} .gnb ul{{background:rgba(255,255,255,.86);box-shadow:0 8px 22px rgba(20,28,40,.16),inset 0 0 0 1px rgba(255,255,255,.7)}}
body.{pg} .gnb a{{color:#2A3444}}
body.{pg} .gnb a:hover{{background:rgba(20,28,40,.06);color:#12161F}}
body.{pg} .gnb li+li{{border-left-color:rgba(20,28,40,.12)}}
body.{pg} .brand .bt b{{color:#1B2430;text-shadow:0 1px 10px rgba(255,255,255,.7)}}
body.{pg} .brand .bt i{{color:#3E4A5C}}
body.{pg} .bn.sub .brand .team{{color:{team};font-size:36px;letter-spacing:-.045em;text-shadow:0 2px 14px rgba(255,251,243,.9)}}
body.{pg} .brand .vline{{height:34px;background:rgba(27,36,48,.30)}}
body.{pg} .bn-util{{color:#2A3444;text-shadow:0 1px 10px rgba(255,255,255,.7)}}
@media (max-width:760px){{
  body.{pg} .bn.sub .brand .team{{font-size:23px}}
  body.{pg} .brand .vline{{height:22px}}
}}
"""

# ── 어두운 사진 위 상단(원래의 남색 알약 메뉴 유지, 배경만 투명) ──
HEAD_DARK = """
body.{pg} .bn{{position:absolute;top:0;left:0;right:0;z-index:6;background:transparent;border-bottom:0}}
body.{pg} .bn .bn-pic{{display:none}}
body.{pg} .bn::before{{background:{top}}}
body.{pg} .bn::after{{display:none}}
body.{pg} .bn-in{{min-height:0;padding:16px 0 0}}
body.{pg} .bn-title{{display:none}}
"""

WHITE_STROKE = ("-1.4px 0 0 #fff,1.4px 0 0 #fff,0 -1.4px 0 #fff,0 1.4px 0 #fff,"
                "-1px -1px 0 #fff,1px -1px 0 #fff,-1px 1px 0 #fff,1px 1px 0 #fff,"
                "0 3px 22px rgba(255,252,246,.75)")
DARK_STROKE = ("-1.4px 0 0 #0B1830,1.4px 0 0 #0B1830,0 -1.4px 0 #0B1830,0 1.4px 0 #0B1830,"
               "-1px -1px 0 #0B1830,1px -1px 0 #0B1830,-1px 1px 0 #0B1830,1px 1px 0 #0B1830,"
               "0 4px 26px rgba(2,8,18,.9)")

BOARDS = [
    dict(
        key="market", src="market.html", out="_시안-교회정보-hero-20261219.html", pg="pg-market",
        label="교회정보(나눔 장터)", img="assets/img/_시안/market-hero-20261219.jpg", bg="#FCF7EC",
        aria="교회정보 나눔 장터 안내", bgalt="교회 주차장에서 열린 나눔 장터 배경 사진",
        kicker="Church Market · 교회정보", title="이웃과 나누는 <em>나눔 장터</em>",
        cta1=("물품 글쓰기", "write.html?b=market"), cta2=("교회정보 보기", "#ci-list"),
        note="백석총회 교회정보팀 교회정보 — 교회의 비품과 성구를 이웃과 나누는 나눔 장터입니다. 목록은 누구나 보시고, 등록한 글은 관리자 확인 후 게시됩니다.",
        crumb=("교회정보", "market.html", "게시판"),
        bright=True,
        veil=("linear-gradient(180deg,rgba(214,178,110,.24) 0%,rgba(222,190,132,.12) 18%,rgba(255,250,238,.05) 46%,rgba(252,244,226,.26) 100%),"
              "radial-gradient(58% 66% at 50% 44%,rgba(255,249,234,.44),rgba(255,249,234,0) 72%)"),
        top="linear-gradient(180deg,rgba(208,170,104,.32) 0%,rgba(212,176,116,.14) 54%,rgba(212,176,116,0) 100%)",
        team="#6E4F12", kink="#6B4C10", line="#C29B50", tink="#2A2317", tem="#8A5F12", tsh=WHITE_STROKE,
        ksh="0 1px 12px rgba(255,250,240,.9)", nink="#7C5714",
        nsh="0 1px 12px rgba(255,252,246,.95),0 0 3px rgba(255,252,246,.9)",
        btng="linear-gradient(180deg,#F0DDB0 0%,#D2AE6A 100%)", btngt="#2E2418",
        btnsh="0 10px 26px rgba(120,90,30,.30),inset 0 1px 0 rgba(255,255,255,.6)",
        btngo="rgba(255,250,240,.78)", btngot="#3A3020", btngob="rgba(58,48,32,.32)", btngoh="rgba(255,250,240,.95)",
        crumb_="#8A7E6C", crumbsp="#CDBFA5", crumbb="#4B4050",
    ),
    dict(
        key="recruit", src="recruit.html", out="_시안-목회정보-hero-20261219.html", pg="pg-recruit",
        label="목회정보(서재에서 직무하는 목사)", img="assets/img/_시안/ministry-hero-20261219.jpg", bg="#EEF4FB",
        aria="목회정보 안내", bgalt="서재 책상에 앉아 직무하는 목사의 모습 배경 사진",
        kicker="Ministry · 목회정보", title="사역을 잇는 <em>동역의 자리</em>",
        cta1=("모집 글쓰기", "write.html?b=recruit"), cta2=("목회정보 보기", "#ci-list"),
        note="백석총회 교회정보팀 목회정보 — 사역자를 찾는 교회와 사역할 교회를 찾는 목회자를 잇는 자리입니다. 목회자 모집·목회자 지원·교회건물 정보를 한곳에서 보실 수 있습니다.",
        crumb=("목회정보", "recruit.html", "게시판"),
        bright=False,
        veil=("linear-gradient(180deg,rgba(7,14,30,.58) 0%,rgba(7,14,30,.24) 22%,rgba(7,14,30,.22) 50%,rgba(7,14,30,.56) 100%),"
              "radial-gradient(58% 68% at 50% 44%,rgba(7,14,30,.34),rgba(7,14,30,0) 74%)"),
        top="linear-gradient(180deg,rgba(6,12,26,.62) 0%,rgba(6,12,26,.26) 54%,rgba(6,12,26,0) 100%)",
        team="#F0DCA8", kink="#E7C87A", line="#C9A45A", tink="#FBF3DA", tem="#EBCE86", tsh=DARK_STROKE,
        ksh="0 1px 12px rgba(2,8,18,.9)", nink="#F1E5C4",
        nsh="0 1px 12px rgba(2,8,18,.95),0 0 3px rgba(2,8,18,.9)",
        btng="linear-gradient(180deg,#EAD39B 0%,#C9A45A 100%)", btngt="#221709",
        btnsh="0 10px 26px rgba(0,0,0,.40),inset 0 1px 0 rgba(255,255,255,.5)",
        btngo="rgba(255,255,255,.12)", btngot="#F7EFDB", btngob="rgba(247,239,219,.6)", btngoh="rgba(255,255,255,.22)",
        crumb_="#6F7E94", crumbsp="#A7B4C6", crumbb="#33445E",
    ),
    dict(
        key="local", src="local.html", out="_시안-농어촌-hero-20261219.html", pg="pg-local",
        label="농어촌 교회 지원(시골 교회·생산품)", img="assets/img/_시안/local-hero-20261219.jpg", bg="#F8F8EC",
        aria="농어촌 교회 지원 안내", bgalt="시골 교회와 수확물이 함께 보이는 배경 사진",
        kicker="Rural Church · 농어촌 교회 지원", title="시골 교회와 함께하는 <em>풍성한 나눔</em>",
        cta1=("상품 글쓰기", "write.html?b=local"), cta2=("농어촌 교회 보기", "#ci-list"),
        note="백석총회 교회정보팀 농어촌 교회 지원 — 농어촌 교회의 생산품 판매와 지원 소식을 안내합니다. 목록은 누구나 보시고, 등록한 글은 관리자 확인 후 게시됩니다.",
        crumb=("농어촌 교회 지원", "local.html", "게시판"),
        bright=True,
        veil=("linear-gradient(180deg,rgba(92,120,72,.28) 0%,rgba(120,146,96,.14) 18%,rgba(250,248,236,.03) 46%,rgba(244,244,226,.26) 100%),"
              "radial-gradient(58% 66% at 50% 44%,rgba(250,248,234,.42),rgba(250,248,234,0) 72%)"),
        top="linear-gradient(180deg,rgba(84,108,66,.34) 0%,rgba(96,120,76,.14) 54%,rgba(96,120,76,0) 100%)",
        team="#3F5A24", kink="#48601C", line="#7E9A4A", tink="#26301D", tem="#4F6A1F", tsh=WHITE_STROKE,
        ksh="0 1px 12px rgba(250,252,240,.9)", nink="#4D5E1E",
        nsh="0 1px 12px rgba(252,253,244,.95),0 0 3px rgba(252,253,244,.9)",
        btng="linear-gradient(180deg,#E9DFA8 0%,#BEB266 100%)", btngt="#26250F",
        btnsh="0 10px 26px rgba(60,70,30,.30),inset 0 1px 0 rgba(255,255,255,.6)",
        btngo="rgba(250,248,236,.78)", btngot="#33341E", btngob="rgba(51,52,30,.32)", btngoh="rgba(250,248,236,.95)",
        crumb_="#7C8168", crumbsp="#C6C9AE", crumbb="#3E4732",
    ),
]

for b in BOARDS:
    src = (ROOT / b["src"]).read_text(encoding="utf-8")
    out = src

    # 1) body class
    assert '<body class="" data-menu=' in out, b["src"]
    out = out.replace('<body class="" data-menu=', '<body class="%s" data-menu=' % b["pg"], 1)

    # 2) style before </head>
    css = HERO_BASE.format(
        label=b["label"], pg=b["pg"], bg=b["bg"], img=b["img"], veil=b["veil"], serif=SERIF,
        kink=b["kink"], ksh=b["ksh"], line=b["line"], tink=b["tink"], tem=b["tem"], tsh=b["tsh"],
        btng=b["btng"], btngt=b["btngt"], btnsh=b["btnsh"], btngo=b["btngo"], btngot=b["btngot"],
        btngob=b["btngob"], btngoh=b["btngoh"], nink=b["nink"], nsh=b["nsh"],
        crumb=b["crumb_"], crumbsp=b["crumbsp"], crumbb=b["crumbb"],
    )
    css += (HEAD_LIGHT if b["bright"] else HEAD_DARK).format(pg=b["pg"], top=b["top"], team=b["team"])
    style = '\n<style id="ci-hero-시안">%s</style>\n' % css
    assert "</head>" in out
    out = out.replace("</head>", style + "</head>", 1)

    # 3) hero + crumb markup
    hero = (
        '\n<main class="page">\n'
        '<section class="ci-hero" aria-label="{aria}">\n'
        '  <div class="ci-bg" role="img" aria-label="{bgalt}"></div>\n'
        '  <div class="ci-veil"></div>\n'
        '  <span class="ci-spark" aria-hidden="true"></span>\n'
        '  <div class="ci-hero-in">\n'
        '    <span class="ci-kicker">{kicker}</span>\n'
        '    <span class="ci-orn" aria-hidden="true"></span>\n'
        '    <h1>{title}</h1>\n'
        '    <div class="ci-cta">\n'
        '      <a class="ci-btn ci-btn-gold" href="{h1}">{t1}</a>\n'
        '      <a class="ci-btn ci-btn-ghost" href="{h2}">{t2}</a>\n'
        '    </div>\n'
        '    <p class="ci-hero-note">{note}</p>\n'
        '  </div>\n'
        '</section>\n'
        '<div class="wrap">\n'
        '  <div class="crumb"><a href="index.html">홈</a><span class="sp">›</span><a href="{chref}">{ctext}</a><span class="sp">›</span><b>{cnow}</b></div>\n'
        '  <div class="sheet" id="ci-list">'
    ).format(aria=b["aria"], bgalt=b["bgalt"], kicker=b["kicker"], title=b["title"],
             h1=b["cta1"][1], t1=b["cta1"][0], h2=b["cta2"][1], t2=b["cta2"][0], note=b["note"],
             chref=b["crumb"][1], ctext=b["crumb"][0], cnow=b["crumb"][2])

    old_open = '<main class="page"><div class="wrap"><div class="sheet">'
    assert old_open in out, b["src"]
    out = out.replace(old_open, hero, 1)

    dst = ROOT / b["out"]
    dst.write_text(out, encoding="utf-8")
    print("wrote", dst.name, len(out), "bytes")
