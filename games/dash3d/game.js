'use strict';

(function () {
  // ---------------- helpers ----------------
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function rand(a, b) {
    return a + Math.random() * (b - a);
  }
  function randInt(a, b) {
    return Math.floor(rand(a, b + 1));
  }
  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = out[i];
      out[i] = out[j];
      out[j] = t;
    }
    return out;
  }
  function $(id) {
    return document.getElementById(id);
  }
  function hex(c) {
    return '#' + c.toString(16).padStart(6, '0');
  }

  const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  const DESKTOP = window.innerWidth >= 768 && !isTouchDevice;

  // ---------------- data ----------------
  const LANES = [-2.2, 0, 2.2];
  const HEARTS_MAX = 3;
  const FIRST_GATE = 90;
  const GATE_GAP = 132;
  const FINISH_GAP = 150;
  const LOOKAHEAD = 96;
  const GATE_ANSWER_Z = -2.4; // 距门 2.4m 时判定：正确的门有足够时间在孩子到达前落下
  const GATE_CRASH_Z = 0.1;   // 答错后孩子真正撞上所选门的位置
  const GRAVITY = 30;
  const JUMP_V = 11.3;
  const PROGRESS_KEY = 'dash3d-progress';
  const DETECTIVE_KEY = 'detective-word-lists';

  const LEVELS = [
    {
      id: 'L1',
      name: '晨光绿野',
      themeId: 'L1',
      baseSpeed: 10,
      maxSpeed: 19,
      words: [
        { en: 'dog', zh: '狗' },
        { en: 'book', zh: '书' },
        { en: 'house', zh: '房子' },
        { en: 'red', zh: '红色的' },
        { en: 'big', zh: '大的' },
        { en: 'run', zh: '跑' },
        { en: 'happy', zh: '高兴的' },
        { en: 'school', zh: '学校' }
      ]
    },
    {
      id: 'L2',
      name: '黄昏街头',
      themeId: 'L2',
      baseSpeed: 13,
      maxSpeed: 22,
      words: [
        { en: 'menu', zh: '菜单' },
        { en: 'bowl', zh: '碗' },
        { en: 'cook', zh: '厨师' },
        { en: 'hungry', zh: '饿的' },
        { en: 'delicious', zh: '好吃的' },
        { en: 'waiter', zh: '服务员' },
        { en: 'music', zh: '音乐' },
        { en: 'card', zh: '卡片' }
      ]
    },
    {
      id: 'L3',
      name: '冰川夜晚',
      themeId: 'L3',
      baseSpeed: 16,
      maxSpeed: 24,
      words: [
        { en: 'ceiling', zh: '天花板' },
        { en: 'library', zh: '图书馆' },
        { en: 'microphone', zh: '麦克风' },
        { en: 'echo', zh: '回声' },
        { en: 'crown', zh: '王冠' },
        { en: 'shopkeeper', zh: '店主' },
        { en: 'machine', zh: '机器' },
        { en: 'customer', zh: '顾客' }
      ]
    }
  ];

  const THEMES = {
    L1: {
      name: '晨光绿野',
      skyTop: '#4fc3f0',
      skyBottom: '#ffe7a8',
      fog: '#b8ddc2',
      ground: '#3f9e58',
      groundAlt: '#379252',
      laneLine: '#fff6cc',
      sideWall: '#2e7d4a',
      accent: '#17b8a6',
      accent2: '#ffb15c',
      player: '#d96b2c',
      playerAccent: '#ffd166',
      propA: '#d98a3e',
      propB: '#5aa83f',
      propC: '#8f5a33',
      doorColors: ['#ffb45e', '#3cc4c0', '#ef6a5a'],
      frame: '#2f7f6f',
      promptBg: '#0d2b30',
      shoulder: '#c99a5b',
      outer: '#3c9454',
      horizon: '#ffe2a0',
      props: ['tree', 'windmill', 'arch', 'bush', 'tree', 'bush', 'windmill', 'tree', 'arch', 'bush', 'tree', 'arch'],
      lampColor: '#fff1b8'
    },
    L2: {
      name: '黄昏街头',
      skyTop: '#3d5a80',
      skyBottom: '#ffb76b',
      fog: '#d9a878',
      ground: '#8a6d52',
      groundAlt: '#7f6248',
      laneLine: '#ffe0b0',
      sideWall: '#5e4b3a',
      accent: '#ff9d47',
      accent2: '#2fc2d6',
      player: '#c9542f',
      playerAccent: '#ffd166',
      propA: '#4a6b8f',
      propB: '#c98a4b',
      propC: '#7a4e3a',
      doorColors: ['#ff9d47', '#2fc2d6', '#e05f8a'],
      frame: '#5d4632',
      promptBg: '#2a1c14',
      shoulder: '#6b5540',
      outer: '#4e6b80',
      horizon: '#ffc37c',
      props: ['lamp', 'building', 'tree', 'sign', 'lamp', 'building', 'arch', 'sign', 'tree', 'lamp', 'building', 'tree'],
      lampColor: '#ffdf9e'
    },
    L3: {
      name: '冰川夜晚',
      skyTop: '#0b2747',
      skyBottom: '#3d7ea6',
      fog: '#a7c6d4',
      ground: '#dceef2',
      groundAlt: '#cfdfe8',
      laneLine: '#3c6e9c',
      sideWall: '#8fb7c6',
      accent: '#2ec8e8',
      accent2: '#ef5b4c',
      player: '#1f6f8a',
      playerAccent: '#ff6b5e',
      propA: '#a9d6e8',
      propB: '#5b8ea8',
      propC: '#e26052',
      doorColors: ['#2ec8e8', '#ef5b4c', '#4fbfd8'],
      frame: '#39738a',
      promptBg: '#0c2333',
      shoulder: '#a7c3d3',
      outer: '#5c8fa7',
      horizon: '#6fa8c6',
      props: ['crystal', 'lamp', 'arch', 'flag', 'crystal', 'crystal', 'lamp', 'sign', 'crystal', 'flag', 'crystal', 'lamp'],
      lampColor: '#d8f2ff'
    }
  };

  const CUSTOM_THEME_IDS = ['L1', 'L2', 'L3'];

  // ---------------- dom ----------------
  const els = {
    canvas: $('gameCanvas'),
    hud: $('hud'),
    hitFlash: $('hitFlash'),
    gateProgress: $('gateProgress'),
    scoreText: $('scoreText'),
    distanceText: $('distanceText'),
    comboText: $('comboText'),
    hearts: $('hearts'),
    toast: $('toast'),
    pauseBtn: $('pauseBtn'),
    menuScreen: $('menuScreen'),
    levelGrid: $('levelGrid'),
    importSection: $('importSection'),
    importGrid: $('importGrid'),
    startBtn: $('startBtn'),
    soundBtn: $('soundBtn'),
    pauseScreen: $('pauseScreen'),
    pauseLevelName: $('pauseLevelName'),
    resumeBtn: $('resumeBtn'),
    restartBtn: $('restartBtn'),
    quitBtn: $('quitBtn'),
    resultScreen: $('resultScreen'),
    resultTitle: $('resultTitle'),
    resultStars: $('resultStars'),
    resultScore: $('resultScore'),
    resultCorrect: $('resultCorrect'),
    resultCombo: $('resultCombo'),
    resultHearts: $('resultHearts'),
    wrongReview: $('wrongReview'),
    wrongList: $('wrongList'),
    retryBtn: $('retryBtn'),
    nextBtn: $('nextBtn'),
    menuBtn: $('menuBtn')
  };

  // ---------------- game state ----------------
  const S = {
    phase: 'boot',
    level: null,
    queue: [],
    events: [],
    eventIndex: 0,
    laneTarget: 1,
    playerX: 0,
    y: 0,
    vy: 0,
    grounded: true,
    speed: 10,
    speedFactor: 1,
    testSpeedMult: 1,
    distance: 0,
    score: 0,
    hearts: HEARTS_MAX,
    combo: 0,
    maxCombo: 0,
    correct: 0,
    gatesAnswered: 0,
    wrongList: [],
    currentGate: null,
    runSuccess: false,
    hitFlash: 0,
    landT: 0,
    runT: 0
  };

  // ---------------- three ----------------
  let renderer, scene, camera, hemiLight, dirLight;
  let playerGroup, playerBody, playerScarf, playerEyes;
  let trackGroup, propGroups = [], cloudGroups = [];
  let entities = [];
  let particles = [];
  let menuT = 0;
  let lastNow = 0;
  let theme = THEMES.L1;
  let selectedId = null;
  let customLists = [];
  let toastTimer = 0;

  // ---------------- storage ----------------
  function loadProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p.unlocked === 'number') return p;
      }
    } catch (e) { /* ignore */ }
    return { unlocked: 1, stars: {} };
  }

  function saveProgress(levelId, stars) {
    try {
      const p = loadProgress();
      const idx = LEVELS.findIndex(function (l) { return l.id === levelId; });
      if (idx >= 0) {
        p.stars = p.stars || {};
        p.stars[levelId] = Math.max(p.stars[levelId] || 0, stars);
        p.unlocked = Math.max(p.unlocked, Math.min(idx + 2, LEVELS.length));
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
      }
    } catch (e) { /* ignore */ }
  }

  function loadImportedLists() {
    const lists = [];
    try {
      const raw = localStorage.getItem(DETECTIVE_KEY);
      if (!raw) return lists;
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) return lists;
      data.forEach(function (item, i) {
        if (!item || !Array.isArray(item.words)) return;
        const words = item.words
          .filter(function (w) {
            return w && typeof w.en === 'string' && w.en.trim() && typeof w.zh === 'string' && w.zh.trim();
          })
          .map(function (w) {
            return { en: w.en.trim(), zh: w.zh.trim() };
          });
        if (!words.length) return;
        const seen = new Set();
        const clean = [];
        words.forEach(function (w) {
          if (!seen.has(w.en)) {
            seen.add(w.en);
            clean.push(w);
          }
        });
        lists.push({
          _i: i,
          id: 'custom-' + i,
          name: (item.name && String(item.name).trim()) || ('自定义词单 ' + (i + 1)),
          words: clean,
          themeId: CUSTOM_THEME_IDS[i % CUSTOM_THEME_IDS.length]
        });
      });
    } catch (e) { /* ignore */ }
    return lists;
  }

  // ---------------- textures ----------------
  function makeSkyTexture(th) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, th.skyTop);
    g.addColorStop(1, th.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 512);
    if (th.id === 'L3') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 46; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 260;
        const r = Math.random() * 1.4 + 0.4;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const bandY = 512 * 0.74;
    const band = ctx.createLinearGradient(0, bandY - 70, 0, 512);
    band.addColorStop(0, th.horizon);
    band.addColorStop(1, th.skyBottom);
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = band;
    ctx.fillRect(0, bandY - 70, 256, 512 - bandY + 70);
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    return tex;
  }

  function makeTextTexture(text, opts) {
    const o = opts || {};
    const w = o.w || 256;
    const h = o.h || 160;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = o.bg || 'rgba(8, 18, 24, 0.92)';
    ctx.strokeStyle = o.border || 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(4, 4, w - 8, h - 8, 14) : ctx.rect(6, 6, w - 12, h - 12);
    ctx.fill();
    ctx.stroke();
    let size = o.size || Math.floor(h * 0.42);
    const fontOf = function (px) {
      return '700 ' + px + 'px "Trebuchet MS","Microsoft YaHei","PingFang SC","Segoe UI",sans-serif';
    };
    ctx.font = fontOf(size);
    const maxW = w - 44;
    // 长单词自动缩小字号，避免超出画布被裁切（如 microphone / shopkeeper）
    while (size > 24 && ctx.measureText(text).width > maxW) {
      size -= 2;
      ctx.font = fontOf(size);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.72)';
    ctx.lineWidth = Math.max(4, size * 0.12);
    ctx.strokeText(text, w / 2, h / 2 + 2);
    ctx.fillStyle = o.color || '#ffffff';
    ctx.fillText(text, w / 2, h / 2 + 2);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  // ---------------- audio ----------------
  const audio = {
    ctx: null,
    muted: false
  };

  function ensureAudio() {
    if (!audio.ctx) {
      try {
        audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) { /* ignore */ }
    }
    if (audio.ctx && audio.ctx.state === 'suspended') {
      audio.ctx.resume();
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (audio.muted || !audio.ctx) return;
    try {
      const t0 = audio.ctx.currentTime + (delay || 0);
      const o = audio.ctx.createOscillator();
      const g = audio.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(audio.ctx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    } catch (e) { /* ignore */ }
  }

  function sJump() {
    tone(320, 0.14, 'triangle', 0.09, 560);
  }
  function sCorrect() {
    tone(660, 0.12, 'sine', 0.15);
    tone(880, 0.16, 'sine', 0.15, null, 0.08);
  }
  function sWrong() {
    tone(230, 0.24, 'sawtooth', 0.12, 140);
  }
  function sHit() {
    tone(170, 0.2, 'square', 0.11, 85);
  }
  function sFinish() {
    [523, 659, 784, 1047].forEach(function (f, i) {
      tone(f, 0.2, 'triangle', 0.13, null, i * 0.11);
    });
  }

  // ---------------- three setup ----------------
  function initThree() {
    renderer = new THREE.WebGLRenderer({
      canvas: els.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    // 不启用 sRGB 输出编码：r128 不会自动把十六进制颜色转回线性空间，启用后会让整套配色发灰褪色
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DESKTOP ? 2 : 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = DESKTOP;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 320);
    camera.position.set(0, 4.4, 9);

    hemiLight = new THREE.HemisphereLight(0xffffff, 0x3a4d3f, 0.56);
    scene.add(hemiLight);
    dirLight = new THREE.DirectionalLight(0xfff3d8, 0.72);
    dirLight.position.set(6, 14, 5);
    if (DESKTOP) {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(1024, 1024);
      dirLight.shadow.camera.left = -14;
      dirLight.shadow.camera.right = 14;
      dirLight.shadow.camera.top = 18;
      dirLight.shadow.camera.bottom = -8;
      dirLight.shadow.camera.near = 1;
      dirLight.shadow.camera.far = 40;
    }
    scene.add(dirLight);
    const fillLight = new THREE.DirectionalLight(0xffcf8a, 0.2);
    fillLight.position.set(-8, 3, -6);
    scene.add(fillLight);
  }

  function disposeGroup(group) {
    if (!group) return;
    group.traverse(function (obj) {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const m = obj.material;
        if (Array.isArray(m)) {
          m.forEach(function (mm) {
            if (mm.map) mm.map.dispose();
            mm.dispose();
          });
        } else {
          if (m.map) m.map.dispose();
          m.dispose();
        }
      }
    });
    if (group.parent) group.parent.remove(group);
  }

  function buildTrack() {
    trackGroup = new THREE.Group();
    const segCount = 4;
    const segLen = 46;
    const groundGeo = new THREE.PlaneGeometry(9.2, segLen);
    groundGeo.rotateX(-Math.PI / 2);
    const outerGeo = new THREE.PlaneGeometry(18, segLen);
    outerGeo.rotateX(-Math.PI / 2);
    const lineGeo = new THREE.BoxGeometry(0.14, 0.05, segLen);
    const wallGeo = new THREE.BoxGeometry(0.5, 0.42, segLen);
    const shoulderGeo = new THREE.BoxGeometry(0.9, 0.1, segLen);
    const outerMat = new THREE.MeshStandardMaterial({
      color: theme.outer,
      roughness: 0.95,
      metalness: 0
    });
    const shoulderMat = new THREE.MeshStandardMaterial({
      color: theme.shoulder,
      roughness: 0.9,
      metalness: 0
    });
    for (let i = 0; i < segCount; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? theme.ground : theme.groundAlt,
        roughness: 0.92,
        metalness: 0.02
      });
      const seg = new THREE.Mesh(groundGeo, mat);
      seg.receiveShadow = true;
      seg.position.z = -46 + i * segLen;
      seg.userData.segLen = segLen;
      seg.userData.span = segCount * segLen;
      trackGroup.add(seg);

      [-14.5, 14.5].forEach(function (x) {
        const outer = new THREE.Mesh(outerGeo, outerMat);
        outer.receiveShadow = true;
        outer.position.set(x, 0.01, -46 + i * segLen);
        outer.userData.segLen = segLen;
        outer.userData.span = segCount * segLen;
        trackGroup.add(outer);
      });

      [-5.05, 5.05].forEach(function (x) {
        const shoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
        shoulder.position.set(x, 0.06, -46 + i * segLen);
        shoulder.userData.segLen = segLen;
        shoulder.userData.span = segCount * segLen;
        trackGroup.add(shoulder);
      });

      [-1.1, 1.1].forEach(function (x) {
        const line = new THREE.Mesh(lineGeo, new THREE.MeshStandardMaterial({
          color: theme.laneLine,
          roughness: 0.7
        }));
        line.position.set(x, 0.025, -46 + i * segLen);
        line.userData.segLen = segLen;
        line.userData.span = segCount * segLen;
        trackGroup.add(line);
      });

      [-6.25, 6.25].forEach(function (x) {
        const wall = new THREE.Mesh(wallGeo, new THREE.MeshStandardMaterial({
          color: theme.sideWall,
          roughness: 0.85
        }));
        wall.position.set(x, 0.18, -46 + i * segLen);
        wall.userData.segLen = segLen;
        wall.userData.span = segCount * segLen;
        trackGroup.add(wall);
      });
    }
    scene.add(trackGroup);
  }

  function makeProp(kind, th) {
    const g = new THREE.Group();
    const mat = function (color, rough) {
      return new THREE.MeshStandardMaterial({
        color: color,
        roughness: rough === undefined ? 0.85 : rough,
        metalness: 0.04,
        flatShading: true
      });
    };
    if (kind === 'tree') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.5, 7), mat(th.propC));
      trunk.position.y = 0.75;
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.5, 8), mat(th.propB));
      crown.position.y = 2.7;
      crown.castShadow = true;
      g.add(trunk, crown);
    } else if (kind === 'bush') {
      const a = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 6), mat(th.propB));
      a.position.set(-0.4, 0.55, 0);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 6), mat(th.propB));
      b.position.set(0.4, 0.42, 0);
      g.add(a, b);
    } else if (kind === 'windmill') {
      const tower = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.6, 5), mat(th.propA));
      tower.position.y = 1.8;
      const hub = new THREE.Group();
      const bladeMat = mat(th.propC);
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.1, 0.12), bladeMat);
        blade.position.y = 1.1;
        hub.add(blade);
        hub.rotation.y = (Math.PI / 2) * i;
      }
      hub.position.y = 3.7;
      g.userData.spin = hub;
      g.add(tower, hub);
    } else if (kind === 'arch') {
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.2, 0.42), mat(th.propA));
      p1.position.set(-1.15, 1.6, 0);
      const p2 = p1.clone();
      p2.position.x = 1.15;
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.42, 0.5), mat(th.propB));
      top.position.y = 3.2;
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.06), mat(th.accent2));
      flag.position.set(0.45, 3.5, 0.26);
      g.add(p1, p2, top, flag);
    } else if (kind === 'lamp') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 3.1, 7), mat(th.propA, 0.5));
      pole.position.y = 1.55;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), mat(th.propA, 0.5));
      arm.position.set(0.45, 3.05, 0);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.3), new THREE.MeshStandardMaterial({
        color: th.lampColor,
        emissive: th.lampColor,
        emissiveIntensity: 0.9,
        roughness: 0.4
      }));
      head.position.set(0.95, 2.95, 0);
      g.add(pole, arm, head);
    } else if (kind === 'sign') {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7, 0.14), mat(th.propA, 0.6));
      post.position.y = 0.85;
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.62, 0.12), mat(th.propB));
      board.position.y = 2.0;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.13), mat(th.accent2));
      stripe.position.y = 2.14;
      g.add(post, board, stripe);
    } else if (kind === 'building') {
      const w = rand(1.6, 2.6);
      const h = rand(2.8, 4.4);
      const d = rand(1.4, 2.2);
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(th.propA, 0.7));
      body.position.y = h / 2;
      const windowMat = new THREE.MeshStandardMaterial({
        color: th.lampColor,
        emissive: th.lampColor,
        emissiveIntensity: 0.55,
        roughness: 0.4
      });
      const winCount = Math.max(2, Math.floor(h));
      for (let i = 0; i < winCount; i++) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(Math.min(0.5, w * 0.25), 0.4, 0.06), windowMat);
        win.position.set(0, 0.9 + i * Math.min(0.9, h / winCount), d / 2 + 0.05);
        g.add(win);
      }
      g.add(body);
    } else if (kind === 'crystal') {
      const h = rand(1.6, 3.2);
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.5, h, 6), mat(th.propA, 0.2));
      c1.position.y = h / 2;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.32, h * 0.6, 5), mat(th.propB, 0.25));
      c2.position.set(0.6, h * 0.3, 0);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.09, 6, 14), mat(th.propC, 0.5));
      band.rotation.x = Math.PI / 2;
      band.position.y = h * 0.55;
      g.add(c1, c2, band);
    } else if (kind === 'flag') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.4, 6), mat(th.propA, 0.6));
      pole.position.y = 1.7;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 0.06), mat(th.accent2));
      cloth.position.set(0.55, 3.0, 0);
      g.userData.flag = cloth;
      g.add(pole, cloth);
    }
    return g;
  }

  function buildProps() {
    propGroups = [];
    const count = DESKTOP ? 28 : 18;
    for (let i = 0; i < count; i++) {
      const kinds = theme.props;
      const kind = kinds[randInt(0, kinds.length - 1)];
      const g = makeProp(kind, theme);
      const side = Math.random() < 0.5 ? -1 : 1;
      g.position.set(side * rand(7.2, 16), 0, rand(-95, -4));
      g.scale.setScalar(rand(0.8, 1.35));
      g.rotation.y = rand(-0.3, 0.3);
      if (DESKTOP) g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
      scene.add(g);
      propGroups.push(g);
    }

    cloudGroups = [];
    for (let i = 0; i < 6; i++) {
      const cg = new THREE.Group();
      const cloudMat = new THREE.MeshStandardMaterial({
        color: theme.name === '冰川夜晚' ? '#4d7290' : '#ffffff',
        roughness: 1,
        transparent: true,
        opacity: theme.name === '冰川夜晚' ? 0.5 : 0.85
      });
      for (let j = 0; j < 3; j++) {
        const part = new THREE.Mesh(new THREE.BoxGeometry(rand(2, 3.4), rand(0.5, 0.8), rand(0.8, 1.2)), cloudMat);
        part.position.set((j - 1) * rand(1.2, 1.7), rand(0.2, 0.6), rand(-0.4, 0.4));
        cg.add(part);
      }
      cg.position.set(rand(-22, 22), rand(16, 24), rand(-110, -40));
      scene.add(cg);
      cloudGroups.push(cg);
    }
  }

  function buildPlayer() {
    playerGroup = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: theme.player,
      roughness: 0.45,
      metalness: 0.12
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: theme.playerAccent,
      roughness: 0.5,
      emissive: theme.playerAccent,
      emissiveIntensity: 0.28
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#101820', roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.9, 12), bodyMat);
    body.position.y = 0.62;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), bodyMat);
    head.position.y = 1.3;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.12), accentMat);
    visor.position.set(0, 1.32, 0.28);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), darkMat);
    eyeL.position.set(-0.12, 1.32, 0.35);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.12;
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), accentMat);
    antenna.position.y = 1.78;
    const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), accentMat);
    antennaTip.position.y = 1.95;

    playerScarf = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.7), accentMat);
    playerScarf.position.set(0, 1.02, -0.32);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.22), darkMat);
    legL.position.set(-0.16, 0.25, 0);
    const legR = legL.clone();
    legR.position.x = 0.16;

    playerGroup.add(body, head, visor, eyeL, eyeR, antenna, antennaTip, playerScarf, legL, legR);
    playerBody = body;
    playerEyes = [eyeL, eyeR];
    playerGroup.visible = false;
    scene.add(playerGroup);
  }

  function applyTheme(th) {
    theme = th;
    if (trackGroup) disposeGroup(trackGroup);
    propGroups.forEach(disposeGroup);
    propGroups = [];
    cloudGroups.forEach(disposeGroup);
    cloudGroups = [];
    scene.fog = new THREE.Fog(new THREE.Color(th.fog), 30, 118);
    scene.background = makeSkyTexture(th);
    if (playerGroup) {
      playerGroup.traverse(function (o) {
        if (o.isMesh && o.material && !Array.isArray(o.material)) {
          if (o.material.emissive && o.material.emissive.getHex() !== 0) {
            o.material.color.set(th.playerAccent);
            o.material.emissive.set(th.playerAccent);
          } else if (o.material.color.getHexString().length === 6) {
            const hexVal = parseInt(o.material.color.getHexString(), 16);
            const playerColors = [0x1d7f8c, 0xc9542f, 0x1f6f8a, 0xd96b2c];
            if (playerColors.indexOf(hexVal) >= 0) {
              o.material.color.set(th.player);
            }
          }
        }
      });
    }
    buildTrack();
    buildProps();
  }

  // ---------------- entities ----------------
  function makeBarrier(themeRef, lane) {
    const g = new THREE.Group();
    const legMat = new THREE.MeshStandardMaterial({ color: themeRef.accent2, roughness: 0.6 });
    const barMat = new THREE.MeshStandardMaterial({ color: themeRef.accent, roughness: 0.55 });
    [-0.8, 0.8].forEach(function (x) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.14), legMat);
      leg.position.set(x, 0.4, 0);
      g.add(leg);
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.28, 0.22), barMat);
    bar.position.y = 0.78;
    g.add(bar);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.06), legMat);
    flag.position.set(0.8, 1.02, 0.1);
    g.add(flag);
    g.position.x = LANES[lane];
    return g;
  }

  function makeBlock(themeRef, lane) {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.35, 1.5),
      new THREE.MeshStandardMaterial({ color: themeRef.accent2, roughness: 0.5, flatShading: true })
    );
    box.position.y = 1.18;
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.4, 1.56),
      new THREE.MeshStandardMaterial({ color: themeRef.playerAccent, roughness: 0.55 })
    );
    band.position.y = 0.55;
    const top = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 0.9, 5),
      new THREE.MeshStandardMaterial({ color: themeRef.frame, roughness: 0.6, flatShading: true })
    );
    top.position.y = 3.0;
    g.add(box, band, top);
    g.position.x = LANES[lane];
    return g;
  }

  function makeGateMesh(spec) {
    const g = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: theme.frame, roughness: 0.55, metalness: 0.1, flatShading: true });
    const frameAccentMat = new THREE.MeshStandardMaterial({ color: theme.accent, roughness: 0.5, emissive: theme.accent, emissiveIntensity: 0.22 });
    [-5.35, 5.35].forEach(function (x) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.0, 0.55), frameMat);
      pillar.position.set(x, 2.5, 0);
      g.add(pillar);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.5, 0.7), frameMat);
    beam.position.y = 5.0;
    g.add(beam);

    const promptW = 7.4;
    const promptH = 2.3;
    const promptTex = makeTextTexture(spec.prompt, {
      w: 640,
      h: 220,
      size: 104,
      bg: theme.promptBg,
      border: 'rgba(255,255,255,0.35)',
      color: '#ffffff'
    });
    const prompt = new THREE.Mesh(
      new THREE.BoxGeometry(promptW, promptH, 0.32),
      new THREE.MeshStandardMaterial({ map: promptTex, roughness: 0.7 })
    );
    prompt.position.set(0, 3.95, 0.15);
    g.add(prompt);

    const sub = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.22, 0.24),
      new THREE.MeshStandardMaterial({ color: theme.accent, roughness: 0.5, emissive: theme.accent, emissiveIntensity: 0.35 })
    );
    sub.position.set(0, 5.0, 0.38);
    g.add(sub);

    const doors = [];
    const doorBaseY = 1.28;
    spec.options.forEach(function (opt, i) {
      const lane = opt.lane;
      // 三扇门在作答前外观完全一致，避免从配色上泄露正确选项
      const tex = makeTextTexture(opt.text, {
        w: 256,
        h: 300,
        size: 76,
        bg: 'rgba(8, 18, 24, 0.92)',
        border: 'rgba(255, 255, 255, 0.42)',
        color: '#ffffff'
      });
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.6,
        metalness: 0.05,
        emissive: theme.accent,
        emissiveIntensity: 0.06
      });
      const door = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.5, 0.32), mat);
      door.position.set(LANES[lane], doorBaseY, 0);
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(2.25, 0.12, 0.1),
        new THREE.MeshStandardMaterial({ color: theme.doorColors[i], roughness: 0.6 })
      );
      trim.position.set(LANES[lane], 0.12, 0.02);
      g.add(door, trim);
      doors.push(door);
    });

    g.userData.doors = doors;
    g.userData.doorBaseY = doorBaseY;
    g.userData.openP = [0, 0, 0];
    return g;
  }

  function spawnEntity(ev) {
    const z = S.distance - ev.d;
    if (ev.type === 'gate') {
      buildOptions(ev.spec);
      const mesh = makeGateMesh(ev.spec);
      mesh.position.z = z;
      const ent = {
        type: 'gate',
        group: mesh,
        z: z,
        spec: ev.spec,
        openProgress: 0,
        removed: false
      };
      ev.spec._ent = ent;
      scene.add(mesh);
      entities.push(ent);
    } else if (ev.type === 'obstacle') {
      const mesh = ev.kind === 'barrier' ? makeBarrier(theme, ev.lane) : makeBlock(theme, ev.lane);
      mesh.position.z = z;
      const ent = {
        type: 'obstacle',
        group: mesh,
        z: z,
        lane: ev.lane,
        kind: ev.kind,
        hit: false,
        removed: false
      };
      scene.add(mesh);
      entities.push(ent);
    } else if (ev.type === 'finish') {
      const g = new THREE.Group();
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.6, 0.5), new THREE.MeshStandardMaterial({ color: theme.accent, roughness: 0.5 }));
      p1.position.set(-5.3, 1.8, 0);
      const p2 = p1.clone();
      p2.position.x = 5.3;
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(10.8, 1.5, 0.3),
        new THREE.MeshStandardMaterial({
          color: theme.accent2,
          roughness: 0.5,
          emissive: theme.accent2,
          emissiveIntensity: 0.35
        })
      );
      banner.position.y = 2.7;
      g.add(p1, p2, banner);
      g.position.z = z;
      const ent = { type: 'finish', group: g, z: z, done: false, removed: false };
      scene.add(g);
      entities.push(ent);
    }
  }

  function removeEntity(ent) {
    if (!ent || ent.removed) return;
    ent.removed = true;
    disposeGroup(ent.group);
  }

  // ---------------- particles ----------------
  function initParticles() {
    for (let i = 0; i < 70; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.09, 0.09),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      m.visible = false;
      m.userData = { life: 0, vel: new THREE.Vector3(), spin: 0 };
      scene.add(m);
      particles.push(m);
    }
  }

  function emitBurst(x, y, z, color, count) {
    let n = 0;
    particles.forEach(function (p) {
      if (n >= count) return;
      if (p.userData.life > 0) return;
      n++;
      p.material.color.set(color);
      p.position.set(x + rand(-0.25, 0.25), y + rand(0, 0.5), z);
      p.visible = true;
      p.userData.life = rand(0.5, 0.85);
      p.userData.vel.set(rand(-3.5, 3.5), rand(1.5, 5.5), rand(-1.5, 1.5));
      p.userData.spin = rand(-8, 8);
    });
  }

  function updateParticles(dt) {
    particles.forEach(function (p) {
      if (p.userData.life <= 0) return;
      p.userData.life -= dt;
      p.userData.vel.y -= 7 * dt;
      p.position.addScaledVector(p.userData.vel, dt);
      p.rotation.x += p.userData.spin * dt;
      p.rotation.y += p.userData.spin * 0.7 * dt;
      if (p.userData.life <= 0) p.visible = false;
    });
  }

  // ---------------- word/gate logic ----------------
  function buildGateQueue(level) {
    let words = (level.words || []).filter(function (w) {
      return w && typeof w.en === 'string' && w.en.trim() && typeof w.zh === 'string' && w.zh.trim();
    });
    const seen = new Set();
    const unique = [];
    words.forEach(function (w) {
      const key = w.en.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push({ en: w.en.trim(), zh: w.zh.trim() });
      }
    });
    if (unique.length > 10) unique.length = 10;
    if (unique.length < 6) {
      const pad = unique.slice();
      let i = 0;
      while (unique.length < 6) {
        unique.push(Object.assign({}, pad[i % pad.length]));
        i++;
      }
    }
    return unique.map(function (w, i) {
      return {
        word: w,
        pool: unique.slice(),
        direction: i % 2 === 0 ? 'en2zh' : 'zh2en',
        tutorial: i === 0
      };
    });
  }

  function buildOptions(spec) {
    const dir = spec.direction;
    const pool = spec.pool;
    const correctText = dir === 'en2zh' ? spec.word.zh : spec.word.en;
    const field = dir === 'en2zh' ? 'zh' : 'en';
    const candidates = pool.filter(function (w) {
      return w !== spec.word && w[field] !== spec.word[field];
    });
    const seenTxt = new Set();
    const dist = [];
    shuffle(candidates).forEach(function (w) {
      const t = w[field];
      if (!seenTxt.has(t)) {
        seenTxt.add(t);
        dist.push(w);
      }
    });
    while (dist.length < 2) {
      dist.push({ en: '-', zh: '-' });
    }
    const opts = [
      { text: correctText, correct: true },
      { text: dist[0][field], correct: false },
      { text: dist[1][field], correct: false }
    ];
    shuffle(opts).forEach(function (o, i) {
      o.lane = i;
    });
    if (spec.tutorial) {
      const ci = opts.findIndex(function (o) { return o.correct; });
      if (ci !== 1) {
        const tmp = opts[1];
        opts[1] = opts[ci];
        opts[ci] = tmp;
        opts.forEach(function (o, i) { o.lane = i; });
      }
    }
    spec.prompt = dir === 'en2zh' ? spec.word.en : spec.word.zh;
    spec.options = opts;
    spec.correctLane = opts.findIndex(function (o) { return o.correct; });
    spec.openLanes = [false, false, false];
    spec.pendingCrash = false;
    spec.crashed = false;
  }

  function buildEvents(queue) {
    const events = [];
    queue.forEach(function (spec, i) {
      events.push({ type: 'gate', d: FIRST_GATE + i * GATE_GAP, spec: spec });
    });
    const lastGateD = FIRST_GATE + (queue.length - 1) * GATE_GAP;
    const finishD = lastGateD + FINISH_GAP;
    events.push({ type: 'finish', d: finishD });

    let segStart = 46;
    let lastLane = null;
    let lastD = -1e9;
    for (let i = 0; i < queue.length; i++) {
      const gateD = FIRST_GATE + i * GATE_GAP;
      const segEnd = gateD - 16;
      let d = segStart + rand(0, 8);
      while (d < segEnd) {
        let lane = randInt(0, 2);
        if (lastLane !== null && lane === lastLane && d - lastD < 26) {
          lane = (lane + 1) % 3;
        }
        let kind = Math.random() < 0.55 ? 'barrier' : 'block';
        if (i === 0) {
          lane = Math.random() < 0.5 ? 0 : 2;
          kind = 'barrier';
        }
        events.push({
          type: 'obstacle',
          d: d,
          lane: lane,
          kind: kind
        });
        lastLane = lane;
        lastD = d;
        d += rand(22, 34);
      }
      segStart = gateD + 24;
      lastLane = null;
      lastD = -1e9;
    }
    let d = lastGateD + 30;
    lastLane = null;
    lastD = -1e9;
    while (d < finishD - 14) {
      let lane = randInt(0, 2);
      if (lastLane !== null && lane === lastLane && d - lastD < 26) {
        lane = (lane + 1) % 3;
      }
      events.push({
        type: 'obstacle',
        d: d,
        lane: lane,
        kind: Math.random() < 0.55 ? 'barrier' : 'block'
      });
      lastLane = lane;
      lastD = d;
      d += rand(26, 42);
    }
    events.sort(function (a, b) { return a.d - b.d; });
    return events;
  }

  // ---------------- game flow ----------------
  function resolveLevel(id) {
    const builtin = LEVELS.find(function (l) { return l.id === id; });
    if (builtin) return builtin;
    const custom = customLists.find(function (l) { return l.id === id; });
    if (custom) return custom;
    return LEVELS[0];
  }

  function startGame(id) {
    const level = resolveLevel(id);
    S.phase = 'playing';
    S.level = level;
    S.queue = buildGateQueue(level);
    S.events = buildEvents(S.queue);
    S.eventIndex = 0;
    S.laneTarget = 1;
    S.playerX = 0;
    S.y = 0;
    S.vy = 0;
    S.grounded = true;
    S.speed = level.baseSpeed;
    S.speedFactor = 1;
    S.testSpeedMult = 1;
    S.distance = 0;
    S.score = 0;
    S.hearts = HEARTS_MAX;
    S.invulnT = 0;
    S.combo = 0;
    S.maxCombo = 0;
    S.correct = 0;
    S.gatesAnswered = 0;
    S.wrongList = [];
    S.currentGate = null;
    S.hitFlash = 0;
    S.landT = 0;
    S.runT = 0;

    entities.slice().forEach(removeEntity);
    entities = [];
    applyTheme(THEMES[level.themeId]);
    playerGroup.visible = true;
    playerGroup.position.set(0, 0, 0);
    playerGroup.rotation.set(0, 0, 0);
    els.menuScreen.hidden = true;
    els.resultScreen.hidden = true;
    els.pauseScreen.hidden = true;
    els.hud.hidden = false;
    updateHUD();
    ensureAudio();
    toast(level.name + ' · 出发', 'ok');
  }

  function changeLane(d) {
    S.laneTarget = clamp(S.laneTarget + d, 0, 2);
  }

  function tryJump() {
    if (!S.grounded) return;
    S.vy = JUMP_V;
    S.grounded = false;
    sJump();
  }

  function resolveGate(ent, lane) {
    const spec = ent.spec;
    if (spec.answered) return;
    spec.answered = true;
    S.gatesAnswered++;
    const correct = lane === spec.correctLane;
    spec.wasCorrect = correct;
    S.currentGate = null;
    if (correct) {
      S.combo++;
      S.maxCombo = Math.max(S.maxCombo, S.combo);
      S.correct++;
      const gain = 120 + S.combo * 10;
      S.score += gain;
      spec.openLanes[spec.correctLane] = true;
      sCorrect();
      emitBurst(LANES[spec.correctLane], 1.3, ent.z, theme.accent2, 26);
      toast('答对 +' + gain + (S.combo >= 2 ? ' · 连击 ×' + S.combo : ''), 'ok');
      updateHUD();
    } else {
      const correctText = spec.options[spec.correctLane].text;
      const chosenText = (spec.options.find(function (o) { return o.lane === lane; }) || {}).text || '';
      S.wrongList.push({
        en: spec.word.en,
        zh: spec.word.zh,
        chosen: chosenText,
        correctText: correctText
      });
      S.combo = 0;
      // 先把正确的门打开并提示答案，孩子撞上自己选错的门时再扣生命
      spec.openLanes[spec.correctLane] = true;
      spec.pendingCrash = true;
      toast('答错：正确是「' + correctText + '」', 'bad');
      updateHUD();
    }
  }

  function crashGate(ent) {
    const spec = ent.spec;
    if (spec.crashed) return;
    spec.crashed = true;
    spec.pendingCrash = false;
    S.hearts--;
    S.speedFactor = 0.34;
    S.hitFlash = 1;
    S.invulnT = 0.8;
    sWrong();
    // 撞上后其余门全部落下，孩子可以继续往前跑
    spec.openLanes = [true, true, true];
    updateHUD();
    if (S.hearts <= 0) {
      toast('生命耗尽', 'bad');
      finishRun(false);
    }
  }

  function hitObstacle(ent) {
    if (ent.hit) return;
    ent.hit = true;
    S.hearts--;
    S.combo = 0;
    S.speedFactor = 0.3;
    S.hitFlash = 1;
    S.invulnT = 0.8;
    sHit();
    emitBurst(ent.group.position.x, 1.2, ent.group.position.z, 0xff5c5c, 18);
    updateHUD();
    if (S.hearts <= 0) {
      toast('生命耗尽', 'bad');
      finishRun(false);
    } else {
      toast('撞到障碍', 'bad');
    }
  }

  function finishRun(success) {
    if (S.phase !== 'playing') return;
    S.phase = 'result';
    S.runSuccess = success;
    if (success) sFinish();
    showResult();
  }

  function computeStars() {
    if (!S.runSuccess) return 0;
    const total = S.queue.length;
    if (S.correct === total && S.hearts >= 2) return 3;
    if (S.correct >= total - 2) return 2;
    return 1;
  }

  function showResult() {
    const stars = computeStars();
    const total = S.queue.length;
    const finalScore = S.score + Math.floor(S.distance);
    els.resultTitle.textContent = S.runSuccess ? '通关成功' : '挑战失败';
    let starHtml = '';
    for (let i = 0; i < 3; i++) {
      starHtml += '<span class="' + (i < stars ? 'lit' : '') + '">★</span>';
    }
    els.resultStars.innerHTML = starHtml;
    els.resultScore.textContent = finalScore;
    els.resultCorrect.textContent = S.correct + ' / ' + total;
    els.resultCombo.textContent = S.maxCombo;
    els.resultHearts.textContent = Math.max(0, S.hearts) + ' / ' + HEARTS_MAX;

    els.wrongReview.hidden = S.wrongList.length === 0;
    els.wrongList.innerHTML = '';
    S.wrongList.forEach(function (item) {
      const li = document.createElement('li');
      li.textContent = item.en + ' ' + item.zh + '：你选了「' + item.chosen + '」，正确「' + item.correctText + '」';
      els.wrongList.appendChild(li);
    });

    const builtinIdx = LEVELS.findIndex(function (l) { return l.id === S.level.id; });
    if (S.runSuccess && builtinIdx >= 0) {
      saveProgress(S.level.id, stars);
      const next = LEVELS[builtinIdx + 1];
      els.nextBtn.hidden = !next;
      els.nextBtn.textContent = next ? '下一关' : '返回菜单';
    } else {
      els.nextBtn.hidden = true;
    }
    els.hud.hidden = true;
    els.resultScreen.hidden = false;
  }

  function goMenu() {
    S.phase = 'menu';
    entities.slice().forEach(removeEntity);
    entities = [];
    playerGroup.visible = false;
    els.hud.hidden = true;
    els.pauseScreen.hidden = true;
    els.resultScreen.hidden = true;
    renderMenu();
    els.menuScreen.hidden = false;
  }

  function pauseGame() {
    if (S.phase !== 'playing') return;
    S.phase = 'paused';
    els.pauseLevelName.textContent = S.level ? S.level.name : '';
    els.pauseScreen.hidden = false;
  }

  function resumeGame() {
    if (S.phase !== 'paused') return;
    S.phase = 'playing';
    els.pauseScreen.hidden = true;
  }

  let lastHeartsShown = -1;
  let lastComboShown = -1;

  function updateHUD() {
    els.gateProgress.textContent = S.gatesAnswered + ' / ' + S.queue.length;
    els.scoreText.textContent = S.score + Math.floor(S.distance);
    els.distanceText.textContent = Math.floor(S.distance) + 'm';
    if (S.hearts !== lastHeartsShown) {
      let heartHtml = '';
      for (let i = 0; i < HEARTS_MAX; i++) {
        heartHtml += '<svg class="heart' + (i < S.hearts ? '' : ' lost') + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
          '<path d="M12 21s-7.5-4.6-10-9.3C.6 8.6 2.6 5 6 5c2 0 3.4 1.1 4 2 .6-.9 2-2 4-2 3.4 0 5.4 3.6 4 6.7C19.5 16.4 12 21 12 21z"></path></svg>';
      }
      els.hearts.innerHTML = heartHtml;
      lastHeartsShown = S.hearts;
    }
    const showCombo = S.combo >= 2;
    if (showCombo && S.combo !== lastComboShown) {
      els.comboText.textContent = '连击 ×' + S.combo;
      els.comboText.style.animation = 'none';
      void els.comboText.offsetWidth;
      els.comboText.style.animation = '';
    }
    els.comboText.hidden = !showCombo;
    lastComboShown = showCombo ? S.combo : -1;
  }

  function toast(msg, kind) {
    els.toast.textContent = msg;
    els.toast.className = 'toast ' + (kind || '');
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.hidden = true;
    }, 1700);
  }

  // ---------------- update ----------------
  function update(dt) {
    S.runT += dt;
    S.invulnT = Math.max(0, S.invulnT - dt);
    const speedMult = S.testSpeedMult * S.speedFactor;
    const move = S.speed * speedMult * dt;
    S.distance += move;
    S.speed = Math.min(S.level.maxSpeed, S.speed + 0.34 * dt);
    S.speedFactor = Math.min(1, S.speedFactor + 1.6 * dt);

    // player physics
    S.playerX = lerp(S.playerX, LANES[S.laneTarget], 1 - Math.pow(0.001, dt));
    if (!S.grounded) {
      S.vy -= GRAVITY * dt;
      S.y += S.vy * dt;
      if (S.y <= 0) {
        S.y = 0;
        S.vy = 0;
        S.grounded = true;
        S.landT = 1;
      }
    }
    S.landT = Math.max(0, S.landT - dt * 3.2);

    // track segments
    trackGroup.children.forEach(function (seg) {
      if (!seg.userData.segLen) return;
      seg.position.z += move;
      if (seg.position.z > 62) seg.position.z -= seg.userData.span;
    });

    // props & clouds
    propGroups.forEach(function (p) {
      p.position.z += move;
      if (p.position.z > 30) {
        p.position.z -= 132;
        const side = Math.random() < 0.5 ? -1 : 1;
        p.position.x = side * rand(7.2, 16);
        p.rotation.y = rand(-0.3, 0.3);
      }
      if (p.userData.spin) p.userData.spin.rotation.z += dt * 2.4;
      if (p.userData.flag) p.userData.flag.rotation.y = Math.sin(S.runT * 3 + p.position.z) * 0.22;
    });
    cloudGroups.forEach(function (c) {
      c.position.z += move * 0.22;
      if (c.position.z > 22) c.position.z -= 140;
    });

    // spawn
    while (S.eventIndex < S.events.length && S.events[S.eventIndex].d - S.distance < LOOKAHEAD) {
      spawnEntity(S.events[S.eventIndex]);
      S.eventIndex++;
    }

    // entities
    let currentGate = null;
    entities.forEach(function (ent) {
      ent.z += move;
      ent.group.position.z = ent.z;
      if (ent.type === 'gate') {
        const spec = ent.spec;
        const ud = ent.group.userData;
        // 答错后孩子撞上自己选的门，扣生命并让其余门落下
        if (spec.pendingCrash && ent.z >= GATE_CRASH_Z) crashGate(ent);
        const doors = ud.doors;
        let moving = false;
        for (let i = 0; i < doors.length; i++) {
          const target = spec.openLanes && spec.openLanes[i] ? 1 : 0;
          if (ud.openP[i] !== target) {
            const dir = target > ud.openP[i] ? 1 : -1;
            const step = dt * 7;
            ud.openP[i] = dir > 0 ? Math.min(target, ud.openP[i] + step) : Math.max(target, ud.openP[i] - step);
            doors[i].position.y = ud.doorBaseY - ud.openP[i] * 3.4;
            moving = true;
          }
        }
        if (!spec.answered && ent.z > -42 && !currentGate) currentGate = ent;
      }
      if (ent.z > 12) removeEntity(ent);
    });
    entities = entities.filter(function (e) { return !e.removed; });
    S.currentGate = currentGate;

    // collisions are real AABB overlaps: both x and z must touch the body
    const playerHalfW = 0.4;
    const playerHalfD = 0.45;
    entities.forEach(function (ent) {
      if (ent.type === 'gate' && ent.z >= GATE_ANSWER_Z && !ent.spec.answered) {
        resolveGate(ent, S.laneTarget);
      }
      if (ent.type === 'obstacle' && !ent.hit) {
        const dx = Math.abs(S.playerX - LANES[ent.lane]);
        const halfW = ent.kind === 'barrier' ? 0.95 : 0.75;
        const halfD = ent.kind === 'barrier' ? 0.11 : 0.75;
        const overlapping = dx < halfW + playerHalfW && Math.abs(ent.z) < halfD + playerHalfD;
        if (overlapping) {
          if (ent.kind === 'barrier' && S.y > 0.9) {
            ent.hit = true;
          } else if (S.invulnT > 0) {
            ent.hit = true;
          } else {
            hitObstacle(ent);
          }
        }
      }
      if (ent.type === 'finish' && ent.z >= 0 && !ent.done) {
        ent.done = true;
        finishRun(true);
      }
    });

    // player visuals
    playerGroup.position.x = S.playerX;
    playerGroup.position.y = S.y;
    const bob = S.grounded ? Math.sin(S.runT * 11) * 0.045 : 0;
    playerGroup.position.y += bob;
    playerGroup.rotation.z = (LANES[S.laneTarget] - S.playerX) * 0.22;
    playerGroup.rotation.x = S.grounded ? 0 : -0.12;
    const scaleY = (S.grounded ? 1 : 1.07) - S.landT * 0.16;
    playerGroup.scale.set(1, Math.max(0.82, scaleY), 1);
    playerScarf.rotation.y = Math.sin(S.runT * 9) * 0.34;
    playerScarf.position.z = -0.34 + Math.sin(S.runT * 7) * 0.05;
    playerEyes.forEach(function (e) {
      e.scale.y = S.grounded ? 1 : 0.75;
    });

    // camera
    const camX = lerp(camera.position.x, S.playerX * 0.55, 1 - Math.pow(0.001, dt));
    const camY = lerp(camera.position.y, 3.05 + S.speed * 0.045, 1 - Math.pow(0.001, dt));
    camera.position.x = camX;
    camera.position.y = camY;
    camera.position.z = 5.7;
    camera.lookAt(S.playerX * 0.7, 1.05 + S.y * 0.25, -9);
    camera.rotation.z += (S.laneTarget - 1) * 0.045;
    const targetFov = 60 + S.speed * 0.34 + (S.speedFactor < 1 ? 5 : 0);
    camera.fov = lerp(camera.fov, targetFov, 1 - Math.pow(0.001, dt));
    camera.updateProjectionMatrix();

    // hit flash
    if (S.hitFlash > 0) {
      S.hitFlash = Math.max(0, S.hitFlash - dt * 2.2);
      els.hitFlash.hidden = false;
      els.hitFlash.style.opacity = String(S.hitFlash);
    } else {
      els.hitFlash.hidden = true;
    }

    updateParticles(dt);
    if (S.phase === 'playing') updateHUD();
  }

  function updateMenu(dt) {
    menuT += dt;
    camera.position.x = Math.sin(menuT * 0.14) * 4.2;
    camera.position.y = 4.4 + Math.sin(menuT * 0.22) * 0.45;
    camera.position.z = 9.2;
    camera.lookAt(0, 1.15, -14);
    camera.fov = lerp(camera.fov, 58, 0.06);
    camera.updateProjectionMatrix();
    propGroups.forEach(function (p) {
      if (p.userData.spin) p.userData.spin.rotation.z += dt * 1.8;
      if (p.userData.flag) p.userData.flag.rotation.y = Math.sin(menuT * 2 + p.position.z) * 0.2;
    });
    cloudGroups.forEach(function (c) {
      c.position.x += Math.sin(menuT * 0.4 + c.position.y) * 0.004;
    });
    updateParticles(dt);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!lastNow) lastNow = now;
    const dt = Math.min((now - lastNow) / 1000, 0.05);
    lastNow = now;
    if (S.phase === 'playing') update(dt);
    else if (S.phase === 'menu') updateMenu(dt);
    else if (S.phase === 'paused' || S.phase === 'result') updateParticles(dt);
    renderer.render(scene, camera);
  }

  // ---------------- menu ui ----------------
  function renderMenu() {
    customLists = loadImportedLists();
    const progress = loadProgress();
    els.levelGrid.innerHTML = '';
    LEVELS.forEach(function (lv, idx) {
      const locked = progress.unlocked < idx + 1;
      const stars = progress.stars[lv.id] || 0;
      const th = THEMES[lv.themeId];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-card' + (locked ? ' locked' : '');
      card.dataset.id = lv.id;
      card.style.setProperty('--thumb', 'linear-gradient(150deg, ' + th.skyTop + ', ' + th.skyBottom + ')');
      card.style.setProperty('--thumb-code', 'rgba(255,255,255,0.78)');
      let starsHtml = '';
      for (let i = 0; i < 3; i++) {
        starsHtml += '<span class="' + (i < stars ? 'star-on' : 'star-off') + '">' + (i < stars ? '★' : '☆') + '</span>';
      }
      card.innerHTML =
        '<div class="level-meta"><span class="level-code">LEVEL ' + (idx + 1) + '</span><span class="stars">' + starsHtml + '</span></div>' +
        '<div><h3>' + lv.name + '</h3>' +
        '<div class="level-sub">' + lv.words.length + ' 个单词 · 速度 ' + lv.baseSpeed + '</div>' +
        (locked ? '<div class="level-lock">通关上一关解锁</div>' : '') +
        '</div>';
      card.addEventListener('click', function () {
        if (locked) return;
        selectLevel(lv.id);
      });
      els.levelGrid.appendChild(card);
    });
    // 默认选中第一个已解锁关卡，进页面即可直接开跑
    els.importGrid.innerHTML = '';

    els.importSection.hidden = customLists.length === 0;
    els.importGrid.innerHTML = '';
    customLists.forEach(function (list) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'import-card';
      card.dataset.id = list.id;
      card.innerHTML = '<h4>' + list.name + '</h4><p>' + list.words.length + ' 个单词</p>';
      card.addEventListener('click', function () {
        selectLevel(list.id);
      });
      els.importGrid.appendChild(card);
    });
    selectedId = null;
    els.startBtn.disabled = true;
    const firstUnlocked = els.levelGrid.querySelector('.level-card:not(.locked)');
    if (firstUnlocked) selectLevel(firstUnlocked.dataset.id);
  }

  function selectLevel(id) {
    selectedId = id;
    els.startBtn.disabled = false;
    els.levelGrid.querySelectorAll('.level-card').forEach(function (c) {
      c.classList.toggle('selected', c.dataset.id === id);
    });
    els.importGrid.querySelectorAll('.import-card').forEach(function (c) {
      c.classList.toggle('selected', c.dataset.id === id);
    });
  }

  // ---------------- input ----------------
  function onKeyDown(e) {
    if (e.repeat) return;
    const code = e.code;
    if (S.phase === 'playing') {
      if (code === 'ArrowLeft' || code === 'KeyA') {
        changeLane(-1);
        e.preventDefault();
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        changeLane(1);
        e.preventDefault();
      } else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        tryJump();
        e.preventDefault();
      } else if (code === 'Escape' || code === 'KeyP') {
        pauseGame();
        e.preventDefault();
      }
      ensureAudio();
    } else if (S.phase === 'menu') {
      if (code === 'Enter' && selectedId) {
        ensureAudio();
        startGame(selectedId);
        e.preventDefault();
      }
    } else if (S.phase === 'paused') {
      if (code === 'Escape' || code === 'KeyP') {
        resumeGame();
        e.preventDefault();
      }
    }
  }

  const touch = {
    x0: 0,
    y0: 0,
    t0: 0,
    lastMove: 0,
    active: false
  };

  function onTouchStart(e) {
    if (S.phase !== 'playing') return;
    ensureAudio();
    touch.x0 = e.touches[0].clientX;
    touch.y0 = e.touches[0].clientY;
    touch.t0 = Date.now();
    touch.lastMove = 0;
    touch.active = true;
  }

  function onTouchMove(e) {
    if (!touch.active || S.phase !== 'playing') return;
    const now = Date.now();
    const x = e.touches[0].clientX;
    const y = e.touches[0].clientY;
    const dx = x - touch.x0;
    const dy = y - touch.y0;
    if (now - touch.lastMove > 170 && Math.abs(dx) > 28) {
      changeLane(dx > 0 ? 1 : -1);
      touch.lastMove = now;
      touch.x0 = x;
      touch.y0 = y;
    } else if (dy < -34) {
      tryJump();
      touch.lastMove = now;
      touch.y0 = y;
    }
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) e.preventDefault();
  }

  function onTouchEnd(e) {
    if (!touch.active) return;
    touch.active = false;
    if (S.phase !== 'playing') return;
    const t = e.changedTouches[0];
    const dt = Date.now() - touch.t0;
    const dx = t.clientX - touch.x0;
    const dy = t.clientY - touch.y0;
    if (dt < 280 && Math.abs(dx) < 16 && Math.abs(dy) < 16) tryJump();
  }

  // ---------------- debug api ----------------
  window.__DASH3D__ = {
    getState: function () {
      return {
        phase: S.phase,
        levelId: S.level ? S.level.id : null,
        levelName: S.level ? S.level.name : '',
        lane: S.laneTarget,
        playerX: S.playerX,
        y: S.y,
        grounded: S.grounded,
        speed: S.speed,
        distance: S.distance,
        score: S.score + Math.floor(S.distance),
        hearts: S.hearts,
        invulnT: S.invulnT,
        combo: S.combo,
        correct: S.correct,
        gatesTotal: S.queue.length,
        gatesAnswered: S.gatesAnswered,
        runSuccess: S.runSuccess,
        wrongList: S.wrongList.slice()
      };
    },
    start: function (id) {
      startGame(id);
    },
    moveLane: function (d) {
      if (S.phase === 'playing') changeLane(d);
    },
    jump: function () {
      if (S.phase === 'playing') tryJump();
    },
    setSpeed: function (mult) {
      S.testSpeedMult = clamp(mult || 1, 0.5, 12);
    },
    getCurrentGate: function () {
      const g = S.currentGate;
      if (!g || !g.spec || g.spec.answered) return null;
      return {
        prompt: g.spec.prompt,
        direction: g.spec.direction,
        options: g.spec.options.map(function (o) {
          return { text: o.text, lane: o.lane, correct: o.correct };
        }),
        correctLane: g.spec.correctLane,
        z: g.z
      };
    },
    getNearestObstacle: function () {
      let best = null;
      entities.forEach(function (ent) {
        if (ent.type !== 'obstacle' || ent.hit) return;
        if (ent.z < -8 || ent.z > 2) return;
        if (!best || ent.z > best.z) {
          best = { lane: ent.lane, kind: ent.kind, z: ent.z };
        }
      });
      return best;
    },
    getObstacles: function () {
      const out = [];
      entities.forEach(function (ent) {
        if (ent.type !== 'obstacle' || ent.hit) return;
        if (ent.z < -70 || ent.z > 2) return;
        out.push({ lane: ent.lane, kind: ent.kind, z: ent.z });
      });
      return out;
    },
    getSpeed: function () {
      return S.speed * S.testSpeedMult * S.speedFactor;
    },
    sampleCanvas: function () {
      renderer.render(scene, camera);
      const gl = renderer.getContext();
      const w = els.canvas.width;
      const h = els.canvas.height;
      const px = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let sum = 0;
      let min = 255;
      let max = 0;
      let non = 0;
      let count = 0;
      for (let i = 0; i < px.length; i += 64) {
        const v = px[i];
        sum += v;
        count++;
        if (v < min) min = v;
        if (v > max) max = v;
        if (v > 8) non++;
      }
      return {
        w: w,
        h: h,
        avg: count ? sum / count : 0,
        min: min,
        max: max,
        non: count ? non / count : 0
      };
    }
  };

  // ---------------- boot ----------------
  window.addEventListener('resize', function () {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });

  document.addEventListener('keydown', onKeyDown);
  els.canvas.addEventListener('touchstart', onTouchStart, { passive: true });
  els.canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  els.canvas.addEventListener('touchend', onTouchEnd, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && S.phase === 'playing') pauseGame();
  });

  els.startBtn.addEventListener('click', function () {
    if (!selectedId) return;
    ensureAudio();
    startGame(selectedId);
  });
  els.soundBtn.addEventListener('click', function () {
    audio.muted = !audio.muted;
    els.soundBtn.textContent = audio.muted ? '音效 关' : '音效 开';
  });
  els.pauseBtn.addEventListener('click', pauseGame);
  els.resumeBtn.addEventListener('click', resumeGame);
  els.restartBtn.addEventListener('click', function () {
    if (S.level) startGame(S.level.id);
  });
  els.quitBtn.addEventListener('click', goMenu);
  els.retryBtn.addEventListener('click', function () {
    if (S.level) startGame(S.level.id);
  });
  els.nextBtn.addEventListener('click', function () {
    if (!S.level) return;
    const idx = LEVELS.findIndex(function (l) { return l.id === S.level.id; });
    const next = LEVELS[idx + 1];
    if (next) startGame(next.id);
    else goMenu();
  });
  els.menuBtn.addEventListener('click', goMenu);

  initThree();
  applyTheme(THEMES.L1);
  initParticles();
  buildPlayer();
  renderMenu();
  S.phase = 'menu';
  els.menuScreen.hidden = false;
  requestAnimationFrame(function (now) {
    lastNow = now;
    requestAnimationFrame(frame);
  });
})();
