# -*- coding: utf-8 -*-
"""히어로 라이브 적용 — 2026-12-19 (목사님 픽스 뒤)
_시안-<게시판>-hero-20261219.html 3종을 실제 market.html·recruit.html·local.html에 반영한다.
- 생성 이미지 3장을 assets/img/ 확정 이름으로 복사하고 참조에 캐시 버스터(?v=20261219e)를 붙인다.
- 모바일(≤768px) 제목 겹침 수정: 글자 크기 축소(clamp)·word-break:keep-all·line-height 조정,
  560px 이하에서는 제목의 강조부(em)를 아랫줄로 내려 자연스러운 두 줄로 만든다.
"""
import pathlib
import shutil

ROOT = pathlib.Path("/workspace/work/churchinfo-deploy")
VER = "?v=20261219e"

BOARDS = [
    dict(out="_시안-교회정보-hero-20261219.html", dst="market.html",
         oldimg="assets/img/_시안/market-hero-20261219.jpg", newimg="assets/img/market-hero.jpg"),
    dict(out="_시안-목회정보-hero-20261219.html", dst="recruit.html",
         oldimg="assets/img/_시안/ministry-hero-20261219.jpg", newimg="assets/img/ministry-hero.jpg"),
    dict(out="_시안-농어촌-hero-20261219.html", dst="local.html",
         oldimg="assets/img/_시안/local-hero-20261219.jpg", newimg="assets/img/local-hero.jpg"),
]

MOBILE_CSS = """
/* 모바일 제목 — 2026-12-19 목사님 지시(390px에서 제목 글씨가 겹쳐 보임) 반영 */
@media (max-width:768px){
  .ci-hero h1{font-size:28px;line-height:1.42;letter-spacing:-.02em;word-break:keep-all;overflow-wrap:normal}
}
@media (max-width:560px){
  .ci-hero h1{font-size:clamp(22px,7vw,28px);line-height:1.45}
  .ci-hero h1 em{display:block}
}
"""

ANCHOR = "@media (max-width:760px){\n  .ci-hero-note{font-size:13px;bottom:6px;padding:0 12px;line-height:1.55}\n}\n"

for b in BOARDS:
    # 1) 이미지 복사(원본은 _시안/에 그대로 남긴다)
    srcimg = ROOT / b["oldimg"]
    dstimg = ROOT / b["newimg"]
    shutil.copyfile(srcimg, dstimg)

    out = (ROOT / b["out"]).read_text(encoding="utf-8")

    # 2) 시안 표시 → 라이브 표시
    assert '<style id="ci-hero-시안">' in out
    out = out.replace('<style id="ci-hero-시안">', '<style id="ci-hero">', 1)
    out = out.replace(" 히어로 시안 — 2026-12-19 (임시 파일 전용)", " 히어로 — 2026-12-19 라이브 적용")
    out = out.replace("▸ 실제 적용은 목사님 픽스 뒤에 합니다.", "▸ 2026-12-19 목사님 픽스 후 라이브 적용(시안과 같은 값).")

    # 3) 이미지 경로 + 캐시 버스터
    assert b["oldimg"] in out
    out = out.replace(b["oldimg"], b["newimg"] + VER)

    # 4) 모바일 제목 수정 규칙 삽입
    assert out.count(ANCHOR) == 1, b["out"]
    out = out.replace(ANCHOR, ANCHOR + MOBILE_CSS, 1)

    (ROOT / b["dst"]).write_text(out, encoding="utf-8")
    print("applied", b["out"], "->", b["dst"], len(out), "bytes; img", b["newimg"], dstimg.stat().st_size, "bytes")
