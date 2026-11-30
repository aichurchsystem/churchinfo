/* =========================================================
   공통 저장소 · 화면 도우미 (2026-12-01)
   ▸ 게시글·회원·공지·로그인 상태를 브라우저 안에 저장합니다.
   ▸ 실제 운영 시에는 같은 구조를 서버 DB로 옮기면 됩니다.
   ========================================================= */
(function () {
  "use strict";

  var KEY = "ci_store_v4";
  var AUTH = "ci_auth_v4";

  function readAll() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function writeAll(o) {
    try { localStorage.setItem(KEY, JSON.stringify(o)); return true; }
    catch (e) {
      /* 저장 공간 초과 — 사진을 뺀 뒤 다시 시도 */
      return false;
    }
  }

  function today() {
    var d = new Date();
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  /* 확인용 비밀번호 보관용(브라우저 안에서만 쓰는 간단한 변환) */
  function hash(s) {
    var h = 5381, i;
    s = String(s || "");
    for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) & 0xffffffff;
    return "h" + (h >>> 0).toString(36);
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

  var Store = {
    /* ── 게시글 ── */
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
    get: function (b, no) {
      var list = this.posts(b, { all: true });
      for (var i = 0; i < list.length; i++) if (String(list[i].no) === String(no)) return list[i];
      return null;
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
    approve: function (b, no) {
      var B = window.CI.boards[b];
      this.update(b, no, { approved: true, status: B.statusDefault || "게시" });
    },
    reject: function (b, no) {
      this.update(b, no, { approved: false, status: "반려" });
    },
    pending: function () {
      var out = [];
      Object.keys(window.CI.boards).forEach(function (k) {
        Store.posts(k, { all: true }).forEach(function (p) {
          if (p.approved === false && p.status !== "반려") out.push({ board: k, post: p });
        });
      });
      return out;
    },

    /* ── 회원 ── */
    members: function () {
      var all = readAll();
      if (!all.members) { all.members = window.CI.members.slice(); writeAll(all); }
      return all.members;
    },
    saveMembers: function (arr) {
      var all = readAll();
      all.members = arr;
      return writeAll(all);
    },
    member: function (id) {
      var m = this.members().filter(function (x) { return x.id === id; });
      return m.length ? m[0] : null;
    },
    addMember: function (m) {
      var arr = this.members();
      if (arr.some(function (x) { return x.id === m.id; })) return "dup";
      m.pwHash = hash(m.pw);
      delete m.pw;
      m.status = "승인대기";
      m.appliedAt = today();
      arr.push(m);
      this.saveMembers(arr);
      return "ok";
    },
    setMemberStatus: function (id, status) {
      var arr = this.members();
      arr.forEach(function (m) { if (m.id === id) m.status = status; });
      this.saveMembers(arr);
    },
    removeMember: function (id) {
      this.saveMembers(this.members().filter(function (m) { return m.id !== id; }));
    },

    /* ── 공지 ── */
    notices: function () {
      var all = readAll();
      if (!all.notices) { all.notices = window.CI.notices.slice(); writeAll(all); }
      return all.notices;
    },
    saveNotices: function (arr) {
      var all = readAll();
      all.notices = arr;
      return writeAll(all);
    },
    addNotice: function (n) {
      var arr = this.notices();
      n.id = "n" + Date.now();
      n.date = today();
      n.on = true;
      arr.unshift(n);
      this.saveNotices(arr);
      return n;
    },
    updateNotice: function (id, patch) {
      var arr = this.notices();
      arr.forEach(function (n) { if (n.id === id) Object.assign(n, patch); });
      this.saveNotices(arr);
    },
    removeNotice: function (id) {
      this.saveNotices(this.notices().filter(function (n) { return n.id !== id; }));
    },
    noticesFor: function (boardKey) {
      return this.notices().filter(function (n) {
        return n.on && (n.target === "all" || !boardKey || n.target === boardKey);
      });
    },

    /* ── 로그인 상태 (탭을 닫으면 풀림) ── */
    auth: function () {
      try { return JSON.parse(sessionStorage.getItem(AUTH)) || null; } catch (e) { return null; }
    },
    login: function (m) {
      sessionStorage.setItem(AUTH, JSON.stringify({ id: m.id, name: m.name, at: Date.now() }));
      sessionStorage.setItem("ci_family_auth", "1");
    },
    logout: function () {
      sessionStorage.removeItem(AUTH);
      sessionStorage.removeItem("ci_family_auth");
    },

    /* ── 사이트 설정 (관리자) ── */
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

    /* 초기화 (관리자 화면) */
    reset: function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      sessionStorage.removeItem(AUTH);
      sessionStorage.removeItem("ci_family_auth");
    },
    hash: hash,
    today: today
  };

  window.CIUI = { Store: Store, qs: qs, esc: esc, nl2br: nl2br, badge: badge, today: today, hash: hash };
})();
