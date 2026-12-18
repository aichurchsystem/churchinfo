/* =========================================================
   백석총회 교회정보팀 홈페이지 — 기준 데이터 (2026-12-01)
   ▸ 화면에 보이는 값은 모두 이 파일에서 고칩니다.
   ▸ 확정되지 않은 값은 CI.placeholders 목록에 모아 두었습니다.
   ▸ 게시물 예시는 화면 검토용이며 실제 등록 자료가 아닙니다.
   ========================================================= */
(function () {
  "use strict";

  /* ── 사이트 기본 정보 ───────────────────────────── */
  var CONFIG = {
    orgLine: "대한예수교장로회",
    orgName: "백석총회",
    team: "교회정보팀",
    tagline: ["함께 세워가는 교회,", "더 넓은 사역의 길."],
    footerName: "대한예수교장로회 백석총회 교회정보팀",
    staff: [
      { role: "담당 총무", name: "김종용 목사", tel: "010-9971-5004" },
      { role: "팀장", name: "나종원 목사", tel: "" }
    ],
    contactTel: "010-9971-5004",
    /* 총회 본부 주소 — 푸터에 표시됩니다 */
    orgAddr: "서울특별시 서초구 남부순환로 2221 (방배동) 06702",
    orgTel: "02-584-6885",
    orgFax: "02-521-2729",
    version: "운영판 · 2026. 12. 7.",
    /* 게시글 등록 후 관리자 확인을 거쳐 공개 (기획안 3쪽) */
    approvalOn: true
  };

  var REGIONS = ["전체 지역", "서울", "경기", "인천", "부산", "대구", "광주", "대전", "울산", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주", "미정"];

  /* 노회 목록 — 화면 확인용 예시이며 실제 명단으로 교체합니다. */
  var PRESB = ["전체 노회", "서울강동노회", "서울동부노회", "서울서부노회", "경기노회", "인천노회", "강원노회", "충북노회", "충남노회", "대전노회", "전북노회", "전남노회", "광주노회", "대구노회", "경북노회", "부산노회", "경남노회", "울산노회", "제주노회"];

  /* 지역연결 품목 — 화면 확인용 예시 */
  var ITEMS = ["전체 품목", "골", "김치", "배추", "도토리묵", "참기름", "기타"];

  function rows(list) {
    return list.map(function (r, i) {
      return {
        no: list.length - i,
        div: r[0], title: r[1], region: r[2], price: r[3], status: r[4],
        date: r[5] || "—", area: r[6] || "",
        presby: r[7] || "", approved: true
      };
    });
  }

  var B = {};

  /* ───────────────── 목회정보 ───────────────── */
  B.recruit = {
    key: "recruit", name: "목회자 모집", menu: "목회정보", group: "ministry",
    writeLabel: "모집 글쓰기", unit: "모집 공고",
    heading: "사역자를 찾는 교회의 모집 공고",
    statusDefault: "모집중",
    filters: [
      { key: "div", label: "전체 직분", opts: ["전체 직분", "후임자", "부목사", "전임사역자", "파트타임"] },
      { key: "presby", label: "전체 노회", opts: PRESB },
      { key: "region", label: "전체 지역", opts: REGIONS }
    ],
    cols: [
      { k: "no", l: "번호", c: "no", w: 62 }, { k: "div", l: "구분", w: 108 }, { k: "title", l: "제목", c: "ti" },
      { k: "region", l: "지역", w: 122 }, { k: "date", l: "등록일", c: "dt", w: 112 }, { k: "status", l: "상태", c: "st", w: 100 }
    ],
    badge: { "모집중": "navy", "마감": "gray", "승인대기": "gold", "반려": "gray" },
    docFields: ["교회명", "소재지", "모집 분야", "담당 사역", "지원 자격", "사례 및 지원", "제출 서류", "접수 기간 및 방법", "문의처"],
    docClose: "교회와 함께 사역하실 {div}을 모십니다. 자세한 사항은 위 문의처로 문의해 주세요.",
    rows: [],
    fields: [
      { k: "church", l: "교회명", req: 1 },
      { k: "addr", l: "소재지", req: 1, hint: "시·군·구까지 적어 주세요." },
      { k: "presby", l: "소속 노회", req: 1, type: "select", opts: PRESB.slice(1) },
      { k: "div", l: "모집 분야", req: 1, type: "select", opts: ["후임자", "부목사", "전임사역자", "파트타임"] },
      { k: "region", l: "지역", req: 1, type: "select", opts: REGIONS.slice(1) },
      { k: "duty", l: "담당 사역" },
      { k: "qual", l: "지원 자격" },
      { k: "pay", l: "사례 및 지원", hint: "사례·주거·차량 등 지원 내용을 적어 주세요." },
      { k: "docs", l: "제출 서류" },
      { k: "period", l: "접수 기간 및 방법", req: 1 },
      { k: "contact", l: "문의처", req: 1 }
    ]
  };

  B.support = {
    key: "support", name: "목회자 지원", menu: "목회정보", group: "ministry",
    writeLabel: "지원 글쓰기", unit: "지원 글",
    heading: "사역할 교회를 찾는 목회자의 지원 글",
    statusDefault: "지원중",
    filters: [
      { key: "div", label: "전체 직분", opts: ["전체 직분", "후임자", "부목사", "전임사역자", "파트타임"] },
      { key: "presby", label: "전체 노회", opts: PRESB },
      { key: "region", label: "전체 지역", opts: REGIONS }
    ],
    cols: [
      { k: "no", l: "번호", c: "no", w: 62 }, { k: "div", l: "구분", w: 108 }, { k: "title", l: "제목", c: "ti" },
      { k: "region", l: "희망 지역", w: 122 }, { k: "date", l: "등록일", c: "dt", w: 112 }, { k: "status", l: "상태", c: "st", w: 100 }
    ],
    badge: { "지원중": "navy", "마감": "gray", "승인대기": "gold", "반려": "gray" },
    docFields: ["희망 분야", "희망 지역", "사역 경력", "자기소개", "제출 서류", "연락처"],
    docClose: "사역지를 찾고 있는 {div}입니다. 자세한 사항은 위 연락처로 문의해 주세요.",
    rows: [],
    fields: [
      { k: "name", l: "성명", req: 1 },
      { k: "presby", l: "소속 노회", req: 1, type: "select", opts: PRESB.slice(1) },
      { k: "div", l: "현재 직분", req: 1, type: "select", opts: ["후임자", "부목사", "전임사역자", "파트타임"] },
      { k: "region", l: "희망 지역", req: 1, type: "select", opts: REGIONS.slice(1) },
      { k: "career", l: "사역 경력", hint: "사역 기간과 담당했던 부서를 적어 주세요." },
      { k: "intro", l: "자기소개", type: "textarea" },
      { k: "docs", l: "제출 서류" },
      { k: "contact", l: "연락처", req: 1, hint: "관리자 확인 후 공개됩니다." }
    ]
  };

  B.building = {
    key: "building", name: "교회건물", menu: "목회정보", group: "ministry",
    writeLabel: "건물 글쓰기", unit: "건물 정보",
    heading: "교회 건물의 매매·전세·월세 정보",
    statusDefault: "등록중",
    filters: [
      { key: "div", label: "전체 거래", opts: ["전체 거래", "매매", "전세", "월세"] },
      { key: "presby", label: "전체 노회", opts: PRESB },
      { key: "region", label: "전체 지역", opts: REGIONS }
    ],
    cols: [
      { k: "no", l: "번호", c: "no", w: 62 }, { k: "div", l: "거래", w: 86 }, { k: "title", l: "제목", c: "ti" },
      { k: "region", l: "지역", w: 112 }, { k: "area", l: "면적", w: 128 }, { k: "price", l: "금액", w: 168 }, { k: "status", l: "상태", c: "st", w: 92 }
    ],
    badge: { "등록중": "navy", "마감": "gray", "승인대기": "gold", "반려": "gray" },
    docFields: ["소재지", "거래 구분", "건물 면적", "금액", "건물 설명", "거래 조건", "문의처"],
    docClose: "건물 설명과 사진, 거래 조건, 문의처 등 일반게시글 형태로 등록합니다.",
    rows: [],
    fields: [
      { k: "deal", l: "거래 구분", req: 1, type: "select", opts: ["매매", "전세", "월세"] },
      { k: "presby", l: "소속 노회", type: "select", opts: PRESB.slice(1) },
      { k: "region", l: "지역", req: 1, type: "select", opts: REGIONS.slice(1) },
      { k: "area", l: "건물 면적", req: 1, hint: "예) 지상 2층 82평" },
      { k: "price", l: "금액", req: 1, hint: "예) 3억 8,000만 원 / 보증 3,000·월 120만 원" },
      { k: "desc", l: "건물 설명", type: "textarea" },
      { k: "cond", l: "거래 조건" },
      { k: "photo", l: "건물 사진", type: "file", hint: "JPG·PNG, 5MB 이하 (최대 3장, 첫 장만 표시)" },
      { k: "contact", l: "문의처", req: 1 }
    ]
  };

  /* ───────────────── 교회정보 ───────────────── */
  B.market = {
    key: "market", name: "벼룩시장", menu: "교회정보", group: "church",
    writeLabel: "물품 글쓰기", unit: "물품 정보",
    heading: "교회 비품·성구·악기·방송장비 등의 나눔과 판매",
    statusDefault: "판매중",
    filters: [
      { key: "div", label: "전체 품목", opts: ["전체 품목", "나눔", "판매", "성구", "비품", "악기", "방송장비"] },
      { key: "region", label: "전체 지역", opts: REGIONS }
    ],
    cols: [
      { k: "no", l: "번호", c: "no", w: 62 }, { k: "div", l: "구분", w: 92 }, { k: "title", l: "제목", c: "ti" },
      { k: "region", l: "지역", w: 120 }, { k: "price", l: "금액", w: 132 }, { k: "status", l: "상태", c: "st", w: 96 }
    ],
    badge: { "나눔중": "navy", "판매중": "navy", "완료": "gray", "승인대기": "gold", "반려": "gray" },
    docFields: ["물품 설명", "수량", "상태", "인수 방법", "문의처"],
    docClose: "물품 설명·사진·수량·상태·인수 방법·문의처 등을 본문에 작성하는 방식으로 구성합니다.",
    rows: [],
    fields: [
      { k: "div", l: "구분", req: 1, type: "select", opts: ["나눔", "판매"] },
      { k: "item", l: "물품명", req: 1 },
      { k: "region", l: "지역", req: 1, type: "select", opts: REGIONS.slice(1) },
      { k: "qty", l: "수량", req: 1 },
      { k: "price", l: "금액", hint: "나눔은 ‘무료’로 적어 주세요." },
      { k: "desc", l: "물품 설명", type: "textarea", req: 1, hint: "사용 기간, 상태, 파손 여부 등을 적어 주세요." },
      { k: "how", l: "인수 방법", req: 1, hint: "직접 수령·택배 등" },
      { k: "photo", l: "물품 사진", type: "file" },
      { k: "contact", l: "문의처", req: 1 }
    ]
  };

  B.mou = {
    key: "mou", name: "MOU", menu: "교회정보", group: "church",
    writeLabel: "기업 등록", unit: "협약 기업", searchOnly: true, adminOnly: true,
    heading: "협약 기업을 확인하고 기업 홈페이지로 바로 이동할 수 있습니다.",
    filters: [
      { key: "div", label: "전체 분야", opts: ["전체 분야", "화훼", "성구", "행사·기념품", "방송·음향", "성의", "전도용품", "자동차정비", "기타"] }
    ],
    cols: [
      { k: "no", l: "번호", c: "no", w: 62 }, { k: "div", l: "분야", w: 100 }, { k: "title", l: "기업명", c: "ti", w: 170 },
      { k: "etc", l: "협약 내용", c: "ti" }, { k: "link", l: "바로가기", c: "link", w: 156 }
    ],
    badge: {},
    docFields: ["기업명", "분야", "협약 내용", "기업 소개", "연결 주소"],
    docClose: "기업명·소개 내용·연결 주소는 관리자가 등록·수정합니다.",
    rows: [],
    fields: [
      { k: "company", l: "기업명", req: 1 },
      { k: "div", l: "분야", req: 1, type: "select", opts: ["화훼", "성구", "행사·기념품", "방송·음향", "성의", "전도용품", "자동차정비", "기타"] },
      { k: "content", l: "협약 내용", req: 1 },
      { k: "intro", l: "기업 소개", type: "textarea" },
      { k: "link", l: "연결 주소", req: 1, hint: "https:// 부터 적어 주세요. 새 창으로 열립니다." }
    ]
  };

  /* ───────────────── 농어촌 교회 지원 ───────────────── */
  B.local = {
    key: "local", name: "농어촌 교회 지원", menu: "농어촌 교회 지원", group: "local",
    writeLabel: "상품 글쓰기", unit: "상품 안내",
    heading: "농어촌 교회 생산품 판매 지원",
    subheading: "농어촌 교회의 생산품 판매와 지원 소식을 안내합니다.",
    statusDefault: "판매중",
    filters: [
      { key: "div", label: "전체 품목", opts: ITEMS },
      { key: "presby", label: "전체 노회", opts: PRESB },
      { key: "region", label: "전체 지역", opts: REGIONS }
    ],
    cols: [
      { k: "no", l: "번호", c: "no", w: 62 }, { k: "div", l: "품목", w: 96 }, { k: "title", l: "제목", c: "ti" },
      { k: "region", l: "지역", w: 132 }, { k: "price", l: "가격", w: 156 }, { k: "ask", l: "문의", c: "ask", w: 104 }
    ],
    badge: { "판매중": "navy", "마감": "gray", "승인대기": "gold", "반려": "gray" },
    docFields: ["소속 노회", "교회명", "담임목사", "교회 직분", "판매자 성명", "생산 지역", "품목 및 원산지", "용량·수량 및 판매 가격", "배송 방법 및 배송비", "주문·문의 연락처", "교환·반품 안내"],
    docRequired: [0, 1, 2, 3],
    docClose: "상품 정보와 구매 조건을 확인하신 후 판매자에게 직접 문의해 주세요.",
    rows: [],
    fields: [
      { k: "presby", l: "소속 노회", req: 1, type: "select", opts: PRESB.slice(1) },
      { k: "church", l: "교회명", req: 1 },
      { k: "pastor", l: "담임목사", req: 1 },
      { k: "office", l: "교회 직분", req: 1, hint: "판매자와의 관계를 적어 주세요." },
      { k: "div", l: "품목", req: 1, type: "select", opts: ITEMS.slice(1), hint: "목록의 품목 분류에 쓰입니다." },
      { k: "seller", l: "판매자 성명" },
      { k: "region", l: "생산 지역", req: 1, type: "select", opts: REGIONS.slice(1) },
      { k: "item", l: "품목 및 원산지", req: 1, hint: "예) 골 / 국내산" },
      { k: "volume", l: "용량·수량 및 판매 가격", req: 1 },
      { k: "ship", l: "배송 방법 및 배송비" },
      { k: "contact", l: "주문·문의 연락처", req: 1 },
      { k: "refund", l: "교환·반품 안내", hint: "교환·반품이 가능한 기간과 조건을 적어 주세요." },
      { k: "photo", l: "상품 사진", type: "file" }
    ]
  };

  /* ───────────────── 결혼정보 ───────────────── */
  B.family = {
    key: "family", name: "결혼정보", menu: "결혼정보", group: "family",
    writeLabel: "등록", unit: "결혼정보",
    heading: "결혼정보 게시판",
    locked: true,
    statusDefault: "게시",
    filters: [
      { key: "div", label: "전체 분류", opts: ["전체 분류", "결혼정보", "자녀", "가정", "교육", "공지"] }
    ],
    cols: [
      { k: "no", l: "번호", c: "no", w: 62 }, { k: "div", l: "분류", w: 108 }, { k: "title", l: "제목", c: "ti" },
      { k: "writer", l: "작성자", w: 110 }, { k: "date", l: "등록일", c: "dt", w: 112 }, { k: "status", l: "상태", c: "st", w: 100 }
    ],
    badge: { "검토중": "soft", "준비중": "soft", "게시": "navy", "승인대기": "gold", "반려": "gray" },
    docFields: ["분류", "구분", "성별", "이름", "생년월일", "학력", "연락처", "주소", "소속 교회", "담임 목사 이름", "노회", "배우자 이상형", "내용", "기타"],
    docClose: "",
    rows: [
      { no: 12, sample: 1, div: "결혼정보", date: "2026-12-19", approved: true, gender: "여", writer: "김민서", birth: "1996", region: "서울", marital: "초혼", target: "배우자", state: "배우자 구함", etc: "서울에 다니는 청년입니다", intro: "주일이 기다려지는 신앙생활을 하고 있습니다. 청년부 찬양팀으로 섬기고 있어요.", church: "한빛교회", pastor: "김은호 목사", presby: "서울동노회", edu: "대학교 졸업", spouse: "같이 웃고 같이 기도할 수 있는 사람", photo: "assets/img/family/f1-ai.jpg" },
      { no: 11, sample: 1, div: "결혼정보", date: "2026-12-19", approved: true, gender: "남", writer: "이준호", birth: "1991", region: "경기", marital: "재혼", target: "선교사", state: "데이트 중", etc: "선교사를 준비하고 있습니다", intro: "내년에 선교지로 떠날 준비를 하고 있습니다. 함께 기도하며 걸어갈 동역자를 기다립니다.", church: "소망교회", pastor: "이재석 목사", presby: "경기남노회", edu: "신학대학원 졸업", spouse: "선교의 마음을 함께 나눌 사람", photo: "assets/img/family/m1-ai.jpg" },
      { no: 10, sample: 1, div: "결혼정보", date: "2026-12-19", approved: true, gender: "여", writer: "박서연", birth: "1998", region: "부산", marital: "초혼", target: "배우자", state: "배우자 구함", etc: "부산에서 교사로 일합니다", intro: "아이들을 가르치며 보냅니다. 맑은 마음으로 가정을 세우고 싶습니다.", church: "부산중앙교회", pastor: "박정훈 목사", presby: "부산노회", edu: "사범대학 졸업", spouse: "가정을 소중히 여기는 사람", photo: "assets/img/family/f2-ai.jpg" },
      { no: 9, sample: 1, div: "결혼정보", date: "2026-12-19", approved: true, gender: "남", writer: "최도현", birth: "1993", region: "서울", marital: "초혼", target: "배우자", state: "완료", etc: "자경교회 목사입니다", intro: "작은 교회를 섬기고 있습니다. 함께 기도할 수 있는 한 사람을 만나고 싶습니다.", church: "자경교회", pastor: "최영호 목사", presby: "서울북노회", edu: "신학대학원 졸업", spouse: "목회를 함께 이해해 줄 사람", photo: "assets/img/family/m2-ai.jpg" },
      { no: 8, sample: 1, div: "결혼정보", date: "2026-12-19", approved: true, gender: "여", writer: "정하윤", birth: "1994", region: "대전", marital: "재혼", target: "선교사", state: "데이트 중", etc: "선교사를 준비하고 있습니다", intro: "선교의 자리에서 사람을 사랑하며 살고 싶습니다. 기도로 함께 걸어갈 분을 기다립니다.", church: "대전은혜교회", pastor: "정민수 목사", presby: "대전노회", edu: "간호대학 졸업", spouse: "선교지에서 함께 살 사람", photo: "assets/img/family/f3-ai.jpg" },
      { no: 7, sample: 1, div: "결혼정보", date: "2026-12-19", approved: true, gender: "남", writer: "한지우", birth: "1990", region: "인천", marital: "초혼", target: "배우자", state: "완료", etc: "인천에서 직장을 다닙니다", intro: "기도와 말씀으로 가정을 세우기 원합니다. 조용한 신앙생활을 하고 있습니다.", church: "인천성도교회", pastor: "한기범 목사", presby: "인천노회", edu: "대학교 졸업", spouse: "조용히 신앙을 지켜 갈 사람", photo: "assets/img/family/m3-ai.jpg" },
      { no: 6, sample: 1, div: "결혼정보", date: "2026-12-19", approved: true, gender: "여", writer: "윤예린", birth: "2000", region: "대구", marital: "초혼", target: "배우자", state: "배우자 구함", etc: "대구에서 청년입니다", intro: "조용한 사랑으로 은혜를 전하고 싶습니다. 교회 학교에서 섬기고 있어요.", church: "대구동성교회", pastor: "윤성호 목사", presby: "대구노회", edu: "대학교 졸업", spouse: "교회 학교에서 함께 섬길 사람", photo: "assets/img/family/f4-ai.jpg" },
      { no: 5, sample: 1, div: "결혼정보", date: "2026-12-19", approved: true, gender: "남", writer: "오세준", birth: "1997", region: "광주", marital: "초혼", target: "선교사", state: "데이트 중", etc: "광주에서 선교사를 준비합니다", intro: "먼 땅에서도 함께 할 동역자를 기다립니다. 신학을 공부하고 있습니다.", church: "광주빛교회", pastor: "오현석 목사", presby: "광주노회", edu: "신학대학원 재학", spouse: "먼 땅에서도 함께할 사람", photo: "assets/img/family/m4-ai.jpg" },
      { no: 4, sample: 1, div: "결혼정보", date: "2026-12-19", approved: true, gender: "여", writer: "서다은", birth: "1989", region: "서울", marital: "재혼", target: "배우자", state: "완료", etc: "서울에서 일하고 있습니다", intro: "서로의 믿음을 지켜 주는 가정을 꿈꿉니다. 차분한 사람입니다.", church: "서울강변교회", pastor: "서동진 목사", presby: "서울강동노회", edu: "대학원 졸업", spouse: "차분히 대화할 수 있는 사람", photo: "assets/img/family/f5-ai.jpg" },
      { no: 3, sample: 1, div: "결혼정보", date: "2026-12-19", approved: true, gender: "남", writer: "강현우", birth: "1986", region: "울산", marital: "초혼", target: "배우자", state: "배우자 구함", etc: "울산에서 회사를 다니고 있습니다", intro: "말씀 앞에 바르게 서는 가정을 이루고 싶습니다.", church: "울산산성교회", pastor: "강대현 목사", presby: "울산노회", edu: "공과대학 졸업", spouse: "말씀 앞에 바른 사람", photo: "assets/img/family/m5-ai.jpg" }
    ],
    /* 등록 폼 — 2026-12-18 목사님이 불러 주신 결혼정보 전용 항목(순서 그대로).
       목록 분류 필터(결혼정보/자녀/가정/교육/공지)를 지키려고 기존 ‘분류’ 선택 칸을 맨 앞에 둡니다. */
    fields: [
      { k: "div", l: "분류", req: 1, type: "select", opts: ["결혼정보", "자녀", "가정", "교육", "공지"] },
      { k: "marital", l: "구분", type: "select", opts: ["초혼", "재혼"] },
      { k: "gender", l: "성별", type: "select", opts: ["남", "여"] },
      { k: "writer", l: "이름", req: 1, hint: "목록의 작성자로 표시됩니다." },
      { k: "birth", l: "생년월일", req: 1, hint: "예) 1990-01-01" },
      { k: "edu", l: "학력" },
      { k: "contact", l: "연락처", req: 1, hint: "전화 또는 이메일" },
      { k: "addr", l: "주소", hint: "거주 지역" },
      { k: "church", l: "소속 교회" },
      { k: "pastor", l: "담임 목사 이름" },
      { k: "presby", l: "노회", type: "select", opts: PRESB.slice(1) },
      { k: "photo", l: "사진", req: 1, type: "file", accept: "image/jpeg,image/png", hint: "JPG·PNG 1장 · 꼭 올려 주세요 · 8MB 이하" },
      { k: "spouse", l: "배우자 이상형", type: "textarea", hint: "원하는 배우자의 조건·바람을 적어 주세요." },
      { k: "intro", l: "내용", type: "textarea", hint: "자기소개·가정 환경·신앙 생활 등 본인 이야기를 적어 주세요." },
      { k: "etc", l: "기타", type: "textarea", hint: "자격증 등 덧붙일 내용" }
    ]
  };

  /* ── 상세 화면의 예시 본문 — 예시 글 65건 삭제(2026-12-18)로 비워 두었습니다. ── */
  var DOCS = {};

  /* ── 공지사항 (관리자 화면에서 고칩니다) ── */
  var NOTICES = [
    {
      id: "n1", title: "교회정보팀 홈페이지를 열었습니다",
      body: "백석총회 교회정보팀 홈페이지가 문을 열었습니다. 게시판에 글을 등록하시면 담당자 확인 후 게시됩니다. 예시로 들어 있는 글은 실제 등록 자료가 아니며, 실제 자료가 준비되는 대로 바꿉니다.",
      target: "all", date: "2026-12-07", on: true, pinned: true
    },
    {
      id: "n2", title: "게시글은 관리자 확인 후에 게시됩니다",
      body: "글쓰기로 등록하신 글은 바로 공개되지 않고 관리자 확인을 거친 뒤 목록에 표시됩니다. 확인 결과는 관리자 화면의 ‘게시글 승인’에서 볼 수 있습니다.",
      target: "all", date: "2026-12-01", on: true, pinned: false
    },
    {
      id: "n3", title: "결혼정보 게시판은 회원 승인 후 이용합니다",
      body: "결혼정보 게시판은 회원가입 후 담당자 승인을 받은 회원에게만 열립니다. 아이디와 비밀번호를 잊으셨으면 교회정보팀(010-9971-5004)으로 연락해 주세요.",
      target: "family", date: "2026-12-07", on: true, pinned: false
    }
  ];

  /* ── 회원 (서버에 회원이 없을 때 쓰는 초기 값 · 지금은 비어 있음) ── */
  var MEMBERS = [];

  /* ── 확정 전 임시 값 (관리자 화면 ‘자료 교체’에 그대로 표시) ── */
  var PLACEHOLDERS = [
    { n: 1, k: "총회관 건물 사진", cur: "생성 이미지(총회관 외관)", need: "실제 총회관 외관 고해상도 사진(1600px 이상)", file: "assets/img/hero-pc.jpg · hero-m.jpg" },
    { n: 2, k: "로고 파일", cur: "정식 총회 엠블럼(바깥 링 문구 포함)", need: "인쇄용 원본(AI) 색상 지정", file: "assets/img/emblem.png" },
    { n: 3, k: "배너 문구", cur: "백석(白石), 백석(百席)을 채웁시다 · 함께 세워가는 교회, 더 넓은 사역의 길.", need: "확정됨 (2026-12-01, 총회 슬로건)", file: "index.html · .hero-main / .hero-sub", done: true },
    { n: 4, k: "MOU 기업", cur: "화훼·성구·행사·음향·기타 5곳(예시)", need: "실제 협약 기업명·내용·홈페이지 주소", file: "assets/js/data.js · boards.mou.rows" },
    { n: 5, k: "상세 예시 내용", cur: "교회명·금액·연락처 등 예시 값", need: "실제 게시글로 교체", file: "assets/js/data.js · docs" },
    { n: 6, k: "로그인 방식", cur: "관리자: 이메일·비밀번호 인증 / 회원: 아이디·비밀번호 + 관리자 승인", need: "확정됨 (2026-12-07, Firebase 인증)", file: "assets/js/ui.js · adminLogin", done: true },
    { n: 7, k: "회원가입 승인", cur: "성명·교회·노회·연락처 입력", need: "승인 조건과 담당자", file: "join.html" },
    { n: 8, k: "게시판 운영 규칙", cur: "관리자 확인 후 게시", need: "게시판별 글쓰기 권한·게시 전 승인 여부", file: "assets/js/data.js · config.approvalOn" },
    { n: 9, k: "분류 항목", cur: "직분 4종·노회 18종·지역 17개·품목 6종(예시)", need: "실제 사용할 분류 목록", file: "assets/js/data.js · regions/presbyteries" },
    { n: 10, k: "첨부파일", cur: "형식·용량 안내 문구만", need: "허용 형식·용량·개수", file: "write.js" },
    { n: 11, k: "운영 환경", cur: "Firebase Firestore(서울 리전) + churchinfo.kr", need: "확정됨 (2026-12-07)", file: "assets/js/firebase-config.js", done: true },
    { n: 12, k: "연락처 공개", cur: "푸터에 김종용 목사 010-9971-5004", need: "공개해도 되는 연락처인지", file: "assets/js/data.js · config.staff" },
    { n: 13, k: "총회 주소·대표전화", cur: "서울특별시 서초구 남부순환로 2221 (방배동) 06702", need: "확정됨 (2026-12-01)", file: "assets/js/data.js · config.orgAddr", done: true },
    { n: 14, k: "회원가입 2차 인증", cur: "미적용 (가입 → 관리자 승인만)", need: "회원가입 2차 인증(보안카드) — 목사님이 추후 지시 예정", file: "join.html" }
  ];

  window.CI = {
    config: CONFIG,
    regions: REGIONS,
    presbyteries: PRESB,
    items: ITEMS,
    boards: B,
    docs: DOCS,
    notices: NOTICES,
    members: MEMBERS,
    placeholders: PLACEHOLDERS
  };
})();
