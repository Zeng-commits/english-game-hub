'use strict';

(function () {
  // ---------------- helpers ----------------
  function $(id) {
    return document.getElementById(id);
  }
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function uid(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }
  function pad(n) {
    return String(n).padStart(2, '0');
  }
  function fmtDate(ts) {
    const d = new Date(ts);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fmtShortDate(ts) {
    const d = new Date(ts);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function cyrb53(str, seed) {
    let h1 = 0xdeadbeef ^ seed;
    let h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }
  function hashPassword(pw, salt) {
    return cyrb53(String(salt) + '::' + String(pw), 7).toString(16);
  }
  function makeSalt() {
    return Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
  }
  function showError(el, msg) {
    el.textContent = msg;
    el.hidden = false;
  }
  function hideError(el) {
    el.hidden = true;
    el.textContent = '';
  }

  // ---------------- constants ----------------
  const DATA_KEY = 'word-town-data-v1';
  const SESSION_KEY = 'word-town-session';
  const VERSION = 1;
  const COLS = 16;
  const ROWS = 11;
  const MAX_H = 3;
  const TILE_W = 64;
  const TILE_H = 32;
  const LIFT = 22;
  const BODY_H = 16;

  const RANKS = [
    { min: 0, name: '村落', landmark: null },
    { min: 5, name: '小镇', landmark: { kind: 'park', name: '公园', preferred: [4, 4] } },
    { min: 15, name: '市镇', landmark: { kind: 'school', name: '学校', preferred: [11, 4] } },
    { min: 30, name: '都市', landmark: { kind: 'library', name: '图书馆', preferred: [4, 8] } },
    { min: 50, name: '大都会', landmark: { kind: 'tower', name: '电视塔', preferred: [11, 8] } }
  ];

  const KIND_PALETTE = {
    new: { top: '#e9a37e', topDeep: '#d47c53', left: '#a8573f', leftDeep: '#7f3d2c', right: '#c9704f', label: '#fff6ec' },
    review: { top: '#c6e9f2', topDeep: '#9ed7e6', left: '#6ba7bd', leftDeep: '#4d7f94', right: '#8cc3d4', label: '#164657' },
    confuse: { top: '#f9da7a', topDeep: '#eec95c', left: '#c08f24', leftDeep: '#8f6410', right: '#e2b241', label: '#523604' }
  };

  const BUILDING_PALETTES = {
    new: {
      wallLeft: '#a9573e', wallLeftDark: '#7c3a2b', wallRight: '#c0694d',
      window: '#1c2c33', frame: 'rgba(255,255,255,0.4)', roof: '#7c5038', roofLight: '#93603f'
    },
    review: {
      wallLeft: '#3f7f99', wallLeftDark: '#2c5e74', wallRight: '#5595ae',
      window: '#c8edf6', frame: 'rgba(20,60,75,0.45)', roof: '#5f88a0', roofLight: '#7fa9bd'
    },
    confuse: {
      wallLeft: '#c99a3d', wallLeftDark: '#97701f', wallRight: '#ddb154',
      window: '#31404d', frame: 'rgba(255,255,255,0.5)', roof: '#8a7340', roofLight: '#a99058'
    }
  };

  const AVATAR_COLORS = ['#0e9f95', '#e8930c', '#3d7ea6', '#b05f8c', '#6b8f3a', '#c25e4a'];

  // ---------------- data layer ----------------
  function defaultDb() {
    return { version: VERSION, teacher: null, students: [] };
  }
  function loadDb() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (!raw) return defaultDb();
      const obj = JSON.parse(raw);
      return normalizeDb(obj);
    } catch (err) {
      return defaultDb();
    }
  }
  function saveDb() {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(db));
    } catch (err) {
      toast('存储失败，请检查浏览器存储权限');
    }
  }
  function normalizeDb(obj) {
    const out = defaultDb();
    if (!obj || typeof obj !== 'object') return out;
    out.version = VERSION;
    out.teacher = obj.teacher && typeof obj.teacher.salt === 'string' && typeof obj.teacher.hash === 'string'
      ? { salt: obj.teacher.salt, hash: obj.teacher.hash }
      : null;
    if (Array.isArray(obj.students)) {
      out.students = obj.students.map(normalizeStudent).filter(Boolean);
    }
    return out;
  }
  function normalizeStudent(s, index) {
    if (!s || typeof s !== 'object' || !s.name) return null;
    const student = {
      id: typeof s.id === 'string' ? s.id : uid('stu'),
      name: String(s.name).slice(0, 16),
      createdAt: Number(s.createdAt) || Date.now(),
      password: s.password && typeof s.password.salt === 'string' && typeof s.password.hash === 'string'
        ? { salt: s.password.salt, hash: s.password.hash }
        : (function () {
            const salt = makeSalt();
            return { salt: salt, hash: hashPassword('1234', salt) };
          })(),
      materials: [],
      submissions: []
    };
    if (Array.isArray(s.materials)) {
      student.materials = s.materials.map(normalizeMaterial).filter(Boolean);
    }
    if (Array.isArray(s.submissions)) {
      student.submissions = s.submissions.map(normalizeSubmission).filter(Boolean);
    }
    const legacyPending = student.materials.filter(function (m) { return m.status === 'pending'; });
    if (legacyPending.length) {
      legacyPending.forEach(function (m) {
        student.submissions.push({
          id: uid('sub'),
          kind: m.kind,
          quantity: 1,
          note: '迁移记录',
          status: 'pending',
          createdAt: m.createdAt || Date.now(),
          approvedAt: 0
        });
      });
      student.materials = student.materials.filter(function (m) { return m.status !== 'pending'; });
    }
    return student;
  }
  function normalizeSubmission(sub) {
    if (!sub || typeof sub !== 'object') return null;
    const kind = sub.kind === 'review' || sub.kind === 'confuse' ? sub.kind : 'new';
    const qty = Math.max(0, Math.min(100, Math.round(Number(sub.quantity) || 0)));
    if (qty <= 0) return null;
    const status = sub.status === 'approved' || sub.status === 'rejected' ? sub.status : 'pending';
    return {
      id: typeof sub.id === 'string' ? sub.id : uid('sub'),
      kind: kind,
      quantity: qty,
      note: String(sub.note || '').slice(0, 80),
      status: status,
      createdAt: Number(sub.createdAt) || Date.now(),
      approvedAt: Number(sub.approvedAt) || 0
    };
  }
  function normalizeMaterial(m) {
    if (!m || typeof m !== 'object') return null;
    const kind = m.kind === 'review' || m.kind === 'confuse' ? m.kind : 'new';
    const status = m.status === 'pending' ? 'pending' : 'approved';
    const rawX = Number.isFinite(m.x) ? Math.round(m.x) : -1;
    const rawY = Number.isFinite(m.y) ? Math.round(m.y) : -1;
    const rawZ = Number.isFinite(m.z) ? Math.round(m.z) : -1;
    return {
      id: typeof m.id === 'string' ? m.id : uid('mat'),
      kind: kind,
      word: String(m.word || '').slice(0, 40),
      meaning: String(m.meaning || '').slice(0, 40),
      pairA: String(m.pairA || '').slice(0, 40),
      pairB: String(m.pairB || '').slice(0, 40),
      note: String(m.note || '').slice(0, 80),
      sourceId: typeof m.sourceId === 'string' ? m.sourceId : '',
      status: status,
      x: status === 'pending' ? -1 : clamp(rawX, 0, COLS - 1),
      y: status === 'pending' ? -1 : clamp(rawY, 0, ROWS - 1),
      z: status === 'pending' ? -1 : clamp(rawZ, 0, MAX_H - 1),
      createdAt: Number(m.createdAt) || Date.now()
    };
  }

  let db = loadDb();
  let session = loadSession();
  let selectedStudentId = null;
  let regKind = 'new';
  let stuTab = 'records';
  let stuRegKind = 'new';

  // ---------------- session ----------------
  function loadSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (obj && (obj.role === 'teacher' || obj.role === 'student')) return obj;
      return null;
    } catch (err) {
      return null;
    }
  }
  function setSession(obj) {
    session = obj;
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(obj));
    } catch (err) {
      // session storage unavailable; keep in-memory session
    }
  }
  function clearSession() {
    session = null;
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch (err) {
      // ignore
    }
  }

  // ---------------- data helpers ----------------
  function findStudent(id) {
    return db.students.find(function (s) { return s.id === id; }) || null;
  }
  function learnedInfo(student) {
    const map = new Map();
    student.materials.forEach(function (m) {
      if (m.status === 'pending') return;
      if (m.kind === 'new' && m.word) {
        const key = m.word.trim().toLowerCase();
        if (!map.has(key)) map.set(key, { word: m.word.trim(), meaning: m.meaning || '' });
      }
      if (m.kind === 'confuse') {
        if (m.pairA) {
          const keyA = m.pairA.trim().toLowerCase();
          if (!map.has(keyA)) map.set(keyA, { word: m.pairA.trim(), meaning: '' });
        }
        if (m.pairB) {
          const keyB = m.pairB.trim().toLowerCase();
          if (!map.has(keyB)) map.set(keyB, { word: m.pairB.trim(), meaning: '' });
        }
      }
    });
    return map;
  }
  function rankFor(count) {
    let out = RANKS[0];
    RANKS.forEach(function (r) {
      if (count >= r.min) out = r;
    });
    return out;
  }
  function countsFor(student) {
    let n = 0, r = 0, c = 0, pending = 0;
    student.materials.forEach(function (m) {
      if (m.kind === 'new') n++;
      else if (m.kind === 'review') r++;
      else c++;
    });
    pending = pendingUnits(student);
    return { n: n, r: r, c: c, total: n + r + c, pending: pending, words: learnedInfo(student).size };
  }
  function pendingUnits(student) {
    let p = 0;
    student.submissions.forEach(function (sub) {
      if (sub.status === 'pending') p += sub.quantity;
    });
    return p;
  }
  function pendingSubmissions(student) {
    return student.submissions.filter(function (sub) { return sub.status === 'pending'; });
  }
  function approvedSubmissions(student) {
    return student.submissions.filter(function (sub) { return sub.status === 'approved'; });
  }
  function occupiedSet(materials, excludeId) {
    const set = new Set();
    materials.forEach(function (m) {
      if (m.id !== excludeId) set.add(m.x + ',' + m.y + ',' + m.z);
    });
    return set;
  }
  function findSpot(materials) {
    const occ = occupiedSet(materials, null);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        for (let z = 0; z < MAX_H; z++) {
          if (!occ.has(x + ',' + y + ',' + z)) return { x: x, y: y, z: z };
        }
      }
    }
    return null;
  }
  function findDrop(materials, excludeId, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return null;
    const occ = occupiedSet(materials, excludeId);
    for (let z = 0; z < MAX_H; z++) {
      if (!occ.has(tx + ',' + ty + ',' + z)) return { x: tx, y: ty, z: z };
    }
    return null;
  }

  // ---------------- toast ----------------
  let toastTimer = 0;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2200);
  }

  // ---------------- views ----------------
  function showView(name) {
    ['loginView', 'teacherView', 'studentView'].forEach(function (id) {
      $(id).hidden = id !== name;
    });
    if (name !== 'studentView') {
      stopCanvasLoop();
    }
  }

  function renderLogin() {
    showView('loginView');
    const setup = $('teacherSetup');
    const loginForm = $('teacherLoginForm');
    setup.hidden = !!db.teacher;
    loginForm.hidden = !db.teacher;
    $('setupPw1').value = '';
    $('setupPw2').value = '';
    $('teacherPasswordInput').value = '';
    $('studentPasswordInput').value = '';
    hideError($('loginError'));
    const sel = $('studentSelect');
    sel.innerHTML = '';
    if (db.students.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = '暂无学生账号';
      sel.appendChild(opt);
    } else {
      db.students.forEach(function (s) {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = s.name;
        sel.appendChild(opt);
      });
    }
    requestAnimationFrame(drawLoginTown);
  }

  function enterTeacher() {
    showView('teacherView');
    renderTeacher();
  }

  function renderTeacher() {
    if (!db.students.some(function (s) { return s.id === selectedStudentId; })) {
      selectedStudentId = db.students.length ? db.students[0].id : null;
    }
    renderStudentList();
    const hasStudent = !!selectedStudentId;
    $('noStudent').hidden = hasStudent;
    $('teacherStudentPanel').hidden = !hasStudent;
    if (!hasStudent) return;
    const student = findStudent(selectedStudentId);
    renderStudentStats(student);
    renderRegPanel(student);
    renderPending(student);
    renderRecords(student);
  }

  function renderStudentList() {
    const wrap = $('studentList');
    wrap.innerHTML = '';
    db.students.forEach(function (s) {
      const card = document.createElement('div');
      card.className = 'student-card' + (s.id === selectedStudentId ? ' selected' : '');

      const avatar = document.createElement('div');
      avatar.className = 'student-avatar';
      avatar.style.background = AVATAR_COLORS[db.students.indexOf(s) % AVATAR_COLORS.length];
      avatar.textContent = s.name.slice(0, 1).toUpperCase();

      const main = document.createElement('div');
      main.className = 'student-card-main';
      const head = document.createElement('div');
      head.className = 'student-card-head';
      const name = document.createElement('span');
      name.className = 'student-card-name';
      name.textContent = s.name;
      const counts = countsFor(s);
      const rank = rankFor(counts.total);
      const chip = document.createElement('span');
      chip.className = 'chip ' + (rank.landmark ? 'chip-gold' : 'chip-brick');
      chip.textContent = rank.name;
      head.appendChild(name);
      head.appendChild(chip);

      const meta = document.createElement('div');
      meta.className = 'student-card-meta';
      const metaText = document.createElement('span');
      metaText.textContent = counts.total + ' 块材料 · 已学 ' + counts.words + ' 词' + (counts.pending ? ' · 待确认 ' + counts.pending : '');
      const metaDate = document.createElement('span');
      metaDate.textContent = fmtShortDate(s.createdAt);
      meta.appendChild(metaText);
      meta.appendChild(metaDate);

      main.appendChild(head);
      main.appendChild(meta);

      const actions = document.createElement('div');
      actions.className = 'student-card-actions';
      const editBtn = document.createElement('button');
      editBtn.className = 'btn btn-ghost btn-sm';
      editBtn.type = 'button';
      editBtn.textContent = '编辑';
      editBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        openStudentModal('edit', s.id);
      });
      const delBtn = document.createElement('button');
      delBtn.className = 'btn btn-ghost btn-sm';
      delBtn.type = 'button';
      delBtn.textContent = '删除';
      delBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!window.confirm('删除「' + s.name + '」及其全部记录？')) return;
        db.students = db.students.filter(function (x) { return x.id !== s.id; });
        saveDb();
        renderTeacher();
        toast('已删除学生档案');
      });
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      card.appendChild(avatar);
      card.appendChild(main);
      card.appendChild(actions);
      card.addEventListener('click', function () {
        selectedStudentId = s.id;
        renderTeacher();
      });
      wrap.appendChild(card);
    });
  }

  function renderStudentStats(student) {
    const counts = countsFor(student);
    const rank = rankFor(counts.total);
    $('statNew').textContent = counts.n;
    $('statReview').textContent = counts.r;
    $('statConfuse').textContent = counts.c;
    $('statWords').textContent = counts.total;
    $('statRank').textContent = rank.name;
    $('statPending').textContent = counts.pending;
  }

  function renderRegPanel(student) {
    const segs = document.querySelectorAll('.seg-btn');
    segs.forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-kind') === regKind);
    });
    hideError($('regError'));
  }

  function renderReviewList(student) {
    const wrap = $('reviewList');
    wrap.innerHTML = '';
    const map = learnedInfo(student);
    if (map.size === 0) {
      const empty = document.createElement('p');
      empty.className = 'panel-sub';
      empty.textContent = '暂无已学单词';
      wrap.appendChild(empty);
      $('reviewSubmitBtn').disabled = true;
      return;
    }
    map.forEach(function (info) {
      const label = document.createElement('label');
      label.className = 'review-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = info.word;
      cb.addEventListener('change', updateReviewBtn);
      const word = document.createElement('span');
      word.className = 'word';
      word.textContent = info.word;
      const meaning = document.createElement('span');
      meaning.className = 'meaning';
      meaning.textContent = info.meaning || '';
      label.appendChild(cb);
      label.appendChild(word);
      label.appendChild(meaning);
      wrap.appendChild(label);
    });
    updateReviewBtn();
  }

  function updateReviewBtn() {
    const checked = document.querySelectorAll('#reviewList input:checked');
    $('reviewSubmitBtn').disabled = checked.length === 0;
  }

  function renderRecords(student) {
    const wrap = $('recordsList');
    wrap.innerHTML = '';
    const list = approvedSubmissions(student).slice().reverse();
    $('recordsCount').textContent = list.length + ' 条';
    if (list.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'panel-sub';
      empty.textContent = '暂无记录';
      wrap.appendChild(empty);
      return;
    }
    list.forEach(function (sub) {
      wrap.appendChild(buildRecordRow(sub, true));
    });
  }

  function renderPending(student) {
    const wrap = $('pendingList');
    wrap.innerHTML = '';
    const list = pendingSubmissions(student);
    $('pendingCount').textContent = pendingUnits(student) + ' 块待审批';
    $('approveAllBtn').disabled = list.length === 0;
    if (list.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'panel-sub';
      empty.textContent = '暂无待审批记录';
      wrap.appendChild(empty);
      return;
    }
    list.slice().reverse().forEach(function (m) {
      wrap.appendChild(buildPendingRow(student, m));
    });
  }

  function buildPendingRow(student, sub) {
    const row = document.createElement('div');
    row.className = 'record-row';
    const kind = document.createElement('span');
    kind.className = 'record-kind kind-pending';
    kind.textContent = '待审批';
    const main = document.createElement('div');
    main.className = 'record-main';
    const word = document.createElement('div');
    word.className = 'record-word';
    word.textContent = kindName(sub.kind) + ' ×' + sub.quantity;
    const meta = document.createElement('div');
    meta.className = 'record-meta';
    meta.textContent = (sub.note ? sub.note + ' · ' : '') + fmtDate(sub.createdAt);
    main.appendChild(word);
    main.appendChild(meta);

    const approve = document.createElement('button');
    approve.className = 'record-approve';
    approve.type = 'button';
    approve.title = '通过并放入小镇';
    approve.setAttribute('aria-label', '通过');
    approve.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>';
    approve.addEventListener('click', function () {
      approveSubmission(student, sub.id);
    });

    const del = document.createElement('button');
    del.className = 'record-del';
    del.type = 'button';
    del.title = '拒绝该申请';
    del.setAttribute('aria-label', '拒绝');
    del.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"></path></svg>';
    del.addEventListener('click', function () {
      rejectSubmission(student, sub.id);
    });

    row.appendChild(kind);
    row.appendChild(main);
    row.appendChild(approve);
    row.appendChild(del);
    return row;
  }

  function kindName(kind) {
    return kind === 'new' ? '新词' : kind === 'review' ? '复习' : '易混辨析';
  }

  function buildRecordRow(sub, deletable) {
    const row = document.createElement('div');
    row.className = 'record-row';

    const kind = document.createElement('span');
    kind.className = 'record-kind kind-' + sub.kind;
    kind.textContent = kindName(sub.kind);

    const main = document.createElement('div');
    main.className = 'record-main';
    const word = document.createElement('div');
    word.className = 'record-word';
    word.textContent = kindName(sub.kind) + ' ×' + sub.quantity;
    const meta = document.createElement('div');
    meta.className = 'record-meta';
    meta.textContent = (sub.note ? sub.note + ' · ' : '') + fmtDate(sub.approvedAt || sub.createdAt) + ' · 已放置 ' + sub.quantity + ' 块';
    main.appendChild(word);
    main.appendChild(meta);

    row.appendChild(kind);
    row.appendChild(main);

    if (deletable) {
      const del = document.createElement('button');
      del.className = 'record-del';
      del.type = 'button';
      del.title = '删除该记录';
      del.setAttribute('aria-label', '删除该记录');
      del.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"></path></svg>';
      del.addEventListener('click', function () {
        removeSubmission(findStudent(selectedStudentId), sub.id);
      });
      row.appendChild(del);
    }
    return row;
  }

  // ---------------- registration ----------------
  function addMaterials(student, mats, pending) {
    const failed = [];
    const approved = student.materials.filter(function (m) { return m.status !== 'pending'; });
    mats.forEach(function (m) {
      if (pending) {
        m.status = 'pending';
        m.x = -1;
        m.y = -1;
        m.z = -1;
        student.materials.push(m);
        return;
      }
      const spot = findSpot(approved);
      if (!spot) {
        failed.push(m);
        return;
      }
      m.status = 'approved';
      m.x = spot.x;
      m.y = spot.y;
      m.z = spot.z;
      approved.push(m);
      student.materials.push(m);
    });
    return failed;
  }

  function makeMaterial(kind, note, sourceId) {
    return {
      id: uid('mat'),
      kind: kind,
      word: '',
      meaning: '',
      pairA: '',
      pairB: '',
      note: note || '',
      sourceId: sourceId || '',
      status: 'approved',
      x: -1,
      y: -1,
      z: -1,
      createdAt: Date.now()
    };
  }

  function makeSubmission(kind, quantity, note) {
    return {
      id: uid('sub'),
      kind: kind,
      quantity: quantity,
      note: note || '',
      status: 'pending',
      createdAt: Date.now(),
      approvedAt: 0
    };
  }

  function readQty(input) {
    return clamp(Math.round(Number(input.value) || 0), 0, 50);
  }

  function directAdd(student) {
    const qty = readQty($('teacherQtyInput'));
    if (qty < 1) {
      showError($('regError'), '数量至少为 1');
      return;
    }
    const note = $('teacherNoteInput').value.trim();
    const mats = [];
    for (let i = 0; i < qty; i++) mats.push(makeMaterial(regKind, note));
    const failed = addMaterials(student, mats);
    saveDb();
    toast('已直接发放 ' + (qty - failed.length) + ' 块' + kindName(regKind) + '材料');
    $('teacherNoteInput').value = '';
    $('teacherQtyInput').value = '1';
    hideError($('regError'));
    renderTeacher();
  }

  function submitStuGrowth(student) {
    const qNew = readQty($('stuNewQty'));
    const qReview = readQty($('stuReviewQty'));
    const qConfuse = readQty($('stuConfuseQty'));
    const total = qNew + qReview + qConfuse;
    if (total <= 0) {
      showError($('stuRegError'), '请至少填写一个大于 0 的数量');
      return;
    }
    const note = $('stuNoteInput').value.trim();
    let count = 0;
    if (qNew) {
      student.submissions.push(makeSubmission('new', qNew, note));
      count++;
    }
    if (qReview) {
      student.submissions.push(makeSubmission('review', qReview, note));
      count++;
    }
    if (qConfuse) {
      student.submissions.push(makeSubmission('confuse', qConfuse, note));
      count++;
    }
    saveDb();
    toast('已提交 ' + count + ' 条记录，共 ' + total + ' 块材料，等待教师审批');
    $('stuNewQty').value = '0';
    $('stuReviewQty').value = '0';
    $('stuConfuseQty').value = '0';
    $('stuNoteInput').value = '';
    hideError($('stuRegError'));
    stuTab = 'pending';
    renderStudentSide();
  }

  function approveSubmission(student, subId) {
    const sub = student.submissions.find(function (s) { return s.id === subId; });
    if (!sub || sub.status !== 'pending') return;
    const approved = student.materials.filter(function (m) { return m.status !== 'pending'; });
    const created = [];
    for (let i = 0; i < sub.quantity; i++) {
      const spot = findSpot(approved);
      if (!spot) break;
      const mat = makeMaterial(sub.kind, sub.note, sub.id);
      mat.x = spot.x;
      mat.y = spot.y;
      mat.z = spot.z;
      approved.push(mat);
      student.materials.push(mat);
      created.push(mat);
    }
    if (created.length === 0) {
      toast('小镇格子已满，无法通过');
      return;
    }
    sub.status = 'approved';
    sub.approvedAt = Date.now();
    if (created.length < sub.quantity) sub.quantity = created.length;
    saveDb();
    renderTeacher();
    toast('已通过「' + kindName(sub.kind) + ' ×' + created.length + '」，材料已放入小镇');
  }

  function rejectSubmission(student, subId) {
    const sub = student.submissions.find(function (s) { return s.id === subId; });
    if (!sub || sub.status !== 'pending') return;
    if (!window.confirm('拒绝「' + kindName(sub.kind) + ' ×' + sub.quantity + '」这条申请？')) return;
    student.submissions = student.submissions.filter(function (s) { return s.id !== subId; });
    saveDb();
    renderTeacher();
    toast('已拒绝该申请');
  }

  function removeSubmission(student, subId, silent) {
    const sub = student.submissions.find(function (s) { return s.id === subId; });
    if (!sub) return;
    if (!silent && !window.confirm('删除「' + kindName(sub.kind) + ' ×' + sub.quantity + '」及其已放置的材料？')) return;
    student.submissions = student.submissions.filter(function (s) { return s.id !== subId; });
    student.materials = student.materials.filter(function (m) { return m.sourceId !== subId; });
    saveDb();
    renderTeacher();
    toast('已删除该记录');
  }

  function undoLastRecord() {
    const student = findStudent(selectedStudentId);
    const list = student ? approvedSubmissions(student) : [];
    if (!student || list.length === 0) {
      toast('没有可撤销的记录');
      return;
    }
    removeSubmission(student, list[list.length - 1].id, true);
  }

  function approveAllPendingRecords(student) {
    const pending = pendingSubmissions(student);
    if (pending.length === 0) {
      toast('没有待审批记录');
      return;
    }
    const approved = student.materials.filter(function (m) { return m.status !== 'pending'; });
    let ok = 0;
    pending.forEach(function (sub) {
      const created = [];
      for (let i = 0; i < sub.quantity; i++) {
        const spot = findSpot(approved);
        if (!spot) break;
        const mat = makeMaterial(sub.kind, sub.note, sub.id);
        mat.x = spot.x;
        mat.y = spot.y;
        mat.z = spot.z;
        approved.push(mat);
        student.materials.push(mat);
        created.push(mat);
      }
      if (!created.length) return;
      sub.status = 'approved';
      sub.approvedAt = Date.now();
      if (created.length < sub.quantity) sub.quantity = created.length;
      ok += created.length;
    });
    saveDb();
    renderTeacher();
    toast('已通过 ' + ok + ' 块材料' + (pending.some(function (s) { return s.status === 'pending'; }) ? '，部分申请因格子已满未通过' : ''));
  }

  function registerNew(student) {
    const wordInput = $('newWordInput');
    const meaningInput = $('newMeaningInput');
    const word = wordInput.value.trim();
    const meaning = meaningInput.value.trim();
    if (!word) {
      showError($('regError'), '请输入单词');
      return;
    }
    if (learnedInfo(student).has(word.toLowerCase())) {
      showError($('regError'), '该词已在已学词表，建议用复习登记');
      return;
    }
    const failed = addMaterials(student, [{
      id: uid('mat'),
      kind: 'new',
      word: word,
      meaning: meaning,
      pairA: '',
      pairB: '',
      note: '',
      x: 0,
      y: 0,
      z: 0,
      createdAt: Date.now()
    }], false);
    if (failed.length) {
      showError($('regError'), '小镇格子已满');
      return;
    }
    saveDb();
    toast('已登记「' + word + '」，获得 1 块红砖');
    wordInput.value = '';
    meaningInput.value = '';
    hideError($('regError'));
    renderTeacher();
  }

  function registerReview(student) {
    const checked = Array.prototype.slice.call(document.querySelectorAll('#reviewList input:checked'));
    if (checked.length === 0) {
      showError($('regError'), '请至少勾选一个单词');
      return;
    }
    const map = learnedInfo(student);
    const mats = checked.map(function (cb) {
      const info = map.get(cb.value.trim().toLowerCase()) || { word: cb.value, meaning: '' };
      return {
        id: uid('mat'),
        kind: 'review',
        word: info.word,
        meaning: info.meaning || '',
        pairA: '',
        pairB: '',
        note: '',
        x: 0,
        y: 0,
        z: 0,
        createdAt: Date.now()
      };
    });
    const failed = addMaterials(student, mats, false);
    if (failed.length) {
      showError($('regError'), '小镇格子已满，剩余记录未登记');
    }
    saveDb();
    toast('已登记 ' + (mats.length - failed.length) + ' 条复习，获得 ' + (mats.length - failed.length) + ' 块玻璃');
    renderTeacher();
  }

  function registerConfuse(student) {
    const a = $('confuseAInput').value.trim();
    const b = $('confuseBInput').value.trim();
    const note = $('confuseNoteInput').value.trim();
    if (!a || !b) {
      showError($('regError'), '请填写两个易混词');
      return;
    }
    if (a.toLowerCase() === b.toLowerCase()) {
      showError($('regError'), '两个词不能相同');
      return;
    }
    const failed = addMaterials(student, [{
      id: uid('mat'),
      kind: 'confuse',
      word: '',
      meaning: '',
      pairA: a,
      pairB: b,
      note: note,
      x: 0,
      y: 0,
      z: 0,
      createdAt: Date.now()
    }], false);
    if (failed.length) {
      showError($('regError'), '小镇格子已满');
      return;
    }
    saveDb();
    toast('已登记「' + a + ' ↔ ' + b + '」，获得 1 块金砖');
    $('confuseAInput').value = '';
    $('confuseBInput').value = '';
    $('confuseNoteInput').value = '';
    hideError($('regError'));
    renderTeacher();
  }

  function submitStuNew(student) {
    const wordInput = $('stuNewWordInput');
    const meaningInput = $('stuNewMeaningInput');
    const word = wordInput.value.trim();
    const meaning = meaningInput.value.trim();
    if (!word) {
      showError($('stuRegError'), '请输入单词');
      return;
    }
    if (learnedInfo(student).has(word.toLowerCase())) {
      showError($('stuRegError'), '该词已在已学词表，可改用复习提交');
      return;
    }
    addMaterials(student, [{
      id: uid('mat'),
      kind: 'new',
      word: word,
      meaning: meaning,
      pairA: '',
      pairB: '',
      note: '',
      x: -1,
      y: -1,
      z: -1,
      createdAt: Date.now()
    }], true);
    saveDb();
    toast('「' + word + '」已提交，等待教师确认');
    wordInput.value = '';
    meaningInput.value = '';
    hideError($('stuRegError'));
    stuTab = 'pending';
    renderStudentSide();
  }

  function submitStuReview(student) {
    const checked = Array.prototype.slice.call(document.querySelectorAll('#stuReviewList input:checked'));
    if (checked.length === 0) {
      showError($('stuRegError'), '请至少勾选一个单词');
      return;
    }
    const map = learnedInfo(student);
    const mats = checked.map(function (cb) {
      const info = map.get(cb.value.trim().toLowerCase()) || { word: cb.value, meaning: '' };
      return {
        id: uid('mat'),
        kind: 'review',
        word: info.word,
        meaning: info.meaning || '',
        pairA: '',
        pairB: '',
        note: '',
        x: -1,
        y: -1,
        z: -1,
        createdAt: Date.now()
      };
    });
    addMaterials(student, mats, true);
    saveDb();
    toast('已提交 ' + mats.length + ' 条复习，等待教师确认');
    hideError($('stuRegError'));
    stuTab = 'pending';
    renderStudentSide();
  }

  function submitStuConfuse(student) {
    const a = $('stuConfuseAInput').value.trim();
    const b = $('stuConfuseBInput').value.trim();
    const note = $('stuConfuseNoteInput').value.trim();
    if (!a || !b) {
      showError($('stuRegError'), '请填写两个易混词');
      return;
    }
    if (a.toLowerCase() === b.toLowerCase()) {
      showError($('stuRegError'), '两个词不能相同');
      return;
    }
    addMaterials(student, [{
      id: uid('mat'),
      kind: 'confuse',
      word: '',
      meaning: '',
      pairA: a,
      pairB: b,
      note: note,
      x: -1,
      y: -1,
      z: -1,
      createdAt: Date.now()
    }], true);
    saveDb();
    toast('「' + a + ' ↔ ' + b + '」已提交，等待教师确认');
    $('stuConfuseAInput').value = '';
    $('stuConfuseBInput').value = '';
    $('stuConfuseNoteInput').value = '';
    hideError($('stuRegError'));
    stuTab = 'pending';
    renderStudentSide();
  }

  function undoLast() {
    const student = findStudent(selectedStudentId);
    const approved = student ? student.materials.filter(function (m) { return m.status !== 'pending'; }) : [];
    if (!student || approved.length === 0) {
      toast('没有可撤销的记录');
      return;
    }
    const removed = approved[approved.length - 1];
    student.materials = student.materials.filter(function (x) { return x.id !== removed.id; });
    saveDb();
    toast('已撤销 ' + (removed.kind === 'new' ? removed.word : removed.kind === 'review' ? removed.word + ' 复习' : removed.pairA + ' ↔ ' + removed.pairB));
    renderTeacher();
  }

  function approveMaterial(student, id) {
    const m = student.materials.find(function (x) { return x.id === id; });
    if (!m || m.status !== 'pending') return;
    const approved = student.materials.filter(function (x) { return x.status !== 'pending'; });
    const spot = findSpot(approved);
    if (!spot) {
      toast('小镇格子已满');
      return;
    }
    m.status = 'approved';
    m.x = spot.x;
    m.y = spot.y;
    m.z = spot.z;
    approved.push(m);
    saveDb();
    renderTeacher();
    toast('已通过「' + materialLabel(m) + '」');
  }

  function rejectMaterial(student, id) {
    const m = student.materials.find(function (x) { return x.id === id; });
    if (!m || m.status !== 'pending') return;
    if (!window.confirm('拒绝并删除「' + materialLabel(m) + '」这条待确认记录？')) return;
    student.materials = student.materials.filter(function (x) { return x.id !== id; });
    saveDb();
    renderTeacher();
    toast('已拒绝该记录');
  }

  function approveAllPending(student) {
    const pending = student.materials.filter(function (m) { return m.status === 'pending'; });
    if (pending.length === 0) {
      toast('没有待确认记录');
      return;
    }
    const approved = student.materials.filter(function (m) { return m.status !== 'pending'; });
    let ok = 0;
    pending.forEach(function (m) {
      const spot = findSpot(approved);
      if (!spot) return;
      m.status = 'approved';
      m.x = spot.x;
      m.y = spot.y;
      m.z = spot.z;
      approved.push(m);
      ok++;
    });
    saveDb();
    renderTeacher();
    toast('已通过 ' + ok + ' 条' + (ok !== pending.length ? '，' + (pending.length - ok) + ' 条因格子已满未通过' : ''));
  }

  // ---------------- export / import ----------------
  function exportData() {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'word-town-' + fmtShortDate(Date.now()).replace(/[-\s]/g, '') + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast('已导出数据备份');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const obj = JSON.parse(String(reader.result));
        if (!obj || typeof obj !== 'object' || !Array.isArray(obj.students) || typeof obj.teacher !== 'object') {
          toast('备份文件格式不正确');
          return;
        }
        if (!window.confirm('导入将覆盖当前全部数据，继续？')) return;
        db = normalizeDb(obj);
        saveDb();
        selectedStudentId = null;
        renderTeacher();
        toast('已导入备份');
      } catch (err) {
        toast('备份文件解析失败');
      }
    };
    reader.readAsText(file);
  }

  // ---------------- modals ----------------
  function openStudentModal(mode, id) {
    const title = $('studentModalTitle');
    const nameInput = $('studentNameInput');
    const pwInput = $('studentPwInput');
    title.textContent = mode === 'edit' ? '编辑学生' : '新建学生';
    nameInput.value = '';
    pwInput.value = '';
    if (mode === 'edit') {
      const s = findStudent(id);
      if (s) nameInput.value = s.name;
    }
    $('studentModal').dataset.mode = mode;
    $('studentModal').dataset.studentId = id || '';
    $('studentModal').hidden = false;
    nameInput.focus();
  }

  function saveStudentModal() {
    const mode = $('studentModal').dataset.mode;
    const id = $('studentModal').dataset.studentId;
    const name = $('studentNameInput').value.trim();
    const pw = $('studentPwInput').value.trim();
    if (!name) {
      toast('请输入姓名');
      return;
    }
    if (mode === 'add') {
      if (pw.length < 4) {
        toast('学生密码至少 4 位');
        return;
      }
      if (db.students.some(function (s) { return s.name.toLowerCase() === name.toLowerCase(); })) {
        toast('该姓名已存在');
        return;
      }
      const salt = makeSalt();
      db.students.push({
        id: uid('stu'),
        name: name,
        createdAt: Date.now(),
        password: { salt: salt, hash: hashPassword(pw, salt) },
        materials: [],
        submissions: []
      });
      saveDb();
      toast('已创建学生账号');
    } else {
      const s = findStudent(id);
      if (!s) return;
      s.name = name;
      if (pw.length >= 4) {
        const salt = makeSalt();
        s.password = { salt: salt, hash: hashPassword(pw, salt) };
      }
      saveDb();
      toast('已保存学生信息');
    }
    $('studentModal').hidden = true;
    renderTeacher();
  }

  function openPasswordModal() {
    $('currentPwInput').value = '';
    $('newPwInput').value = '';
    $('newPw2Input').value = '';
    hideError($('passwordError'));
    $('passwordModal').hidden = false;
  }

  function savePasswordModal() {
    const current = $('currentPwInput').value;
    const next = $('newPwInput').value;
    const next2 = $('newPw2Input').value;
    if (!db.teacher || hashPassword(current, db.teacher.salt) !== db.teacher.hash) {
      showError($('passwordError'), '当前密码不正确');
      return;
    }
    if (next.length < 4) {
      showError($('passwordError'), '新密码至少 4 位');
      return;
    }
    if (next !== next2) {
      showError($('passwordError'), '两次输入不一致');
      return;
    }
    const salt = makeSalt();
    db.teacher = { salt: salt, hash: hashPassword(next, salt) };
    saveDb();
    $('passwordModal').hidden = true;
    toast('教师密码已更新');
  }

  // ---------------- canvas ----------------
  const canvas = $('townCanvas');
  const ctx = canvas.getContext('2d');
  const camera = { scale: 1, panX: 0, panY: 0, w: 0, h: 0 };
  let town = { materials: [], landmarks: [], count: 0, rank: RANKS[0] };
  let clustersCache = [];
  const TEXTURES = { brick: null, glass: null, gold: null, roof: null, grass: null };
  let textureAssetsReady = true;
  let texturesLoading = false;
  let drag = null;
  let pan = null;
  let raf = 0;
  canvas.style.userSelect = 'none';

  function resizeCanvas() {
    const parent = canvas.parentElement;
    const rect = parent.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    camera.w = rect.width;
    camera.h = rect.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fitCamera();
    render();
  }

  function fitCamera() {
    const minX = -(ROWS - 1) * TILE_W / 2;
    const maxX = (COLS - 1) * TILE_W / 2;
    const maxY = (COLS + ROWS - 2) * TILE_H / 2 + MAX_H * LIFT + BODY_H + 30;
    const spanX = (maxX - minX) + TILE_W;
    const spanY = maxY + TILE_H;
    const s = clamp(Math.min(camera.w / spanX, camera.h / spanY), 0.5, 1.2);
    camera.scale = s;
    camera.panX = camera.w / 2 - (minX + maxX) / 2 * s;
    camera.panY = camera.h / 2 - maxY / 2 * s - 10;
  }

  function tileToScreen(x, y, z) {
    const tw = TILE_W * camera.scale;
    const th = TILE_H * camera.scale;
    return {
      x: camera.panX + (x - y) * tw / 2,
      y: camera.panY + (x + y) * th / 2 - z * LIFT * camera.scale
    };
  }

  function screenToTile(px, py) {
    const tw = TILE_W * camera.scale;
    const th = TILE_H * camera.scale;
    const gx = (px - camera.panX) / (tw / 2);
    const gy = (py - camera.panY) / (th / 2);
    return { x: Math.round((gx + gy) / 2), y: Math.round((gy - gx) / 2) };
  }

  function landmarksFor(student) {
    const occ = new Set(student.materials.map(function (m) { return m.x + ',' + m.y; }));
    const list = [];
    const count = student.materials.length;
    RANKS.forEach(function (rank) {
      if (!rank.landmark || count < rank.min) return;
      const pos = findLandmarkSpot(occ, rank.landmark.preferred);
      if (!pos) return;
      occ.add(pos.x + ',' + pos.y);
      list.push({ kind: rank.landmark.kind, name: rank.landmark.name, x: pos.x, y: pos.y });
    });
    return list;
  }

  function findLandmarkSpot(occ, pref) {
    const candidates = [pref];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) candidates.push([x, y]);
    }
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (!occ.has(c[0] + ',' + c[1])) return { x: c[0], y: c[1] };
    }
    return null;
  }

  function townObjects() {
    const items = [];
    town.materials.forEach(function (m) {
      items.push({ type: 'material', z: m.z, x: m.x, y: m.y, mat: m });
    });
    town.landmarks.forEach(function (lm) {
      items.push({ type: 'landmark', z: 0, x: lm.x, y: lm.y, lm: lm });
    });
    items.sort(function (a, b) {
      const da = a.x + a.y;
      const db = b.x + b.y;
      if (da !== db) return da - db;
      if (a.x !== b.x) return a.x - b.x;
      return a.z - b.z;
    });
    return items;
  }

  function render() {
    if (!camera.w || !camera.h) return;
    ctx.clearRect(0, 0, camera.w, camera.h);
    drawSky();
    drawGround();
    clustersCache = buildClusters(town.materials);
    const items = [];
    clustersCache.forEach(function (c) {
      items.push({ type: 'cluster', depth: c.minDepth, cluster: c });
    });
    town.landmarks.forEach(function (lm) {
      items.push({ type: 'landmark', depth: lm.x + lm.y, lm: lm });
    });
    items.sort(function (a, b) { return a.depth - b.depth; });
    items.forEach(function (item) {
      if (item.type === 'cluster') drawClusterBuilding(item.cluster);
      else drawLandmark(item.lm);
    });
    if (drag && drag.ghost) {
      drawMaterial({ id: drag.id, kind: drag.kind, word: drag.word, meaning: drag.meaning, pairA: drag.pairA, pairB: drag.pairB, note: drag.note, x: drag.ghost.x, y: drag.ghost.y, z: drag.ghost.z }, { alpha: 0.55 });
    }
  }

  function buildClusters(materials) {
    const tileMap = new Map();
    materials.forEach(function (m) {
      const k = m.x + ',' + m.y;
      if (!tileMap.has(k)) tileMap.set(k, { x: m.x, y: m.y, mats: [] });
      tileMap.get(k).mats.push(m);
    });
    const visited = new Set();
    const clusters = [];
    tileMap.forEach(function (tile) {
      const key = tile.x + ',' + tile.y;
      if (visited.has(key)) return;
      const cluster = {
        tiles: [],
        kinds: { new: 0, review: 0, confuse: 0 },
        count: 0,
        maxH: 1,
        minDepth: tile.x + tile.y,
        minX: tile.x,
        minY: tile.y,
        maxX: tile.x,
        maxY: tile.y
      };
      const stack = [tile];
      visited.add(key);
      while (stack.length) {
        const t = stack.pop();
        cluster.tiles.push(t);
        cluster.count += t.mats.length;
        cluster.minDepth = Math.min(cluster.minDepth, t.x + t.y);
        cluster.minX = Math.min(cluster.minX, t.x);
        cluster.minY = Math.min(cluster.minY, t.y);
        cluster.maxX = Math.max(cluster.maxX, t.x);
        cluster.maxY = Math.max(cluster.maxY, t.y);
        t.mats.forEach(function (m) {
          cluster.kinds[m.kind] = (cluster.kinds[m.kind] || 0) + 1;
          cluster.maxH = Math.max(cluster.maxH, m.z + 1);
        });
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            if (dx === 0 && dy === 0) continue;
            const nk = (t.x + dx) + ',' + (t.y + dy);
            if (visited.has(nk)) continue;
            const nt = tileMap.get(nk);
            if (nt) {
              visited.add(nk);
              stack.push(nt);
            }
          }
        }
      }
      clusters.push(cluster);
    });
    return clusters;
  }

  function dominantKind(kinds) {
    let best = 'new';
    let n = 0;
    ['new', 'review', 'confuse'].forEach(function (k) {
      if ((kinds[k] || 0) > n) {
        n = kinds[k];
        best = k;
      }
    });
    return best;
  }

  function drawClusterBuilding(cluster) {
    const tw = TILE_W * camera.scale;
    const th = TILE_H * camera.scale;
    const bodyH = BODY_H * camera.scale;
    const lift = LIFT * camera.scale;
    const H = cluster.maxH;
    const kind = dominantKind(cluster.kinds);
    const textureKey = kind === 'review' ? 'glass' : kind === 'confuse' ? 'gold' : 'brick';
    const pal = BUILDING_PALETTES[kind];
    const tiles = cluster.tiles.slice().sort(function (a, b) {
      const d = (a.x + a.y) - (b.x + b.y);
      return d !== 0 ? d : a.x - b.x;
    });

    tiles.forEach(function (t) {
      const p0 = tileToScreen(t.x, t.y, 0);
      ctx.fillStyle = 'rgba(22,45,34,0.16)';
      ctx.beginPath();
      ctx.ellipse(p0.x + 2, p0.y + th * 0.3, tw * 0.8, th * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    tiles.forEach(function (t) {
      const p = tileToScreen(t.x, t.y, 0);
      const sx = p.x;
      const gy = p.y;
      const topY = gy - (H - 1) * lift;

      const textureOn = !!TEXTURES[textureKey];
      const texOx = Math.floor(tileHash(t.x * 13 + 5, t.y * 7 + 11) * 512);
      const texOy = Math.floor(tileHash(t.x * 3 + 17, t.y * 5 + 29) * 512);
      if (textureOn) {
        drawTexturedQuad(TEXTURES[textureKey], sx - tw / 2, topY, sx, topY + th / 2, sx, gy + th / 2 + bodyH, sx - tw / 2, gy + bodyH, texOx, texOy);
        ctx.fillStyle = 'rgba(26, 22, 20, 0.28)';
        ctx.beginPath();
        ctx.moveTo(sx - tw / 2, topY);
        ctx.lineTo(sx, topY + th / 2);
        ctx.lineTo(sx, gy + th / 2 + bodyH);
        ctx.lineTo(sx - tw / 2, gy + bodyH);
        ctx.closePath();
        ctx.fill();
        drawTexturedQuad(TEXTURES[textureKey], sx, topY + th / 2, sx + tw / 2, topY, sx + tw / 2, gy + bodyH, sx, gy + th / 2 + bodyH, texOx, texOy);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.beginPath();
        ctx.moveTo(sx, topY + th / 2);
        ctx.lineTo(sx + tw / 2, topY);
        ctx.lineTo(sx + tw / 2, gy + bodyH);
        ctx.lineTo(sx, gy + th / 2 + bodyH);
        ctx.closePath();
        ctx.fill();
        if (textureKey !== 'glass') {
          drawFaceWindows(sx - tw / 2, topY, sx, topY + th / 2, tw, th, lift, pal, H);
          drawFaceWindows(sx, topY + th / 2, sx + tw / 2, topY, tw, th, lift, pal, H);
        }
      } else {
        const gL = ctx.createLinearGradient(sx - tw / 2, topY, sx, gy + th / 2 + bodyH);
        gL.addColorStop(0, pal.wallLeft);
        gL.addColorStop(1, pal.wallLeftDark);
        ctx.fillStyle = gL;
        ctx.beginPath();
        ctx.moveTo(sx - tw / 2, topY);
        ctx.lineTo(sx, topY + th / 2);
        ctx.lineTo(sx, gy + th / 2 + bodyH);
        ctx.lineTo(sx - tw / 2, gy + bodyH);
        ctx.closePath();
        ctx.fill();

        const gR = ctx.createLinearGradient(sx, topY, sx + tw / 2, gy + th / 2 + bodyH);
        gR.addColorStop(0, pal.wallRight);
        gR.addColorStop(1, pal.wallLeftDark);
        ctx.fillStyle = gR;
        ctx.beginPath();
        ctx.moveTo(sx, topY + th / 2);
        ctx.lineTo(sx + tw / 2, topY);
        ctx.lineTo(sx + tw / 2, gy + bodyH);
        ctx.lineTo(sx, gy + th / 2 + bodyH);
        ctx.closePath();
        ctx.fill();

        drawFaceWindows(sx - tw / 2, topY, sx, topY + th / 2, tw, th, lift, pal, H);
        drawFaceWindows(sx, topY + th / 2, sx + tw / 2, topY, tw, th, lift, pal, H);
      }

      if (t.x === cluster.minX && t.y === cluster.minY) {
        drawEntrance(sx, gy, tw, th, bodyH);
      }

      const tp = tileToScreen(t.x, t.y, H - 1);
      if (TEXTURES.roof) {
        drawTexturedQuad(
          TEXTURES.roof,
          tp.x - tw / 2, tp.y,
          tp.x, tp.y - th / 2,
          tp.x + tw / 2, tp.y,
          tp.x, tp.y + th / 2,
          Math.floor(tileHash(t.x * 7 + 3, t.y * 11 + 5) * 512),
          Math.floor(tileHash(t.x * 5 + 9, t.y * 3 + 21) * 512)
        );
        ctx.fillStyle = 'rgba(24, 32, 40, 0.2)';
        diamond(tp.x, tp.y, tw, th);
        ctx.fill();
      } else {
        const gTop = ctx.createLinearGradient(tp.x - tw / 2, tp.y - th / 2, tp.x + tw / 2, tp.y + th / 2);
        gTop.addColorStop(0, pal.roofLight);
        gTop.addColorStop(1, pal.roof);
        ctx.fillStyle = gTop;
        diamond(tp.x, tp.y, tw, th);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(30,36,44,0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    tiles.slice(0, Math.min(3, tiles.length)).forEach(function (t, idx) {
      const tp = tileToScreen(t.x, t.y, H - 1);
      if (tileHash(t.x + idx * 7, t.y + idx * 3) > 0.4) drawRoofUnit(tp, tw, th);
    });

    if (cluster.kinds.confuse) {
      ctx.strokeStyle = 'rgba(244,199,92,0.9)';
      ctx.lineWidth = Math.max(1, 1.5 * camera.scale);
      tiles.forEach(function (t) {
        const tp = tileToScreen(t.x, t.y, H - 1);
        ctx.beginPath();
        ctx.moveTo(tp.x - tw / 2, tp.y);
        ctx.lineTo(tp.x, tp.y - th / 2);
        ctx.lineTo(tp.x + tw / 2, tp.y);
        ctx.stroke();
      });
    }

    if (drag && cluster.tiles.some(function (t) {
      return t.mats.some(function (m) { return m.id === drag.id; });
    })) {
      tiles.forEach(function (t) {
        const tp = tileToScreen(t.x, t.y, H - 1);
        ctx.strokeStyle = 'rgba(255,214,102,0.9)';
        ctx.lineWidth = 2;
        diamond(tp.x, tp.y, tw + 6 * camera.scale, th + 6 * camera.scale);
        ctx.stroke();
      });
    }
  }

  function drawFaceWindows(ax, ay, bx, by, tw, th, lift, pal, H) {
    const winH = Math.max(3, Math.min(th * 0.28, lift * 0.62));
    const startU = 0.22;
    const widthU = 0.24;
    for (let f = 0; f < H; f++) {
      const yOff = f * lift + lift * 0.16;
      const x0 = ax + (bx - ax) * startU;
      const y0 = ay + (by - ay) * startU + yOff;
      const x1 = ax + (bx - ax) * (startU + widthU);
      const y1 = ay + (by - ay) * (startU + widthU) + yOff;
      ctx.fillStyle = pal.window;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x1, y1 + winH);
      ctx.lineTo(x0, y0 + winH);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.frame;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawEntrance(sx, gy, tw, th, bodyH) {
    const dx = tw * 0.32;
    const dy = th * 0.16;
    ctx.fillStyle = '#2a211c';
    ctx.beginPath();
    ctx.moveTo(sx - tw / 2 + dx * 0.32, gy + bodyH - th * 0.3);
    ctx.lineTo(sx - tw / 2 + dx * 0.68, gy + bodyH - th * 0.3 + dy * 0.36);
    ctx.lineTo(sx - tw / 2 + dx * 0.68, gy + bodyH - dy * 0.1);
    ctx.lineTo(sx - tw / 2 + dx * 0.32, gy + bodyH - dy * 0.1 - dy * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4c75c';
    ctx.beginPath();
    ctx.arc(sx - tw / 2 + dx * 0.56, gy + bodyH - dy * 0.28, Math.max(1.2, 1.6 * camera.scale), 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRoofUnit(tp, tw, th) {
    const w = tw * 0.22;
    const h = th * 0.14;
    ctx.fillStyle = '#6f7a86';
    ctx.fillRect(tp.x + tw * 0.12, tp.y - th * 0.18, w, h);
    ctx.fillStyle = '#59636e';
    ctx.fillRect(tp.x + tw * 0.12, tp.y - th * 0.24, w * 0.5, th * 0.08);
  }

  function loadAllTextures() {
    if (texturesLoading || !textureAssetsReady) return;
    texturesLoading = true;
    loadTexture('brick', 'assets/facade-brick.png');
    loadTexture('glass', 'assets/facade-glass.png');
    loadTexture('gold', 'assets/facade-gold.png');
    loadTexture('roof', 'assets/roof.png');
    loadTexture('grass', 'assets/ground-grass.png');
  }

  function loadTexture(key, src) {
    const img = new Image();
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      img.crossOrigin = 'anonymous';
    }
    img.onload = function () {
      TEXTURES[key] = img;
      if (session && session.role === 'student') renderStudentSide();
      if (!$('loginView').hidden) requestAnimationFrame(drawLoginTown);
    };
    img.onerror = function () {
      TEXTURES[key] = null;
    };
    img.src = src;
  }

  function drawTexturedQuad(img, x0, y0, x1, y1, x2, y2, x3, y3, ox, oy) {
    if (!img || !img.width || img.width < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.clip();
    const w = img.width;
    const h = img.height;
    const cw = Math.min(w, h);
    const cx = Math.min(Math.max(0, w - cw), Math.round(ox || 0));
    const cy = Math.min(Math.max(0, h - cw), Math.round(oy || 0));
    ctx.setTransform((x1 - x0) / w, (y1 - y0) / w, (x3 - x0) / h, (y3 - y0) / h, x0, y0);
    ctx.drawImage(img, cx, cy, cw, cw, 0, 0, w, h);
    ctx.restore();
  }

  function tileHash(x, y) {
    let h = (x * 73856093) ^ (y * 19349663);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, camera.h);
    g.addColorStop(0, '#8fc3de');
    g.addColorStop(0.42, '#c9e5d8');
    g.addColorStop(0.72, '#eef0cf');
    g.addColorStop(1, '#aecb94');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, camera.w, camera.h);
    const hz = ctx.createLinearGradient(0, camera.h * 0.55, 0, camera.h);
    hz.addColorStop(0, 'rgba(255,255,255,0)');
    hz.addColorStop(1, 'rgba(255,250,225,0.28)');
    ctx.fillStyle = hz;
    ctx.fillRect(0, camera.h * 0.55, camera.w, camera.h * 0.45);
  }

  function drawGround() {
    const tw = TILE_W * camera.scale;
    const th = TILE_H * camera.scale;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const p = tileToScreen(x, y, 0);
        const road = x === 8 || y === 5;
        const h1 = tileHash(x, y);
        const h2 = tileHash(x + 31, y + 7);
        if (road) {
          ctx.fillStyle = h1 > 0.5 ? '#aab2c0' : '#a4acba';
          diamond(p.x, p.y, tw, th);
          ctx.fill();
          ctx.strokeStyle = 'rgba(90, 100, 118, 0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
          diamond(p.x, p.y, tw * 0.3, th * 0.26);
          ctx.fill();
          if (h2 > 0.55) {
            ctx.fillStyle = 'rgba(70, 80, 98, 0.28)';
            diamond(p.x + tw * 0.18, p.y + th * 0.08, tw * 0.1, th * 0.08);
            ctx.fill();
          }
        } else {
          if (TEXTURES.grass) {
            drawTexturedQuad(
              TEXTURES.grass,
              p.x - tw / 2, p.y,
              p.x, p.y - th / 2,
              p.x + tw / 2, p.y,
              p.x, p.y + th / 2,
              Math.floor(tileHash(x * 5 + 1, y * 9 + 3) * 512),
              Math.floor(tileHash(x * 11 + 7, y * 3 + 13) * 512)
            );
            ctx.fillStyle = 'rgba(24, 58, 34, 0.10)';
            diamond(p.x, p.y, tw, th);
            ctx.fill();
          } else {
            ctx.fillStyle = h1 > 0.5 ? '#8cbd70' : '#86b76b';
            diamond(p.x, p.y, tw, th);
            ctx.fill();
          }
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
          const sx1 = p.x - tw * 0.18 + h1 * tw * 0.34;
          const sy1 = p.y - th * 0.06 + h2 * th * 0.24;
          diamond(sx1, sy1, tw * 0.16, th * 0.12);
          ctx.fill();
          ctx.fillStyle = 'rgba(48, 92, 42, 0.1)';
          const sx2 = p.x + tw * 0.1 - h2 * tw * 0.3;
          const sy2 = p.y + th * 0.04 + h1 * th * 0.18;
          diamond(sx2, sy2, tw * 0.18, th * 0.12);
          ctx.fill();
        }
      }
    }
  }

  function diamond(cx, cy, w, h) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h / 2);
    ctx.lineTo(cx + w / 2, cy);
    ctx.lineTo(cx, cy + h / 2);
    ctx.lineTo(cx - w / 2, cy);
    ctx.closePath();
  }

  function drawMaterial(m, opts) {
    const p = tileToScreen(m.x, m.y, m.z);
    const tw = TILE_W * camera.scale;
    const th = TILE_H * camera.scale;
    const bodyH = BODY_H * camera.scale;
    const pal = KIND_PALETTE[m.kind] || KIND_PALETTE.new;
    const alpha = opts && opts.alpha != null ? opts.alpha : 1;
    ctx.globalAlpha = alpha;

    const p0 = tileToScreen(m.x, m.y, 0);
    ctx.fillStyle = 'rgba(22, 45, 34, 0.16)';
    ctx.beginPath();
    ctx.ellipse(p0.x + 2 * camera.scale, p0.y + th * 0.3, tw * 0.74, th * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    const gL = ctx.createLinearGradient(p.x - tw / 2, p.y, p.x, p.y + th / 2 + bodyH);
    gL.addColorStop(0, pal.left);
    gL.addColorStop(1, pal.leftDeep);
    ctx.fillStyle = gL;
    ctx.beginPath();
    ctx.moveTo(p.x - tw / 2, p.y);
    ctx.lineTo(p.x, p.y + th / 2);
    ctx.lineTo(p.x, p.y + th / 2 + bodyH);
    ctx.lineTo(p.x - tw / 2, p.y + bodyH);
    ctx.closePath();
    ctx.fill();

    const gR = ctx.createLinearGradient(p.x, p.y, p.x + tw / 2, p.y + th / 2 + bodyH);
    gR.addColorStop(0, pal.right);
    gR.addColorStop(1, pal.leftDeep);
    ctx.fillStyle = gR;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + th / 2);
    ctx.lineTo(p.x + tw / 2, p.y);
    ctx.lineTo(p.x + tw / 2, p.y + bodyH);
    ctx.lineTo(p.x, p.y + th / 2 + bodyH);
    ctx.closePath();
    ctx.fill();

    const gT = ctx.createLinearGradient(p.x - tw / 2, p.y - th / 2, p.x + tw / 2, p.y + th / 2);
    gT.addColorStop(0, pal.top);
    gT.addColorStop(1, pal.topDeep);
    ctx.fillStyle = gT;
    diamond(p.x, p.y, tw, th);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 36, 44, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (m.kind === 'new') {
      ctx.strokeStyle = 'rgba(120, 55, 35, 0.32)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 3; i++) {
        const fy = p.y - th * 0.5 + i * th * 0.34;
        ctx.beginPath();
        ctx.moveTo(p.x - tw * (0.5 - i * 0.14), fy + (i === 1 ? th * 0.18 : th * 0.02));
        ctx.lineTo(p.x + tw * (0.5 - i * 0.14), fy - (i === 1 ? th * 0.02 : th * 0.18));
        ctx.stroke();
      }
    } else if (m.kind === 'review') {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = Math.max(1, 1.6 * camera.scale);
      ctx.beginPath();
      ctx.moveTo(p.x - tw * 0.22, p.y - th * 0.14);
      ctx.lineTo(p.x - tw * 0.08, p.y - th * 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p.x + tw * 0.08, p.y + th * 0.02);
      ctx.lineTo(p.x + tw * 0.22, p.y - th * 0.14);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = Math.max(1, 1.8 * camera.scale);
      ctx.beginPath();
      ctx.moveTo(p.x - tw * 0.2, p.y - th * 0.18);
      ctx.lineTo(p.x + tw * 0.2, p.y + th * 0.14);
      ctx.stroke();
    }

    if (camera.scale >= 0.6) {
      const label = m.kind === 'confuse' ? (m.pairA + '↔' + m.pairB) : m.word;
      if (label) drawLabel(label, p, tw, pal.label);
    }
    ctx.globalAlpha = 1;

    if (drag && drag.id === m.id) {
      ctx.strokeStyle = 'rgba(255, 214, 102, 0.9)';
      ctx.lineWidth = 2;
      diamond(p.x, p.y, tw + 6 * camera.scale, th + 6 * camera.scale);
      ctx.stroke();
    }
  }

  function drawLabel(text, p, tw, color) {
    let size = Math.max(9, Math.round(11 * camera.scale));
    ctx.font = '700 ' + size + 'px "Microsoft YaHei", "Segoe UI", sans-serif';
    ctx.fillStyle = color || '#20303a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let t = String(text || '');
    const maxW = tw * 0.82;
    while (ctx.measureText(t).width > maxW && t.length > 1) t = t.slice(0, -1);
    if (t !== String(text || '')) t += '…';
    ctx.shadowColor = 'rgba(20, 30, 40, 0.45)';
    ctx.shadowBlur = 2 * camera.scale;
    ctx.shadowOffsetY = 1 * camera.scale;
    ctx.fillText(t, p.x, p.y + size * 0.25);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }

  function drawLandmark(lm) {
    const p = tileToScreen(lm.x, lm.y, 0);
    const tw = TILE_W * camera.scale;
    const th = TILE_H * camera.scale;
    const s = camera.scale;

    ctx.fillStyle = 'rgba(22, 45, 34, 0.15)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2 * s, p.y + th * 0.32, tw * 0.85, th * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();

    if (lm.kind === 'park') {
      const g = ctx.createLinearGradient(p.x - tw / 2, p.y - th / 2, p.x + tw / 2, p.y + th / 2);
      g.addColorStop(0, '#74b05d');
      g.addColorStop(1, '#5d944b');
      ctx.fillStyle = g;
      diamond(p.x, p.y, tw * 0.98, th * 0.98);
      ctx.fill();
      const pond = ctx.createLinearGradient(p.x - tw * 0.2, p.y - th * 0.1, p.x, p.y + th * 0.25);
      pond.addColorStop(0, '#a9dcea');
      pond.addColorStop(1, '#6fb3cc');
      ctx.fillStyle = pond;
      ctx.beginPath();
      ctx.ellipse(p.x - tw * 0.16, p.y + th * 0.06, tw * 0.28, th * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(p.x - tw * 0.2, p.y + th * 0.02, tw * 0.16, th * 0.1, -0.5, 0, Math.PI * 1.2);
      ctx.stroke();
      drawTree(p.x - tw * 0.32, p.y - th * 0.02, s);
      drawTree(p.x + tw * 0.3, p.y + th * 0.04, s * 1.1);
      ctx.fillStyle = '#8a6238';
      ctx.fillRect(p.x + tw * 0.02, p.y + th * 0.08, tw * 0.3, th * 0.05);
      ctx.fillRect(p.x + tw * 0.08, p.y - th * 0.05, tw * 0.04, th * 0.16);
    } else if (lm.kind === 'school') {
      const g = ctx.createLinearGradient(p.x - tw / 2, p.y - th, p.x + tw / 2, p.y + th);
      g.addColorStop(0, '#efcf8d');
      g.addColorStop(1, '#d8a95f');
      ctx.fillStyle = g;
      ctx.fillRect(p.x - tw * 0.36, p.y - th * 0.54, tw * 0.72, th * 0.72);
      ctx.fillStyle = '#b7793f';
      ctx.beginPath();
      ctx.moveTo(p.x - tw * 0.42, p.y - th * 0.54);
      ctx.lineTo(p.x, p.y - th * 0.98);
      ctx.lineTo(p.x + tw * 0.42, p.y - th * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9e6ef';
      for (let wx = 0; wx < 3; wx++) {
        for (let wy = 0; wy < 2; wy++) {
          ctx.fillRect(p.x - tw * 0.24 + wx * tw * 0.18, p.y - th * 0.4 + wy * th * 0.24, tw * 0.1, th * 0.12);
        }
      }
      ctx.fillStyle = '#7d4a2b';
      ctx.fillRect(p.x - tw * 0.08, p.y - th * 0.02, tw * 0.16, th * 0.22);
      ctx.strokeStyle = '#5e5141';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(p.x + tw * 0.26, p.y - th * 0.46);
      ctx.lineTo(p.x + tw * 0.26, p.y - th * 1.16);
      ctx.stroke();
      ctx.fillStyle = '#e2685b';
      ctx.beginPath();
      ctx.moveTo(p.x + tw * 0.26, p.y - th * 1.16);
      ctx.lineTo(p.x + tw * 0.4, p.y - th * 1.07);
      ctx.lineTo(p.x + tw * 0.26, p.y - th * 0.98);
      ctx.closePath();
      ctx.fill();
    } else if (lm.kind === 'library') {
      const g = ctx.createLinearGradient(p.x - tw / 2, p.y - th, p.x + tw / 2, p.y + th);
      g.addColorStop(0, '#a9cbe4');
      g.addColorStop(1, '#7fa6c8');
      ctx.fillStyle = g;
      ctx.fillRect(p.x - tw * 0.36, p.y - th * 0.52, tw * 0.72, th * 0.68);
      ctx.fillStyle = '#5f88ad';
      ctx.fillRect(p.x - tw * 0.36, p.y - th * 0.52, tw * 0.72, th * 0.12);
      ctx.fillStyle = '#dceef5';
      ctx.fillRect(p.x - tw * 0.26, p.y - th * 0.32, tw * 0.52, th * 0.3);
      ctx.strokeStyle = '#8aa9bd';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(p.x - tw * 0.26 + (i + 0.5) * tw * 0.13, p.y - th * 0.32);
        ctx.lineTo(p.x - tw * 0.26 + (i + 0.5) * tw * 0.13, p.y - th * 0.02);
        ctx.stroke();
      }
      ctx.fillStyle = '#9a6f3e';
      ctx.fillRect(p.x - tw * 0.07, p.y - th * 0.02, tw * 0.14, th * 0.2);
    } else if (lm.kind === 'tower') {
      const gb = ctx.createLinearGradient(p.x - tw / 2, p.y - th / 2, p.x + tw / 2, p.y + th / 2);
      gb.addColorStop(0, '#8b94a1');
      gb.addColorStop(1, '#6a7380');
      ctx.fillStyle = gb;
      ctx.fillRect(p.x - tw * 0.3, p.y - th * 0.2, tw * 0.6, th * 0.42);
      const gt = ctx.createLinearGradient(p.x - tw * 0.1, p.y - th * 1.4, p.x + tw * 0.1, p.y);
      gt.addColorStop(0, '#98a1ad');
      gt.addColorStop(1, '#5d6672');
      ctx.fillStyle = gt;
      ctx.fillRect(p.x - tw * 0.09, p.y - th * 0.22, tw * 0.18, th * 1.56);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 5; i++) {
        const ly = p.y - th * 0.2 - i * th * 0.26;
        ctx.beginPath();
        ctx.moveTo(p.x - tw * 0.09, ly);
        ctx.lineTo(p.x + tw * 0.09, ly + th * 0.13);
        ctx.moveTo(p.x + tw * 0.09, ly);
        ctx.lineTo(p.x - tw * 0.09, ly + th * 0.13);
        ctx.stroke();
      }
      ctx.fillStyle = '#b8c0cb';
      ctx.fillRect(p.x - tw * 0.36, p.y - th * 0.92, tw * 0.72, th * 0.12);
      ctx.fillRect(p.x - tw * 0.28, p.y - th * 1.18, tw * 0.56, th * 0.1);
      ctx.fillStyle = '#e2685b';
      ctx.beginPath();
      ctx.arc(p.x, p.y - th * 1.28, 3.4 * s + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTree(x, y, s) {
    ctx.fillStyle = '#6d4a28';
    ctx.fillRect(x - 1.8 * s, y, 3.6 * s, 9 * s);
    const g1 = ctx.createLinearGradient(x - 12 * s, y - 26 * s, x + 12 * s, y);
    g1.addColorStop(0, '#67a954');
    g1.addColorStop(1, '#4c8c41');
    ctx.fillStyle = g1;
    ctx.beginPath();
    ctx.moveTo(x, y - 26 * s);
    ctx.lineTo(x + 11 * s, y);
    ctx.lineTo(x - 11 * s, y);
    ctx.closePath();
    ctx.fill();
    const g2 = ctx.createLinearGradient(x - 9 * s, y - 36 * s, x + 9 * s, y - 8 * s);
    g2.addColorStop(0, '#7ec066');
    g2.addColorStop(1, '#5a9e4b');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.moveTo(x, y - 36 * s);
    ctx.lineTo(x + 8 * s, y - 8 * s);
    ctx.lineTo(x - 8 * s, y - 8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(x - 2 * s, y - 34 * s);
    ctx.lineTo(x + 2 * s, y - 34 * s);
    ctx.lineTo(x + 4 * s, y - 26 * s);
    ctx.lineTo(x - 4 * s, y - 26 * s);
    ctx.closePath();
    ctx.fill();
  }

  function drawLoginTown() {
    const c = $('loginTown');
    if (!c || !c.getContext) return;
    const lctx = c.getContext('2d');
    const W = c.width;
    const H = c.height;
    const sky = lctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#93c6e0');
    sky.addColorStop(0.55, '#d3e8cf');
    sky.addColorStop(1, '#aecb94');
    lctx.fillStyle = sky;
    lctx.fillRect(0, 0, W, H);

    const tw = 56;
    const th = 28;
    const ox = W * 0.5;
    const oy = H * 0.74;
    function diamondPath(c, cx, cy, w, h) {
      c.beginPath();
      c.moveTo(cx, cy - h / 2);
      c.lineTo(cx + w / 2, cy);
      c.lineTo(cx, cy + h / 2);
      c.lineTo(cx - w / 2, cy);
      c.closePath();
    }
    function drawBlock(item) {
      const pal = BUILDING_PALETTES[item.kind] || BUILDING_PALETTES.new;
      const sx = ox + (item.x - item.y) * tw / 2;
      const sy = oy + (item.x + item.y) * th / 2;
      const H = Math.max(1, item.z || 1);
      const lift2 = 22;
      const bodyH = 14;
      const topY = sy - (H - 1) * lift2;
      lctx.fillStyle = 'rgba(22,45,34,0.16)';
      lctx.beginPath();
      lctx.ellipse(sx, sy + th * 0.36, tw * 0.76, th * 0.42, 0, 0, Math.PI * 2);
      lctx.fill();
      lctx.fillStyle = pal.wallLeftDark;
      lctx.beginPath();
      lctx.moveTo(sx - tw / 2, topY);
      lctx.lineTo(sx, topY + th / 2);
      lctx.lineTo(sx, sy + th / 2 + bodyH);
      lctx.lineTo(sx - tw / 2, sy + bodyH);
      lctx.closePath();
      lctx.fill();
      lctx.fillStyle = pal.wallRight;
      lctx.beginPath();
      lctx.moveTo(sx, topY + th / 2);
      lctx.lineTo(sx + tw / 2, topY);
      lctx.lineTo(sx + tw / 2, sy + bodyH);
      lctx.lineTo(sx, sy + th / 2 + bodyH);
      lctx.closePath();
      lctx.fill();
      lctx.fillStyle = pal.window;
      for (let f = 0; f < H; f++) {
        const wy = topY + th * 0.16 + f * lift2;
        const winH = Math.min(th * 0.24, 9);
        lctx.beginPath();
        lctx.moveTo(sx - tw * 0.32, wy);
        lctx.lineTo(sx - tw * 0.08, wy + th * 0.12);
        lctx.lineTo(sx - tw * 0.08, wy + winH + th * 0.12);
        lctx.lineTo(sx - tw * 0.32, wy + winH);
        lctx.closePath();
        lctx.fill();
      }
      const gTop = lctx.createLinearGradient(sx - tw / 2, topY - th / 2, sx + tw / 2, topY + th / 2);
      gTop.addColorStop(0, pal.roofLight);
      gTop.addColorStop(1, pal.roof);
      lctx.fillStyle = gTop;
      diamondPath(lctx, sx, topY, tw, th);
      lctx.fill();
      lctx.strokeStyle = 'rgba(30,36,44,0.3)';
      lctx.lineWidth = 1;
      lctx.stroke();
      lctx.font = '700 10px "Microsoft YaHei", "Segoe UI", sans-serif';
      lctx.fillStyle = '#ffffff';
      lctx.textAlign = 'center';
      lctx.textBaseline = 'middle';
      lctx.shadowColor = 'rgba(20,30,40,0.5)';
      lctx.shadowBlur = 3;
      lctx.fillText(item.label, sx, topY + 1);
      lctx.shadowColor = 'transparent';
      lctx.shadowBlur = 0;
    }
    function drawTree(px, py, s) {
      lctx.fillStyle = '#6d4a28';
      lctx.fillRect(px - 2 * s, py, 4 * s, 9 * s);
      lctx.fillStyle = '#5da34d';
      lctx.beginPath();
      lctx.moveTo(px, py - 30 * s);
      lctx.lineTo(px + 12 * s, py);
      lctx.lineTo(px - 12 * s, py);
      lctx.closePath();
      lctx.fill();
      lctx.fillStyle = '#79ba61';
      lctx.beginPath();
      lctx.moveTo(px, py - 40 * s);
      lctx.lineTo(px + 8 * s, py - 8 * s);
      lctx.lineTo(px - 8 * s, py - 8 * s);
      lctx.closePath();
      lctx.fill();
    }

    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 9; x++) {
        const sx = ox + (x - y) * tw / 2;
        const sy = oy + (x + y) * th / 2;
        const road = x === 4 || y === 3;
        lctx.fillStyle = road ? '#aab2c0' : (((x + y) % 2 === 0) ? '#8cbd70' : '#86b76b');
        diamondPath(lctx, sx, sy, tw, th);
        lctx.fill();
        lctx.strokeStyle = road ? 'rgba(90,100,118,0.4)' : 'rgba(255,255,255,0.12)';
        lctx.lineWidth = 1;
        lctx.stroke();
        if (road) {
          lctx.fillStyle = 'rgba(255,255,255,0.45)';
          diamondPath(lctx, sx, sy, tw * 0.28, th * 0.24);
          lctx.fill();
        }
      }
    }
    [
      { x: 1, y: 2, z: 0, kind: 'new', label: 'book' },
      { x: 3, y: 1, z: 0, kind: 'review', label: 'read' },
      { x: 5, y: 2, z: 0, kind: 'confuse', label: 'see↔sea' },
      { x: 2, y: 3, z: 1, kind: 'new', label: 'house' },
      { x: 6, y: 3, z: 1, kind: 'confuse', label: 'star' }
    ].forEach(drawBlock);
    drawTree(ox - 165, oy - 12, 1.05);
    drawTree(ox + 165, oy - 8, 0.9);
  }

  // ---------------- canvas interaction ----------------
  function hitTest(pt) {
    const tw = TILE_W * camera.scale;
    const th = TILE_H * camera.scale;
    for (let i = town.landmarks.length - 1; i >= 0; i--) {
      const lm = town.landmarks[i];
      const p = tileToScreen(lm.x, lm.y, 0);
      const dx = pt.x - p.x;
      const dy = pt.y - p.y;
      if (Math.abs(dx) / (tw / 2) + Math.abs(dy) / (th / 2) <= 1.15) {
        return { type: 'landmark', lm: lm };
      }
    }
    const base = screenToTile(pt.x, pt.y);
    for (let dx = -3; dx <= 3; dx++) {
      for (let dy = -3; dy <= 3; dy++) {
        const tx = base.x + dx;
        const ty = base.y + dy;
        if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) continue;
        const mats = town.materials.filter(function (m) {
          return m.x === tx && m.y === ty && m.status !== 'pending';
        });
        if (!mats.length) continue;
        const cluster = clustersCache.find(function (c) {
          return c.tiles.some(function (t) { return t.x === tx && t.y === ty; });
        });
        const H = cluster ? cluster.maxH : 1;
        const p = tileToScreen(tx, ty, 0);
        if (Math.abs(pt.x - p.x) > tw * 0.62) continue;
        const minY = p.y - th * 1.0 - (H - 1) * LIFT * camera.scale;
        const maxY = p.y + th * 0.5 + BODY_H * camera.scale + (H - 1) * LIFT * camera.scale;
        if (pt.y < minY || pt.y > maxY) continue;
        mats.sort(function (a, b) { return b.z - a.z; });
        return { type: 'material', mat: mats[0] };
      }
    }
    return null;
  }

  function clusterForMaterial(m) {
    return clustersCache.find(function (c) {
      return c.tiles.some(function (t) {
        return t.mats.some(function (x) { return x.id === m.id; });
      });
    }) || null;
  }

  function onPointerDown(e) {
    const pt = { x: e.offsetX, y: e.offsetY };
    const hit = hitTest(pt);
    if (hit && hit.type === 'material' && session && session.role === 'student') {
      const m = hit.mat;
      drag = {
        id: m.id,
        kind: m.kind,
        word: m.word,
        meaning: m.meaning,
        pairA: m.pairA,
        pairB: m.pairB,
        note: m.note,
        fromX: m.x,
        fromY: m.y,
        fromZ: m.z,
        grabDX: 0,
        grabDY: 0,
        ghost: null
      };
      const sp = tileToScreen(m.x, m.y, m.z);
      drag.grabDX = pt.x - sp.x;
      drag.grabDY = pt.y - sp.y;
      canvas.classList.add('dragging');
      hideTooltip();
      e.preventDefault();
      return;
    }
    pan = { startX: pt.x, startY: pt.y, panX: camera.panX, panY: camera.panY };
  }

  function onPointerMove(e) {
    const pt = { x: e.offsetX, y: e.offsetY };
    if (drag) {
      const tile = screenToTile(pt.x - drag.grabDX, pt.y - drag.grabDY);
      const target = findDrop(town.materials, drag.id, tile.x, tile.y);
      drag.ghost = target || { x: drag.fromX, y: drag.fromY, z: drag.fromZ };
      render();
    } else if (pan) {
      camera.panX = pan.panX + (pt.x - pan.startX);
      camera.panY = pan.panY + (pt.y - pan.startY);
      render();
    } else {
      updateHover(pt);
    }
  }

  function onPointerUp() {
    if (drag) {
      if (drag.ghost) {
        const m = town.materials.find(function (x) { return x.id === drag.id; });
        if (m && (m.x !== drag.ghost.x || m.y !== drag.ghost.y || m.z !== drag.ghost.z)) {
          m.x = drag.ghost.x;
          m.y = drag.ghost.y;
          m.z = drag.ghost.z;
          saveDb();
          renderStudentSide();
        }
      }
      drag = null;
      canvas.classList.remove('dragging');
      render();
      return;
    }
    pan = null;
  }

  function onWheel(e) {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const factor = Math.pow(1.0016, -e.deltaY);
    const ns = clamp(camera.scale * factor, 0.55, 1.8);
    camera.panX = px - (px - camera.panX) * (ns / camera.scale);
    camera.panY = py - (py - camera.panY) * (ns / camera.scale);
    camera.scale = ns;
    render();
  }

  function updateHover(pt) {
    const hit = hitTest(pt);
    const tooltip = $('townTooltip');
    if (!hit) {
      hideTooltip();
      return;
    }
    let html = '';
    if (hit.type === 'material') {
      const m = hit.mat;
      const cluster = clusterForMaterial(m);
      const detail = cluster ? cluster.count + ' 块材料 · ' + cluster.maxH + ' 层' : '1 块材料';
      html = '<b>' + escapeHtml(kindName(m.kind) + '建筑') + '</b><span>' + escapeHtml(detail) + '</span>';
    } else {
      html = '<b>' + escapeHtml(hit.lm.name) + '</b><span>地标</span>';
    }
    tooltip.innerHTML = html;
    tooltip.hidden = false;
    const rect = canvas.getBoundingClientRect();
    let tx = pt.x;
    let ty = pt.y - 8;
    tx = clamp(tx, 70, camera.w - 70);
    ty = clamp(ty, 60, camera.h - 20);
    tooltip.style.left = tx + 'px';
    tooltip.style.top = ty + 'px';
  }

  function hideTooltip() {
    $('townTooltip').hidden = true;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function stopCanvasLoop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function initTown(student) {
    town.materials = student.materials.filter(function (m) { return m.status !== 'pending'; });
    town.count = town.materials.length;
    town.rank = rankFor(town.count);
    town.landmarks = landmarksFor(student);
    resizeCanvas();
  }

  function renderStudentSide() {
    const student = session && session.role === 'student' ? findStudent(session.studentId) : null;
    if (!student) return;
    const approved = student.materials.filter(function (m) { return m.status !== 'pending'; });
    const counts = countsFor(student);
    const rank = rankFor(counts.total);
    $('studentViewName').textContent = student.name + ' 的小镇';
    $('studentViewRank').textContent = rank.name;
    $('stuStatNew').textContent = counts.n;
    $('stuStatReview').textContent = counts.r;
    $('stuStatConfuse').textContent = counts.c;
    $('stuStatPending').textContent = counts.pending;

    document.querySelectorAll('.side-tab').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-stab') === stuTab);
    });
    $('stabRecords').hidden = stuTab !== 'records';
    $('stabAdd').hidden = stuTab !== 'add';
    $('stabPending').hidden = stuTab !== 'pending';

    const wrap = $('studentRecordsList');
    wrap.innerHTML = '';
    const approvedSubs = approvedSubmissions(student);
    $('studentRecordsCount').textContent = approvedSubs.length + ' 条';
    if (approvedSubs.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'panel-sub';
      empty.textContent = '暂无记录';
      wrap.appendChild(empty);
    } else {
      approvedSubs.slice().reverse().forEach(function (sub) {
        wrap.appendChild(buildRecordRow(sub, false));
      });
    }

    const pwrap = $('studentPendingList');
    pwrap.innerHTML = '';
    const pendingSubs = pendingSubmissions(student);
    $('studentPendingCount').textContent = pendingUnits(student) + ' 块';
    if (pendingSubs.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'panel-sub';
      empty.textContent = '暂无待审批记录';
      pwrap.appendChild(empty);
    } else {
      pendingSubs.slice().reverse().forEach(function (sub) {
        pwrap.appendChild(buildStuPendingRow(sub));
      });
    }
    hideError($('stuRegError'));

    town.materials = approved;
    town.count = approved.length;
    town.rank = rankFor(town.count);
    town.landmarks = landmarksFor(student);
    render();
  }

  function buildStuPendingRow(sub) {
    const row = document.createElement('div');
    row.className = 'record-row';
    const kind = document.createElement('span');
    kind.className = 'record-kind kind-pending';
    kind.textContent = '待审批';
    const main = document.createElement('div');
    main.className = 'record-main';
    const word = document.createElement('div');
    word.className = 'record-word';
    word.textContent = kindName(sub.kind) + ' ×' + sub.quantity;
    const meta = document.createElement('div');
    meta.className = 'record-meta';
    meta.textContent = (sub.note ? sub.note + ' · ' : '') + fmtDate(sub.createdAt);
    main.appendChild(word);
    main.appendChild(meta);
    row.appendChild(kind);
    row.appendChild(main);
    return row;
  }

  function renderStuReviewList(student) {
    const wrap = $('stuReviewList');
    wrap.innerHTML = '';
    const map = learnedInfo(student);
    if (map.size === 0) {
      const empty = document.createElement('p');
      empty.className = 'panel-sub';
      empty.textContent = '暂无已学单词';
      wrap.appendChild(empty);
      $('stuReviewSubmitBtn').disabled = true;
      return;
    }
    map.forEach(function (info) {
      const label = document.createElement('label');
      label.className = 'review-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = info.word;
      cb.addEventListener('change', updateStuReviewBtn);
      const word = document.createElement('span');
      word.className = 'word';
      word.textContent = info.word;
      const meaning = document.createElement('span');
      meaning.className = 'meaning';
      meaning.textContent = info.meaning || '';
      label.appendChild(cb);
      label.appendChild(word);
      label.appendChild(meaning);
      wrap.appendChild(label);
    });
    updateStuReviewBtn();
  }

  function updateStuReviewBtn() {
    const checked = document.querySelectorAll('#stuReviewList input:checked');
    $('stuReviewSubmitBtn').disabled = checked.length === 0;
  }

  function enterStudent() {
    const student = findStudent(session.studentId);
    if (!student) {
      clearSession();
      renderLogin();
      return;
    }
    showView('studentView');
    renderStudentSide();
    requestAnimationFrame(function () {
      initTown(student);
      requestAnimationFrame(renderStudentSide);
    });
  }

  // ---------------- bind events ----------------
  function bindEvents() {
    document.querySelectorAll('.role-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const role = btn.getAttribute('data-role');
        document.querySelectorAll('.role-tab').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        $('teacherPanel').hidden = role !== 'teacher';
        $('studentPanel').hidden = role !== 'student';
        hideError($('loginError'));
      });
    });

    $('teacherSetupBtn').addEventListener('click', function () {
      const pw1 = $('setupPw1').value;
      const pw2 = $('setupPw2').value;
      if (pw1.length < 4) {
        showError($('loginError'), '教师密码至少 4 位');
        return;
      }
      if (pw1 !== pw2) {
        showError($('loginError'), '两次输入不一致');
        return;
      }
      const salt = makeSalt();
      db.teacher = { salt: salt, hash: hashPassword(pw1, salt) };
      saveDb();
      toast('教师账号已创建，请登录');
      renderLogin();
    });

    $('teacherLoginBtn').addEventListener('click', function () {
      const pw = $('teacherPasswordInput').value;
      if (!db.teacher) {
        showError($('loginError'), '请先创建教师账号');
        return;
      }
      if (hashPassword(pw, db.teacher.salt) !== db.teacher.hash) {
        showError($('loginError'), '密码不正确');
        return;
      }
      setSession({ role: 'teacher' });
      hideError($('loginError'));
      enterTeacher();
    });

    $('studentLoginBtn').addEventListener('click', function () {
      const id = $('studentSelect').value;
      const pw = $('studentPasswordInput').value;
      const student = findStudent(id);
      if (!student) {
        showError($('loginError'), '请选择学生账号');
        return;
      }
      if (hashPassword(pw, student.password.salt) !== student.password.hash) {
        showError($('loginError'), '密码不正确');
        return;
      }
      setSession({ role: 'student', studentId: student.id });
      hideError($('loginError'));
      enterStudent();
    });

    $('teacherLogoutBtn').addEventListener('click', function () {
      clearSession();
      renderLogin();
    });
    $('studentLogoutBtn').addEventListener('click', function () {
      clearSession();
      renderLogin();
    });

    $('addStudentBtn').addEventListener('click', function () {
      openStudentModal('add', null);
    });
    $('studentCancelBtn').addEventListener('click', function () {
      $('studentModal').hidden = true;
    });
    $('studentSaveBtn').addEventListener('click', saveStudentModal);

    $('changePwBtn').addEventListener('click', openPasswordModal);
    $('passwordCancelBtn').addEventListener('click', function () {
      $('passwordModal').hidden = true;
    });
    $('passwordSaveBtn').addEventListener('click', savePasswordModal);

    $('exportBtn').addEventListener('click', exportData);
    $('importBtn').addEventListener('click', function () {
      $('importFile').click();
    });
    $('importFile').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (file) importData(file);
      e.target.value = '';
    });

    document.querySelectorAll('.seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        regKind = btn.getAttribute('data-kind');
        const student = findStudent(selectedStudentId);
        if (student) renderRegPanel(student);
      });
    });

    $('teacherDirectBtn').addEventListener('click', function () {
      const student = findStudent(selectedStudentId);
      if (student) directAdd(student);
    });
    $('undoBtn').addEventListener('click', undoLastRecord);
    $('approveAllBtn').addEventListener('click', function () {
      const student = findStudent(selectedStudentId);
      if (student) approveAllPendingRecords(student);
    });

    document.querySelectorAll('.side-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        stuTab = btn.getAttribute('data-stab');
        const student = session && session.role === 'student' ? findStudent(session.studentId) : null;
        if (student) renderStudentSide();
      });
    });
    $('stuSubmitBtn').addEventListener('click', function () {
      const student = session && session.role === 'student' ? findStudent(session.studentId) : null;
      if (student) submitStuGrowth(student);
    });

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('pointerleave', hideTooltip);
    window.addEventListener('resize', function () {
      if (!session || session.role !== 'student') return;
      resizeCanvas();
    });
  }

  // ---------------- debug api ----------------
  window.__WORDTOWN__ = {
    getDb: function () { return db; },
    getSession: function () { return session; },
    getState: function () {
      const student = session && session.role === 'student' ? findStudent(session.studentId) : null;
      return {
        role: session ? session.role : null,
        studentId: session ? session.studentId : null,
        teacherReady: !!db.teacher,
        students: db.students.map(function (s) {
          const counts = countsFor(s);
          return { id: s.id, name: s.name, count: counts.total, pending: counts.pending, rank: rankFor(counts.total).name, new: counts.n, review: counts.r, confuse: counts.c, words: counts.words };
        }),
        student: student ? {
          id: student.id,
          name: student.name,
          count: countsFor(student).total,
          pending: countsFor(student).pending,
          rank: rankFor(countsFor(student).total).name,
          landmarks: town.landmarks.map(function (lm) { return lm.name; })
        } : null
      };
    },
    sampleCanvas: function () {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let non = 0;
      let total = 0;
      let min = 255;
      let max = 0;
      let n = 0;
      for (let i = 0; i < data.length; i += 76) {
        const a = data[i + 3];
        const lum = (data[i] * 299 + data[i + 1] * 587 + data[i + 2] * 114) / 1000;
        if (a > 0) non++;
        total += lum;
        if (lum < min) min = lum;
        if (lum > max) max = lum;
        n++;
      }
      return { w: canvas.width, h: canvas.height, non: non / n, avg: total / n, min: min, max: max };
    },
    screenFor: function (id) {
      const m = town.materials.find(function (x) { return x.id === id; });
      if (!m) return null;
      const p = tileToScreen(m.x, m.y, m.z);
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + p.x, y: rect.top + p.y };
    },
    screenForTile: function (x, y, z) {
      const p = tileToScreen(x, y, z || 0);
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + p.x, y: rect.top + p.y };
    },
    probe: function (px, py) {
      const hit = hitTest({ x: px, y: py });
      if (!hit) return null;
      return { type: hit.type, id: hit.type === 'material' ? hit.mat.id : (hit.lm ? hit.lm.kind : null) };
    },
    texturesReady: function () {
      return {
        brick: !!TEXTURES.brick,
        glass: !!TEXTURES.glass,
        gold: !!TEXTURES.gold,
        roof: !!TEXTURES.roof,
        grass: !!TEXTURES.grass
      };
    },
    moveMaterial: function (id, x, y, z) {
      const m = town.materials.find(function (v) { return v.id === id; });
      if (!m) return false;
      m.x = x;
      m.y = y;
      m.z = z;
      saveDb();
      renderStudentSide();
      return true;
    }
  };

  // ---------------- boot ----------------
  function boot() {
    loadAllTextures();
    bindEvents();
    if (session && session.role === 'teacher' && db.teacher) {
      enterTeacher();
    } else if (session && session.role === 'student' && findStudent(session.studentId)) {
      enterStudent();
    } else {
      renderLogin();
    }
  }

  boot();
})();
