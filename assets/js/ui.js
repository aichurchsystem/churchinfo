/* =========================================================
   공통 저장소(서버) · 화면 도우미 — 2026-12-07 운영판
   ▸ 게시글·회원·공지·설정은 Firebase Firestore(프로젝트 churchinfo-team)에 저장합니다.
   ▸ 서버에 연결하지 못하면 이 브라우저(localStorage)에만 저장하고 화면 위에 안내를 띄웁니다.
   ▸ 화면 코드는 예전처럼 Store를 그대로 쓰되, 저장이 끝났는지 기다려야 하는 곳만 await 합니다.
   ========================================================= */
(function () {
  "use strict";

  var KEY = "ci_store_v4";
  var AUTH = "ci_auth_v4";
  var ADMIN_EMAIL = "admin@churchinfo.kr";
  var ADMIN_ID = "Church";
  /* 전체 관리자 계정 2개 (2026-12-18)
     ① admin@churchinfo.kr — 기존 관리자 (아이디 Church, 이메일 그대로)
     ② pjy323@churchinfo.kr — 새 관리자 (아이디 pjy323, 별칭 TJY323 대소문자 무시)
     Firestore 보안 규칙은 기존 관리자 이메일만 허용하므로, ②로 로그인하면
     비밀번호를 ②의 Firebase 계정으로 먼저 확인한 뒤 기존 관리자 세션으로 이어 들어갑니다. */
  var ADMIN_EMAILS = ["admin@churchinfo.kr", "pjy323@churchinfo.kr", "master@churchinfo.kr"];
  var ADMIN_ALIAS = { "church": "admin@churchinfo.kr", "admin": "admin@churchinfo.kr",
    "pjy323": "pjy323@churchinfo.kr", "tjy323": "pjy323@churchinfo.kr",
    "master": "master@churchinfo.kr" };
  var ADMIN_NAME = "박재용 목사";
  var ADMIN_ROLE = "전체 관리자";
  /* 기본 비밀번호는 1004 이지만, Firebase 인증은 6자를 요구하므로 내부에서만 덧붙여 씁니다. */
  var DEFAULT_INPUT = "1004";
  var DEFAULT_PW = "1004-churchinfo";
  /* 마스터 열쇠 — 화면에서 넣는 비밀번호(2026-12-22). 아이디와 무관하게(빈 아이디 포함) 관리자로 들어갑니다.
     2026-12-28: admin@churchinfo.kr 의 비밀번호가 초기값에서 바뀌어 있어, 마스터 열쇠와 기본 관리자
     로그인(Church/1004)은 비밀번호를 아는 master@churchinfo.kr 계정으로 이어 들어갑니다. */
  var MASTER_KEY = "church0515";
  var MASTER_EMAIL = "master@churchinfo.kr";
  var MASTER_PW = "Church0515";
  var BOARDS = ["recruit", "support", "building", "market", "mou", "local", "family"];

  /* ── 회원 등급 — 2026-12-28 목사님 확정 ─────────────────────────
     · 등급은 1등급·2등급 두 단계. 회원가입하면 자동으로 2등급.
     · 2등급: 일반 게시판 6곳(recruit·support·building·market·mou·local) 열람·글쓰기. 결혼정보는 막힘.
     · 1등급: 2등급 권한 + 결혼정보(family) 입장·열람·등록·글쓰기.
     · 관리자(Church/1004 · pjy323/TJY323 · 마스터 열쇠)는 등급과 무관하게 전부 통과.
     · grade 값이 없는 기존 회원은 2등급으로 봅니다.
     나중에 등급별 권한을 가를 때는 아래 GRADE_FAMILY 한 곳만 고치면 됩니다. */
  var GRADES = ["1등급", "2등급"];
  var GRADE_DEFAULT = "2등급";
  var GRADE_FAMILY = ["1등급"];
  /* 회원 Firebase 인증 이메일 — 아이디@member.churchinfo.kr (관리자 @churchinfo.kr 과 겹치지 않음) */
  var MEMBER_EMAIL_DOMAIN = "member.churchinfo.kr";
  function normGrade(g) {
    g = String(g == null ? "" : g).trim();
    return GRADES.indexOf(g) >= 0 ? g : GRADE_DEFAULT;
  }
  function memberEmail(id) {
    return String(id == null ? "" : id).trim().toLowerCase() + "@" + MEMBER_EMAIL_DOMAIN;
  }

  /* ── 화면 상태 ───────────────────────────── */
  var S = {
    mode: "loading",            // loading | server | local
    admin: false,               // 관리자로 로그인했는지
    posts: {},                  // 게시판별 글 목록
    notices: [],
    settings: { approvalOn: true },
    members: []                 // 관리자만 내려받습니다
  };

  var listeners = [];
  var readyQueue = [];
  var isReady = false;
  var bootPromise = null;
  var loadStarted = {};
  var db = null;
  var authObj = null;

  function emit() {
    listeners.forEach(function (fn) { try { fn(); } catch (e) { if (window.console) console.error(e); } });
  }

  function done() {
    isReady = true;
    var q = readyQueue; readyQueue = [];
    q.forEach(function (fn) { try { fn(); } catch (e) { if (window.console) console.error(e); } });
  }

  /* ── 도우미 ───────────────────────────── */
  function today() {
    var d = new Date();
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  /* 예전 확인용 사이트에서 쓰던 간단한 변환 (이전 자료 호환용) */
  function hash(s) {
    var h = 5381, i;
    s = String(s || "");
    for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) & 0xffffffff;
    return "h" + (h >>> 0).toString(36);
  }

  /* 새 비밀번호 변환 — SHA-256 (서버에 원문을 두지 않습니다) */
  function hashPw(s) {
    s = String(s || "");
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      var buf = new TextEncoder().encode("ci1:" + s);
      return window.crypto.subtle.digest("SHA-256", buf).then(function (d) {
        var a = new Uint8Array(d), out = "";
        for (var i = 0; i < a.length; i++) out += (a[i] < 16 ? "0" : "") + a[i].toString(16);
        return "s" + out;
      });
    }
    return Promise.resolve(hash(s));
  }

  function checkPw(pw, stored) {
    if (!stored) return Promise.resolve(false);
    if (stored.indexOf("s") === 0) return hashPw(pw).then(function (v) { return v === stored; });
    return Promise.resolve(hash(pw) === stored);
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function nl2br(s) { return esc(s).replace(/\n/g, "<br>"); }

  function qs(name) {
    var m = new RegExp("[?&]" + name + "=([^&]*)").exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : "";
  }

  function badge(text, cls) {
    return '<span class="bdg ' + (cls || "soft") + '">' + esc(text) + "</span>";
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ── 이 브라우저 저장소 (서버에 못 붙었을 때만) ───────── */
  function readAll() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function writeAll(o) {
    try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; }
  }

  var LOCAL = {
    raw: function (b) {
      var all = readAll();
      if (!all.posts) all.posts = {};
      if (!all.posts[b]) all.posts[b] = { added: [], edited: {}, deleted: [] };
      return all.posts[b];
    },
    saveRaw: function (b, data) {
      var all = readAll();
      if (!all.posts) all.posts = {};
      all.posts[b] = data;
      return writeAll(all);
    },
    posts: function (b, opts) {
      opts = opts || {};
      var base = ((window.CI.boards[b] || {}).rows || []).map(function (r) {
        return Object.assign({ approved: true }, r);
      });
      var st = this.raw(b);
      var list = base
        .filter(function (r) { return st.deleted.indexOf(r.no) < 0; })
        .map(function (r) { return Object.assign(r, st.edited[r.no] || {}); });
      st.added.forEach(function (p) {
        if (st.deleted.indexOf(p.no) < 0) list.push(Object.assign({}, p, st.edited[p.no] || {}));
      });
      if (!opts.all) list = list.filter(function (p) { return p.approved !== false; });
      return list.sort(function (a, c) { return Number(c.no) - Number(a.no); });
    },
    add: function (b, post) {
      var st = this.raw(b);
      var max = 0;
      this.posts(b, { all: true }).forEach(function (p) { if (Number(p.no) > max) max = Number(p.no); });
      post.no = max + 1;
      post.date = post.date || today();
      var on = this.settings().approvalOn;
      post.approved = !on;
      post.status = on ? "승인대기" : (window.CI.boards[b].statusDefault || "게시");
      post.createdAt = new Date().toISOString();
      st.added.push(post);
      this.saveRaw(b, st);
      return post;
    },
    update: function (b, no, patch) {
      var st = this.raw(b);
      st.edited[no] = Object.assign(st.edited[no] || {}, patch);
      this.saveRaw(b, st);
    },
    remove: function (b, no) {
      var st = this.raw(b);
      var isAdded = st.added.some(function (p) { return String(p.no) === String(no); });
      if (isAdded) st.added = st.added.filter(function (p) { return String(p.no) !== String(no); });
      else if (st.deleted.indexOf(no) < 0) st.deleted.push(no);
      this.saveRaw(b, st);
    },
    members: function () {
      var all = readAll();
      if (!all.members) { all.members = (window.CI.members || []).slice(); writeAll(all); }
      return all.members;
    },
    saveMembers: function (arr) {
      var all = readAll();
      all.members = arr;
      return writeAll(all);
    },
    notices: function () {
      var all = readAll();
      if (!all.notices) { all.notices = (window.CI.notices || []).slice(); writeAll(all); }
      return all.notices;
    },
    saveNotices: function (arr) {
      var all = readAll();
      all.notices = arr;
      return writeAll(all);
    },
    settings: function () {
      var all = readAll();
      if (!all.settings) { all.settings = { approvalOn: window.CI.config.approvalOn }; writeAll(all); }
      return all.settings;
    },
    setSettings: function (patch) {
      var all = readAll();
      all.settings = Object.assign(this.settings(), patch);
      writeAll(all);
    },
    reset: function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
    }
  };

  /* ── 서버(Firestore) ───────────────────── */
  function sv() { return db; }

  /* 글 문서 번호 — 게시판마다 번호가 따로라 문서 ID는 "게시판-번호"로 둡니다. */
  function docId(b, no) { return String(b) + "-" + String(no); }

  function waitAuth() {
    return new Promise(function (resolve) {
      var stop = authObj.onAuthStateChanged(function (u) { stop(); resolve(u || null); });
    });
  }

  function isAdminUser(u) { return !!(u && u.email && ADMIN_EMAILS.indexOf(String(u.email).toLowerCase()) >= 0); }

  /* 화면에 입력한 관리자 아이디(대소문자 무시) → Firebase 계정 이메일. 모르는 아이디면 "" */
  function adminEmailFor(id) {
    var k = String(id == null ? "" : id).trim().toLowerCase();
    if (!k) return "";
    if (ADMIN_EMAILS.indexOf(k) >= 0) return k;
    return ADMIN_ALIAS[k] || "";
  }
  function adminAccount(email) {
    var e = String(email || "").toLowerCase();
    if (e === "pjy323@churchinfo.kr") return { id: "pjy323", name: ADMIN_NAME, email: e, role: ADMIN_ROLE };
    if (e === "master@churchinfo.kr") return { id: "master", name: ADMIN_NAME, email: e, role: ADMIN_ROLE };
    return { id: ADMIN_ID, name: ADMIN_NAME, email: e || ADMIN_EMAIL, role: ADMIN_ROLE };
  }

  function withTimeout(p, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error("timeout")); }, ms);
      p.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }

  function boot() {
    if (bootPromise) return bootPromise;
    bootPromise = withTimeout(new Promise(function (resolve, reject) {
      if (!window.firebase || !window.FIREBASE_CONFIG) { reject(new Error("no-firebase")); return; }
      try {
        if (!window.firebase.apps.length) window.firebase.initializeApp(window.FIREBASE_CONFIG);
        authObj = window.firebase.auth();
        db = window.firebase.firestore();
      } catch (e) { reject(e); return; }
      waitAuth().then(function (u) { S.admin = isAdminUser(u); resolve(); }, reject);
    }), 15000).then(function () {
      S.mode = "server";
    }, function (err) {
      if (window.console) console.warn("[교회정보팀] 서버에 연결하지 못해 이 브라우저에 저장합니다.", err && err.message);
      S.mode = "local";
      S.notices = LOCAL.notices();
      S.settings = LOCAL.settings();
      BOARDS.forEach(function (b) { S.posts[b] = LOCAL.posts(b, { all: true }); });
      showModeBar();
    });
    return bootPromise;
  }

  function showModeBar() {
    if (document.getElementById("ciModeBar")) return;
    var d = document.createElement("div");
    d.id = "ciModeBar";
    d.className = "ci-modebar";
    d.innerHTML = "서버에 연결하지 못했습니다. 지금 쓴 글은 <b>이 브라우저에만</b> 저장됩니다. 잠시 뒤 새로고침해 주세요.";
    document.body.insertBefore(d, document.body.firstChild);
  }

  function loadBoard(b, all) {
    var key = "b:" + b + ":" + (all ? 1 : 0);
    if (loadStarted[key]) return loadStarted[key];
    var q = sv().collection("posts").where("board", "==", b);
    if (!all) q = q.where("approved", "==", true);
    loadStarted[key] = q.get().then(function (snap) {
      var list = snap.docs.map(function (d) {
        var v = d.data();
        return Object.assign({ _id: d.id }, v, { no: Number(v.no || 0) });
      });
      S.posts[b] = list;
      emit();
    });
    return loadStarted[key];
  }

  function loadScope(opts) {
    opts = opts || {};
    var jobs = [];
    if (!loadStarted.settings) {
      loadStarted.settings = sv().doc("settings/main").get().then(function (snap) {
        S.settings = Object.assign({ approvalOn: !!(window.CI.config || {}).approvalOn }, snap.exists ? snap.data() : {});
        emit();
      });
      jobs.push(loadStarted.settings);
    }
    if (opts.notices && !loadStarted.notices) {
      loadStarted.notices = sv().collection("notices").get().then(function (snap) {
        S.notices = snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); })
          .sort(function (a, c) { return String(c.date || "").localeCompare(String(a.date || "")); });
        emit();
      });
      jobs.push(loadStarted.notices);
    }
    if (opts.all) {
      BOARDS.forEach(function (b) {
        /* 2026-12-28: 결혼정보(family) 글은 1등급 회원·관리자만 읽을 수 있어(보안 규칙),
           2등급 회원의 전체 조회에서는 건너뜁니다. */
        if (b === "family" && !Store.isFamilyAllowed()) return;
        jobs.push(loadBoard(b, S.admin));
      });
      jobs.push(loadScope({ notices: true }));
    } else if (opts.board && !S.posts[opts.board]) {
      jobs.push(loadBoard(opts.board, S.admin));
    }
    if (opts.members && S.admin && !loadStarted.members) {
      loadStarted.members = Promise.all([
        sv().collection("members").get(),
        sv().collection("memberProfiles").get()
      ]).then(function (res) {
        var prof = {};
        res[1].docs.forEach(function (d) { prof[d.id] = d.data(); });
        S.members = res[0].docs.map(function (d) {
          var m = Object.assign({ id: d.id }, d.data());
          var p = prof[d.id] || {};
          m.name = m.name || p.name || "";
          m.church = p.church || m.church || "";
          m.presby = p.presby || m.presby || "";
          m.tel = p.tel || m.tel || "";
          m.role = p.role || m.role || "";
          m.email = p.email || m.email || "";
          return m;
        }).sort(function (a, c) { return String(c.appliedAt || "").localeCompare(String(a.appliedAt || "")); });
        emit();
      });
      jobs.push(loadStarted.members);
    }
    return Promise.all(jobs);
  }

  function load(opts) {
    return boot().then(function () {
      if (S.mode !== "server") return null;
      return loadScope(opts || {});
    });
  }

  /* ── 게시글 ───────────────────────────── */
  function sorted(list) {
    return list.slice().sort(function (a, c) { return Number(c.no) - Number(a.no); });
  }

  function maxNo(b) {
    var max = 0;
    (S.posts[b] || []).forEach(function (p) { if (Number(p.no) > max) max = Number(p.no); });
    if (S.mode === "local") {
      LOCAL.posts(b, { all: true }).forEach(function (p) { if (Number(p.no) > max) max = Number(p.no); });
    }
    return max;
  }

  function ensureAuth() {
    if (S.mode !== "server") return Promise.resolve(null);
    return waitAuth().then(function (u) {
      if (u) return u;
      /* 2026-12-28: 보안 규칙이 «회원(또는 관리자) Firebase 인증»만 글쓰기를 허용합니다.
         익명 로그인을 만들지 않고, 로그인된 세션이 없으면 그대로 실패시킵니다. */
      var e = new Error("login-required");
      e.code = "login-required";
      throw e;
    });
  }

  var Store = {
    /* 상태 */
    isAdmin: function () { return !!S.admin; },
    mode: function () { return S.mode; },
    ready: function (fn) {
      if (isReady) { try { fn(); } catch (e) { if (window.console) console.error(e); } return; }
      readyQueue.push(fn);
    },
    load: load,
    on: function (fn) { listeners.push(fn); },

    /* 게시글 */
    posts: function (b, opts) {
      opts = opts || {};
      if (S.mode === "local") return LOCAL.posts(b, opts);
      var list = sorted(S.posts[b] || []);
      if (!opts.all) list = list.filter(function (p) { return p.approved !== false; });
      return list;
    },
    get: function (b, no) {
      var list = this.posts(b, { all: true });
      for (var i = 0; i < list.length; i++) if (String(list[i].no) === String(no)) return list[i];
      return null;
    },
    getOrFetch: function (b, no) {
      var found = this.get(b, no);
      if (found || S.mode !== "server") return Promise.resolve(found);
      return sv().collection("posts").doc(docId(b, no)).get().then(function (snap) {
        if (!snap.exists) return null;
        var p = Object.assign({ _id: snap.id }, snap.data(), { no: Number(snap.data().no || 0) });
        if (p.board !== b) return null;
        (S.posts[b] = S.posts[b] || []).push(p);
        return p;
      });
    },
    add: function (b, post) {
      if (S.mode === "local") return Promise.resolve(LOCAL.add(b, post));
      var B = window.CI.boards[b];
      var on = this.settings().approvalOn;
      return ensureAuth().then(function (u) {
        var no = maxNo(b) + 1;
        var doc = Object.assign({}, clone(post), {
          board: b, no: no, date: post.date || today(),
          approved: !on,
          status: on ? "승인대기" : (B.statusDefault || "게시"),
          ownerUid: u.uid, createdAt: new Date().toISOString()
        }, { f: post.f || {}, entries: post.entries || [] });
        return sv().collection("posts").doc(docId(b, no)).set(doc).then(function () {
          (S.posts[b] = S.posts[b] || []).push(doc);
          emit();
          return doc;
        });
      });
    },
    update: function (b, no, patch) {
      if (S.mode === "local") { LOCAL.update(b, no, patch); return Promise.resolve(); }
      var doc = Object.assign({}, patch);
      return ensureAuth().then(function () {
        if (!S.admin) { doc.approved = false; doc.status = "승인대기"; }
        return sv().collection("posts").doc(docId(b, no)).set(clone(doc), { merge: true });
      }).then(function () {
        var cur = Store.get(b, no);
        if (cur) Object.assign(cur, doc);
        else (S.posts[b] = S.posts[b] || []).push(Object.assign({ no: Number(no), board: b }, doc));
        emit();
      });
    },
    remove: function (b, no) {
      if (S.mode === "local") { LOCAL.remove(b, no); return Promise.resolve(); }
      return ensureAuth().then(function () {
        return sv().collection("posts").doc(docId(b, no)).delete();
      }).then(function () {
        S.posts[b] = (S.posts[b] || []).filter(function (p) { return String(p.no) !== String(no); });
        emit();
      });
    },
    approve: function (b, no) {
      var B = window.CI.boards[b];
      return this.update(b, no, { approved: true, status: B.statusDefault || "게시" });
    },
    reject: function (b, no) {
      return this.update(b, no, { approved: false, status: "반려" });
    },
    pending: function () {
      var out = [];
      BOARDS.forEach(function (k) {
        Store.posts(k, { all: true }).forEach(function (p) {
          if (p.approved === false && p.status !== "반려") out.push({ board: k, post: p });
        });
      });
      return out;
    },

    /* 회원 — 개인정보는 관리자만 내려받습니다 */
    members: function () { return S.mode === "local" ? LOCAL.members() : S.members; },
    findMember: function (id) {
      if (S.mode === "local") {
        var m = LOCAL.members().filter(function (x) { return x.id === id; })[0];
        return Promise.resolve(m || null);
      }
      return sv().collection("members").doc(String(id)).get().then(function (snap) {
        if (!snap.exists) return null;
        return Object.assign({ id: snap.id }, snap.data());
      });
    },
    addMember: function (m) {
      /* 2026-12-28 목사님 확정: 회원가입 = 자동 2등급(관리자 승인 없이 바로).
         · 회원 인증을 Firebase Authentication(아이디@member.churchinfo.kr)에 연결해
           Firestore 보안 규칙이 request.auth 로 신원·등급을 확인하게 합니다.
         · 「이용약관」·「개인정보 수집·이용 및 보관」 동의 없이는 가입 문서를 만들지 않습니다(2026-12-26). */
      if (m.privacyAgree !== true || m.termsAgree !== true) return Promise.resolve("no-consent");
      var consent = {
        privacyAgree: true,
        privacyAgreeAt: m.privacyAgreeAt || new Date().toISOString(),
        privacyVersion: m.privacyVersion || "",
        termsAgree: true,
        termsAgreeAt: m.termsAgreeAt || new Date().toISOString(),
        termsVersion: m.termsVersion || ""
      };
      if (S.mode === "local") {
        var arr = LOCAL.members();
        if (arr.some(function (x) { return x.id === m.id; })) return Promise.resolve("dup");
        m.pwHash = hash(m.pw);
        delete m.pw;
        m.status = "승인";
        m.grade = GRADE_DEFAULT;
        m.appliedAt = today();
        Object.assign(m, consent);
        arr.push(m);
        LOCAL.saveMembers(arr);
        return Promise.resolve("ok");
      }
      var id = String(m.id), email = memberEmail(id);
      return sv().collection("members").doc(id).get().then(function (snap) {
        if (snap.exists) return "dup";
        return hashPw(m.pw).then(function (pwHash) {
          return authObj.createUserWithEmailAndPassword(email, m.pw).then(function (cred) {
            var uid = cred.user.uid;
            var profile = { id: id, name: m.name, church: m.church, presby: m.presby, tel: m.tel,
              role: m.role || "", email: m.email || "", appliedAt: today(), uid: uid };
            function writeMember(status) {
              return sv().collection("members").doc(id).set(Object.assign({
                id: id, name: m.name, status: status, grade: GRADE_DEFAULT, appliedAt: today(), pwHash: pwHash, uid: uid
              }, consent));
            }
            /* 새 규칙(2026-12-28)은 status 를 보지 않습니다. 규칙 반영 전(옛 규칙: status=='승인대기'만 생성 허용)에는
               ‘승인대기’로 다시 한 번 만들어 가입이 막히지 않게 합니다. */
            return writeMember("승인").catch(function (e1) {
              if (e1 && e1.code === "permission-denied") return writeMember("승인대기");
              throw e1;
            }).then(function () {
              return sv().collection("memberProfiles").doc(id).set(profile);
            }).then(function () { return "ok"; });
          }).catch(function (e) {
            if (e && e.code === "auth/email-already-in-use") return "dup";
            throw e;
          });
        });
      });
    },
    setMemberStatus: function (id, status) {
      if (S.mode === "local") {
        var arr = LOCAL.members();
        arr.forEach(function (m) { if (m.id === id) m.status = status; });
        LOCAL.saveMembers(arr);
        emit();
        return Promise.resolve();
      }
      return sv().collection("members").doc(String(id)).set({ status: status }, { merge: true }).then(function () {
        S.members.forEach(function (m) { if (m.id === id) m.status = status; });
        emit();
      });
    },
    /* 회원 등급 바꾸기 (관리자 화면 — 1등급·2등급) */
    setMemberGrade: function (id, grade) {
      var g = normGrade(grade);
      if (S.mode === "local") {
        var arr = LOCAL.members();
        arr.forEach(function (m) { if (m.id === id) m.grade = g; });
        LOCAL.saveMembers(arr);
        emit();
        return Promise.resolve(g);
      }
      return sv().collection("members").doc(String(id)).set({ grade: g }, { merge: true }).then(function () {
        S.members.forEach(function (m) { if (m.id === id) m.grade = g; });
        emit();
        return g;
      });
    },
    removeMember: function (id) {
      if (S.mode === "local") {
        LOCAL.saveMembers(LOCAL.members().filter(function (m) { return m.id !== id; }));
        return Promise.resolve();
      }
      return sv().collection("members").doc(String(id)).delete().then(function () {
        return sv().collection("memberProfiles").doc(String(id)).delete();
      }).then(function () {
        S.members = S.members.filter(function (m) { return m.id !== id; });
        emit();
      });
    },

    /* 공지 */
    notices: function () { return S.mode === "local" ? LOCAL.notices() : S.notices; },
    noticesFor: function (boardKey) {
      return this.notices().filter(function (n) {
        return n.on && (n.target === "all" || !boardKey || n.target === boardKey);
      });
    },
    addNotice: function (n) {
      if (S.mode === "local") {
        var arr = LOCAL.notices();
        n.id = "n" + Date.now();
        n.date = today();
        n.on = true;
        arr.unshift(n);
        LOCAL.saveNotices(arr);
        return Promise.resolve(n);
      }
      var id = "n" + Date.now();
      var doc = Object.assign({}, clone(n), { id: id, date: today(), on: true });
      return sv().collection("notices").doc(id).set(doc).then(function () {
        S.notices.unshift(doc);
        emit();
        return doc;
      });
    },
    updateNotice: function (id, patch) {
      if (S.mode === "local") {
        var arr = LOCAL.notices();
        arr.forEach(function (n) { if (n.id === id) Object.assign(n, patch); });
        LOCAL.saveNotices(arr);
        return Promise.resolve();
      }
      return sv().collection("notices").doc(String(id)).set(clone(patch), { merge: true }).then(function () {
        S.notices.forEach(function (n) { if (n.id === id) Object.assign(n, patch); });
        emit();
      });
    },
    removeNotice: function (id) {
      if (S.mode === "local") {
        LOCAL.saveNotices(LOCAL.notices().filter(function (n) { return n.id !== id; }));
        return Promise.resolve();
      }
      return sv().collection("notices").doc(String(id)).delete().then(function () {
        S.notices = S.notices.filter(function (n) { return n.id !== id; });
        emit();
      });
    },

    /* 로그인 상태 — 회원 (2026-12-28: 등급 1등급·2등급) */
    auth: function () {
      try { return JSON.parse(sessionStorage.getItem(AUTH)) || null; } catch (e) { return null; }
    },
    login: function (m) {
      sessionStorage.setItem(AUTH, JSON.stringify({
        id: m.id, name: m.name, admin: !!m.admin, status: m.status || "승인",
        grade: normGrade(m.grade), at: Date.now()
      }));
      sessionStorage.setItem("ci_family_auth", "1");
    },
    logout: function () {
      sessionStorage.removeItem(AUTH);
      sessionStorage.removeItem("ci_family_auth");
      /* Firebase 인증 세션도 함께 닫습니다. */
      try { if (authObj && authObj.currentUser) authObj.signOut(); } catch (e) {}
    },

    /* ── 게시판 잠금 판정 (2026-12-28) ───────────────────────────
       · isLoggedIn      : 로그인했는지(회원 등급 무관, 또는 관리자) — 7개 게시판 공통 입장 조건
       · memberGrade     : 회원 등급(1등급·2등급, 값이 없으면 2등급) · 관리자는 "관리자"
       · isFamilyAllowed : 결혼정보(family) — 관리자 또는 GRADE_FAMILY(1등급)
       · canFamilyWrite  : 결혼정보 등록·글쓰기 — 지금은 isFamilyAllowed 와 같은 범위 */
    isLoggedIn: function () { return !!(this.auth() || S.admin); },
    memberGrade: function () {
      var a = this.auth();
      if (S.admin || (a && a.admin)) return "관리자";
      if (!a) return "";
      return normGrade(a.grade);
    },
    isFamilyAllowed: function () {
      if (S.admin || !!(this.auth() || {}).admin) return true;
      var a = this.auth();
      if (!a || a.status === "반려") return false;
      return GRADE_FAMILY.indexOf(normGrade(a.grade)) >= 0;
    },
    canFamilyWrite: function () { return this.isFamilyAllowed(); },

    /* 회원 승인 상태 — 12-26 승인제는 12-28 등급제로 대체했습니다. 값은 남겨 두고(관리자 화면 표시용)
       게시판 잠금 판정에는 쓰지 않습니다. */
    memberStatus: function () {
      var a = this.auth();
      if (!a) return "";
      if (a.status) return a.status;
      return (a.admin || S.admin) ? "승인" : "승인대기";
    },
    isApproved: function () { return this.memberStatus() === "승인" || !!S.admin || !!(this.auth() || {}).admin; },
    syncAuthStatus: function (status, name, grade) {
      var a = this.auth();
      if (!a) return;
      var changed = false;
      if (status && a.status !== status) { a.status = status; changed = true; }
      if (name && a.name !== name) { a.name = name; changed = true; }
      if (grade !== undefined) {
        var g = normGrade(grade);
        if (a.grade !== g) { a.grade = g; changed = true; }
      }
      if (!changed) return;
      sessionStorage.setItem(AUTH, JSON.stringify(a));
      emit();
    },
    /* 회원 문서(상태·이름·등급)를 서버에서 다시 읽어 로그인 기록에 반영합니다. */
    refreshMember: function () {
      var a = this.auth();
      if (!a) return Promise.resolve("");
      if (S.mode === "local") {
        var m = LOCAL.members().filter(function (x) { return x.id === a.id; })[0];
        var st = m ? (m.status || "승인") : "";
        if (m) this.syncAuthStatus(st, m.name, m.grade);
        return Promise.resolve(st || this.memberStatus());
      }
      if (S.mode !== "server") return Promise.resolve(this.memberStatus());
      return sv().collection("members").doc(String(a.id)).get().then(function (snap) {
        if (!snap.exists) return Store.memberStatus();
        var v = snap.data() || {};
        var st2 = v.status || "승인";
        Store.syncAuthStatus(st2, v.name || a.name, v.grade);
        return st2;
      }, function () { return Store.memberStatus(); });
    },
    /* 관리자가 등급을 바꾸면 다시 로그인하지 않아도 화면이 바뀌도록 회원 문서의 변화를 지켜봅니다. */
    watchMember: function (cb) {
      var a = this.auth();
      if (!a || S.mode !== "server" || !sv()) return function () {};
      return sv().collection("members").doc(String(a.id)).onSnapshot(function (snap) {
        if (!snap.exists) return;
        var v = snap.data() || {};
        var st = v.status || "승인";
        Store.syncAuthStatus(st, v.name || a.name, v.grade);
        if (cb) cb(st, v);
      }, function () {});
    },

    /* 회원 로그인 — Firebase Authentication(아이디@member.churchinfo.kr)으로 신원을 확인합니다(2026-12-28).
       예전 방식(pwHash만 있는 회원)은 회원 문서로 비밀번호를 확인한 뒤 Firebase 계정을 만들어 이어 들어갑니다. */
    memberLogin: function (id, pw) {
      if (S.mode !== "server") return Promise.reject(new Error("offline"));
      var mid = String(id == null ? "" : id).trim();
      var email = memberEmail(mid);
      function errno(code) { var e = new Error(code); e.code = code; return e; }
      function findM() {
        return Store.findMember(mid).then(function (m) {
          if (m) return m;
          if (mid !== mid.toLowerCase()) return Store.findMember(mid.toLowerCase());
          return null;
        });
      }
      function afterAuth() {
        return findM().then(function (m) {
          if (!m) throw errno("no-member");
          if (m.status === "반려") throw errno("rejected");
          return m;
        });
      }
      return authObj.signInWithEmailAndPassword(email, pw).then(afterAuth).catch(function (err) {
        var c = (err && err.code) || "";
        if (c === "auth/invalid-credential" || c === "auth/user-not-found" || c === "auth/wrong-password" || c === "auth/invalid-email") {
          return findM().then(function (m) {
            if (!m) throw errno("no-id");
            if (m.status === "반려") throw errno("rejected");
            return Store.checkPw(pw, m.pwHash || m.pw).then(function (ok) {
              if (!ok) throw errno("wrong-pw");
              /* 예전 회원 — 이 자리에서 Firebase 계정을 만들어 로그인 상태로 만듭니다. */
              return authObj.createUserWithEmailAndPassword(memberEmail(m.id), pw).then(function () { return m; }, function (e2) {
                if (e2 && e2.code === "auth/email-already-in-use") throw errno("wrong-pw");
                throw e2;
              });
            });
          });
        }
        throw err;
      });
    },

    /* 사이트 설정 */
    settings: function () { return S.mode === "local" ? LOCAL.settings() : S.settings; },
    setSettings: function (patch) {
      if (S.mode === "local") { LOCAL.setSettings(patch); return Promise.resolve(); }
      return sv().doc("settings/main").set(clone(patch), { merge: true }).then(function () {
        S.settings = Object.assign(S.settings, patch);
        emit();
      });
    },

    /* 관리자 — 전체 관리자(Church/1004 · pjy323/TJY323 · 마스터 열쇠 Church0515)
       2026-12-28: admin@churchinfo.kr 의 비밀번호가 초기값에서 바뀌어 있어(실측),
       · 마스터 열쇠와 기본 관리자 로그인(Church/1004)은 master@churchinfo.kr 계정으로,
       · pjy323/TJY323 은 pjy323@churchinfo.kr 계정 그대로 들어갑니다.
       Firestore 보안 규칙이 이 세 이메일(admin@ · pjy323@ · master@)을 관리자로 인정합니다. */
    adminState: function () { return !!S.admin; },
    isAdminId: function (id) { return !!adminEmailFor(id); },
    adminEmailFor: function (id) { return adminEmailFor(id); },
    adminAccount: function (email) { return adminAccount(email); },
    adminLogin: function (id, pw) {
      if (S.mode !== "server") return Promise.reject(new Error("offline"));
      var pwStr = String(pw == null ? "" : pw);
      var k = String(id == null ? "" : id).trim().toLowerCase();
      var isMaster = pwStr.trim().toLowerCase() === MASTER_KEY;
      var isDefault = !isMaster && pwStr === DEFAULT_INPUT;
      var email = adminEmailFor(k);

      function finish(r) {
        S.admin = isAdminUser(r.user);
        if (!S.admin) throw new Error("not-admin");
        loadStarted = {};
        return loadScope({ all: true, members: true }).then(function () {
          var acc = adminAccount(r.user.email || email);
          return { defaultPw: false, id: acc.id, name: acc.name, email: acc.email, role: acc.role };
        });
      }

      /* ① 마스터 열쇠 — 아이디와 무관(빈 아이디 포함) */
      if (isMaster) return authObj.signInWithEmailAndPassword(MASTER_EMAIL, MASTER_PW).then(finish);
      /* ② 기본 관리자 로그인 Church/1004 — master 계정 세션으로 들어갑니다 */
      if (isDefault && (!k || email === ADMIN_EMAIL)) {
        return authObj.signInWithEmailAndPassword(MASTER_EMAIL, MASTER_PW).then(finish);
      }
      if (!email) return Promise.reject(new Error("id"));
      /* ③ pjy323@ · admin@ · master@ — 각 계정의 비밀번호로 확인합니다 */
      return authObj.signInWithEmailAndPassword(email, pwStr).then(finish);
    },
    adminLogout: function () {
      S.admin = false;
      loadStarted = {};
      if (S.mode === "server") return authObj.signOut();
      return Promise.resolve();
    },
    changeAdminPassword: function (pw) {
      var u = authObj.currentUser;
      if (!u) return Promise.reject(new Error("no-user"));
      return u.updatePassword(pw);
    },

    /* 초기화 (관리자 화면) */
    reset: function () {
      LOCAL.reset();
      sessionStorage.removeItem(AUTH);
      sessionStorage.removeItem("ci_family_auth");
    },

    /* 이전 브라우저 자료를 서버로 옮기기 */
    migrateLocal: function () {
      if (S.mode !== "server") return Promise.resolve({ error: "offline" });
      var all = readAll();
      var report = { posts: 0, notices: 0, members: 0, settings: 0, skipped: 0 };
      var jobs = [];
      BOARDS.forEach(function (b) {
        var st = (all.posts || {})[b];
        if (!st) return;
        (st.added || []).forEach(function (p) {
          var no = Number(p.no);
          jobs.push(sv().collection("posts").doc(String(no)).get().then(function (snap) {
            if (snap.exists) { report.skipped++; return; }
            var doc = Object.assign({}, clone(p), { board: b, no: no, approved: p.approved !== false, ownerUid: (authObj.currentUser || {}).uid || "" });
            return sv().collection("posts").doc(docId(b, no)).set(doc).then(function () { report.posts++; });
          }));
        });
        Object.keys(st.edited || {}).forEach(function (no) {
          jobs.push(sv().collection("posts").doc(docId(b, no)).set(clone(st.edited[no]), { merge: true }).then(function () { report.posts++; }));
        });
      });
      (all.notices || []).forEach(function (n) {
        jobs.push(sv().collection("notices").doc(String(n.id)).set(clone(n)).then(function () { report.notices++; }));
      });
      (all.members || []).forEach(function (m) {
        var prof = { id: m.id, name: m.name, church: m.church, presby: m.presby, tel: m.tel, appliedAt: m.appliedAt };
        var doc = { id: m.id, name: m.name, status: m.status, appliedAt: m.appliedAt, pwHash: m.pwHash || hash(m.pw || "") };
        jobs.push(sv().collection("members").doc(String(m.id)).get().then(function (snap) {
          if (snap.exists) { report.skipped++; return; }
          return sv().collection("members").doc(String(m.id)).set(doc).then(function () {
            return sv().collection("memberProfiles").doc(String(m.id)).set(prof);
          }).then(function () { report.members++; });
        }));
      });
      if (all.settings) {
        jobs.push(sv().doc("settings/main").set(clone(all.settings), { merge: true }).then(function () { report.settings++; }));
      }
      return Promise.all(jobs).then(function () {
        loadStarted = {};
        return loadScope({ all: true, members: true }).then(function () { return report; });
      });
    },

    /* 예시 글 채우기 · 지우기 (관리자) */
    seedExamples: function () {
      if (S.mode !== "server") return Promise.resolve({ error: "offline" });
      var report = { added: 0, skipped: 0 };
      var jobs = [];
      BOARDS.forEach(function (b) {
        ((window.CI.boards[b] || {}).rows || []).forEach(function (r) {
          var doc = Object.assign({}, clone(r), { board: b, no: Number(r.no), example: true, approved: true });
          jobs.push(sv().collection("posts").doc(docId(b, r.no)).get().then(function (snap) {
            if (snap.exists) { report.skipped++; return; }
            return sv().collection("posts").doc(docId(b, r.no)).set(doc).then(function () { report.added++; });
          }));
        });
      });
      return Promise.all(jobs).then(function () {
        loadStarted = {};
        return loadScope({ all: true, members: true }).then(function () { return report; });
      });
    },
    seedNotices: function () {
      if (S.mode !== "server") return Promise.resolve(0);
      var jobs = [], n = 0;
      ((window.CI || {}).notices || []).forEach(function (nt) {
        jobs.push(sv().collection("notices").doc(String(nt.id)).get().then(function (snap) {
          if (snap.exists) return null;
          return sv().collection("notices").doc(String(nt.id)).set(clone(nt)).then(function () { n++; });
        }));
      });
      return Promise.all(jobs).then(function () {
        loadStarted = {};
        return loadScope({ all: true, notices: true, members: true }).then(function () { return n; });
      });
    },
    clearExamples: function () {
      if (S.mode !== "server") return Promise.resolve(0);
      var jobs = [], n = 0;
      BOARDS.forEach(function (b) {
        (S.posts[b] || []).filter(function (p) { return p.example; }).forEach(function (p) {
          jobs.push(sv().collection("posts").doc(p._id || docId(b, p.no)).delete().then(function () { n++; }));
        });
      });
      return Promise.all(jobs).then(function () {
        loadStarted = {};
        return loadScope({ all: true, members: true }).then(function () { return n; });
      });
    },

    hash: hash,
    hashPw: hashPw,
    checkPw: checkPw,
    today: today
  };

  /* ── 게시판 잠금 안내 (2026-12-28 목사님 지시) ─────────────────
     ▸ 비로그인 — 7개 게시판 목록·상세·글쓰기 모두 막고 「홈페이지 로그인을 하셔야 됩니다」와
                    로그인 · 회원가입 버튼(원래 주소 next=)을 화면 가운데에 보여 줍니다.
     ▸ 2등급 회원의 결혼정보 — 「결혼정보는 관리자가 1등급을 부여한 회원만 보실 수 있습니다」 안내. */
  var LOCK_SVG = '<span class="gate-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="9.5" rx="2"></rect><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"></path><circle cx="12" cy="15.2" r="1.4"></circle></svg></span>';

  function loginGateHtml(next) {
    var enc = encodeURIComponent(next || "");
    return '<div class="gatebox">' + LOCK_SVG +
      '<h2>홈페이지 로그인을 하셔야 됩니다</h2>' +
      '<p>게시판을 보시거나 글을 쓰시려면 먼저 홈페이지에 로그인해 주세요.<br>아직 회원이 아니시면 회원가입 후 로그인하시면 바로 이용하실 수 있습니다.</p>' +
      '<div class="gate-acts">' +
        '<a class="btn btn-navy" href="join.html?tab=login&next=' + enc + '">로그인</a>' +
        '<a class="btn btn-line" href="join.html?next=' + enc + '">회원가입</a>' +
      '</div></div>';
  }

  function familyGateHtml() {
    var a = Store.auth() || {};
    var who = esc(a.name || a.id || "");
    var g = Store.memberGrade();
    return '<div class="gatebox">' + LOCK_SVG +
      '<h2>결혼정보는 관리자가 1등급을 부여한 회원만 보실 수 있습니다</h2>' +
      '<p><b>' + who + '</b>님은 지금 <b>' + esc(g || GRADE_DEFAULT) + '</b> 회원입니다.<br>' +
      '결혼정보 게시판의 열람·등록은 1등급 회원에게 열립니다.<br>' +
      '등급 부여는 교회정보팀(010-9971-5004)으로 문의해 주세요.<br>1등급이 부여되면 다시 로그인하지 않으셔도 이 화면이 바로 열립니다.</p>' +
      '<div class="gate-acts">' +
        '<a class="btn btn-line" href="market.html">일반 게시판으로</a>' +
        '<button class="btn btn-line" type="button" data-logout data-logout-to="join.html">로그아웃</button>' +
      '</div></div>';
  }

  /* ── 결혼정보 노출 항목 (2026-12-28 목사님 지시) ─────────────────
     관리자가 결혼정보 관리·상세 화면에서 사람마다 항목별로 노출/숨김을 정합니다.
     settings/main.familyHide = { "12": { photo:1, church:1 }, "s5": { ... } } — 성 1이면 그 항목을 숨김.
     서버에 올라온 글은 번호("12"), 화면 확인용 예시 글은 "s" + 번호("s12"). */
  var FAM_FIELDS = [
    { k: "photo", l: "사진" }, { k: "gender", l: "성별" }, { k: "name", l: "이름" },
    { k: "birth", l: "생년월일" }, { k: "region", l: "지역" }, { k: "marital", l: "혼인" },
    { k: "target", l: "만남 대상" }, { k: "state", l: "진행 상태" },
    { k: "church", l: "소속 교회" }, { k: "pastor", l: "담임 목사" }, { k: "presby", l: "노회" },
    { k: "edu", l: "학력" }, { k: "intro", l: "자기소개" }, { k: "spouse", l: "배우자 이상형" },
    { k: "tel", l: "연락처" }, { k: "etc", l: "기타" }
  ];
  function famHideKey(no, isSample) { return (isSample ? "s" : "") + String(no); }
  function famHideAll() {
    var st = Store.settings() || {};
    return (st.familyHide && typeof st.familyHide === "object") ? st.familyHide : {};
  }
  function famHideMap(key) {
    var h = famHideAll()[String(key)];
    return (h && typeof h === "object") ? h : {};
  }
  function famIsHidden(key, k) { return !!famHideMap(key)[k]; }
  function famSaveHide(key, k, hide) {
    var src = famHideAll(), all = {};
    Object.keys(src).forEach(function (n) { all[n] = Object.assign({}, src[n]); });
    var cur = all[String(key)] || {};
    if (hide) cur[k] = 1; else delete cur[k];
    if (Object.keys(cur).length) all[String(key)] = cur; else delete all[String(key)];
    return Store.setSettings({ familyHide: all });
  }
  function famMaskName(v, hide) {
    var n = String(v || "").trim();
    if (!n || hide) return "○○○";
    return n.charAt(0) + "○○";
  }

  /* 게시판 주소(next=)로 되돌아갈 수 있는 페이지만 허용합니다. */
  var NEXT_OK = /^(recruit|support|building|market|mou|local|family|item|write)\.html(\?[^#]*)?$/;
  function safeNext(v, dft) {
    v = String(v == null ? "" : v);
    return NEXT_OK.test(v) ? v : (dft || "family.html");
  }

  window.CIUI = { Store: Store, qs: qs, esc: esc, nl2br: nl2br, badge: badge, today: today, hash: hash,
    loginGateHtml: loginGateHtml, familyGateHtml: familyGateHtml, safeNext: safeNext,
    GRADES: GRADES, GRADE_DEFAULT: GRADE_DEFAULT, GRADE_FAMILY: GRADE_FAMILY, normGrade: normGrade,
    FAM_FIELDS: FAM_FIELDS, famHideKey: famHideKey, famHideAll: famHideAll, famHideMap: famHideMap,
    famIsHidden: famIsHidden, famSaveHide: famSaveHide, famMaskName: famMaskName };
})();
