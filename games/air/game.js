'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const uid = () => 'q-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

  const CAT_ORDER = ['ice', 'words', 'habits'];
  const CATS = {
    ice: { key: 'ice', tag: '一类', name: '互相了解', full: '一类 · 互相了解', color: '#3ee6ff' },
    words: { key: 'words', tag: '二类', name: '简单单词', full: '二类 · 简单单词', color: '#ffd166' },
    habits: { key: 'habits', tag: '三类', name: '学习习惯与方法', full: '三类 · 学习习惯与方法', color: '#ff7a6b' }
  };
  const DIFFS = {
    1: { name: '简单', color: '#5eea8d' },
    2: { name: '中等', color: '#ffd166' },
    3: { name: '较难', color: '#ff7a6b' }
  };

  const POWERUPS = {
    life: { label: '命', color: '#5eea8d', name: '生命 +1' },
    clear: { label: '清', color: '#3ee6ff', name: '清屏' },
    score: { label: '分', color: '#ffd166', name: '分数 +500' },
    shield: { label: '盾', color: '#b38bff', name: '护盾 5 秒' }
  };

  const SAMPLE_QUESTIONS = [
    { id: 'sample-ice-1', category: 'ice', mode: 'open', text: '你叫什么名字？请用英语介绍一下自己。', options: [], answer: -1 },
    { id: 'sample-ice-2', category: 'ice', mode: 'open', text: '你最喜欢什么颜色？What is your favorite color?', options: [], answer: -1 },
    { id: 'sample-ice-3', category: 'ice', mode: 'open', text: '你周末喜欢做什么？What do you like to do on weekends?', options: [], answer: -1 },
    { id: 'sample-ice-4', category: 'ice', mode: 'open', text: '你养过宠物吗？What pet do you have?', options: [], answer: -1 },
    { id: 'sample-ice-5', category: 'ice', mode: 'open', text: '你最喜欢什么动画片或电影？', options: [], answer: -1 },
    { id: 'sample-ice-6', category: 'ice', mode: 'open', text: '你最喜欢哪一门课？Which subject do you like best?', options: [], answer: -1 },
    { id: 'sample-words-1', category: 'words', mode: 'choice', text: 'apple 的意思是？', options: ['苹果', '香蕉', '橘子', '葡萄'], answer: 0 },
    { id: 'sample-words-2', category: 'words', mode: 'choice', text: 'dog 的意思是？', options: ['猫', '狗', '鸟', '鱼'], answer: 1 },
    { id: 'sample-words-3', category: 'words', mode: 'choice', text: 'run 的意思是？', options: ['走', '跑', '跳', '坐'], answer: 1 },
    { id: 'sample-words-4', category: 'words', mode: 'choice', text: 'red 的意思是？', options: ['蓝色', '绿色', '红色', '黄色'], answer: 2 },
    { id: 'sample-words-5', category: 'words', mode: 'choice', text: 'book 的意思是？', options: ['书', '笔', '书包', '桌子'], answer: 0 },
    { id: 'sample-words-6', category: 'words', mode: 'choice', text: 'school 的意思是？', options: ['医院', '学校', '商店', '公园'], answer: 1 },
    { id: 'sample-words-7', category: 'words', mode: 'choice', text: 'happy 的意思是？', options: ['生气的', '难过的', '高兴的', '累的'], answer: 2 },
    { id: 'sample-words-8', category: 'words', mode: 'choice', text: 'water 的意思是？', options: ['水', '牛奶', '果汁', '茶'], answer: 0 },
    { id: 'sample-habits-1', category: 'habits', mode: 'choice', text: '记单词最有效的方法是？', options: ['死记硬背', '结合例句和场景使用', '只看不读', '考试前突击'], answer: 1 },
    { id: 'sample-habits-2', category: 'habits', mode: 'choice', text: '每天学英语多少时间比较现实？', options: ['10-20 分钟坚持每天', '一次两小时，每周一次', '等有空再说', '从不学'], answer: 0 },
    { id: 'sample-habits-3', category: 'habits', mode: 'choice', text: '上课遇到不认识的单词怎么办？', options: ['马上打断老师', '先猜意思再查证', '直接跳过', '抄下来再也不看'], answer: 1 },
    { id: 'sample-habits-4', category: 'habits', mode: 'choice', text: '朗读英语课文的好处是？', options: ['没有好处', '练习语音和语感', '浪费时间', '只对考试有用'], answer: 1 },
    { id: 'sample-habits-5', category: 'habits', mode: 'choice', text: '背单词时应该怎么做？', options: ['只记拼写不记意思', '结合读音、意思和例句', '只写不读', '一次背一百个'], answer: 1 },
    { id: 'sample-habits-6', category: 'habits', mode: 'choice', text: '怎样复习英语比较高效？', options: ['只考前看一遍', '每隔一段时间小复习', '从不复习', '只看难题'], answer: 1 }
  ];

  const QS_KEY = 'qa-air-strike-questions-v1';
  const SET_KEY = 'qa-air-strike-settings-v1';
  const BEST_KEY = 'qa-air-strike-best-v1';

  const DEFAULT_SETTINGS = {
    count: 8,
    lives: 5,
    timeSec: 15,
    mode: 'mix',
    cats: { ice: true, words: true, habits: true },
    sfx: true,
    bgm: true,
    sfxVol: 0.8,
    bgmVol: 0.45,
    bgmTrack: 'pizza',
    screenScale: 1,
    autoFullscreen: true
  };

  const ASSET_IMAGES = {
    player: 'assets/sprites/player.png',
    laser: 'assets/sprites/laser.png',
    laserBeam: 'assets/sprites/laser_beam.png',
    engine: 'assets/sprites/engine.png',
    life: 'assets/sprites/life.png',
    ufo: 'assets/sprites/enemies/ufo.png',
    enemyBlack1: 'assets/sprites/enemies/black_1.png',
    enemyBlack2: 'assets/sprites/enemies/black_2.png',
    enemyBlue1: 'assets/sprites/enemies/blue_1.png',
    enemyGreen1: 'assets/sprites/enemies/green_1.png',
    enemyRed1: 'assets/sprites/enemies/red_1.png',
    enemyRed2: 'assets/sprites/enemies/red_2.png',
    space: 'assets/backgrounds/space.png',
    fire1: 'assets/particles/fire_1.png',
    fire2: 'assets/particles/fire_2.png',
    smoke1: 'assets/particles/smoke_1.png',
    smoke2: 'assets/particles/smoke_2.png',
    spark1: 'assets/particles/spark_1.png',
    spark2: 'assets/particles/spark_2.png',
    flare: 'assets/particles/flare_1.png',
    glow: 'assets/particles/glow_1.png',
    star: 'assets/particles/star_1.png',
    muzzle1: 'assets/particles/muzzle_1.png',
    muzzle2: 'assets/particles/muzzle_2.png'
  };

  const AUDIO_FILES = {
    click: 'assets/audio/click.ogg',
    correct: 'assets/audio/correct.ogg',
    wrong: 'assets/audio/wrong.ogg',
    tick: 'assets/audio/tick.ogg',
    question: 'assets/audio/question.ogg',
    select: 'assets/audio/select.ogg',
    hit: 'assets/audio/hit.ogg',
    explode: 'assets/audio/explode.ogg',
    glass: 'assets/audio/glass.ogg',
    boom: 'assets/audio/boom.ogg'
  };

  const BGM_TRACKS = {
    nes: { name: '8-bit 电玩', src: 'assets/audio/bgm_nes.mp3' },
    pizza: { name: '街机 Arcade', src: 'assets/audio/bgm_pizza.mp3' },
    sax: { name: '星际漫游', src: 'assets/audio/bgm_sax.ogg' },
    steel: { name: '深空战舰', src: 'assets/audio/bgm_steel.ogg' },
    hit: { name: '自由律动', src: 'assets/audio/bgm_hit.mp3' }
  };

  for (const q of SAMPLE_QUESTIONS) {
    if (q.difficulty === undefined) {
      q.difficulty = q.category === 'ice' ? 1 : q.category === 'words' ? 2 : 3;
    }
  }

  const W = 1600;
  const H = 900;

  // ---------- storage ----------
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // storage unavailable: game still works for this session
    }
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizeQuestions(list) {
    return list.map((q) => {
      const n = Number(q.difficulty);
      const difficulty = n === 1 || n === 2 || n === 3 ? n : (q.category === 'ice' ? 1 : q.category === 'words' ? 2 : 3);
      return Object.assign({}, q, { difficulty });
    });
  }

  let questions = loadJSON(QS_KEY, null);
  if (!Array.isArray(questions)) questions = clone(SAMPLE_QUESTIONS);
  else questions = normalizeQuestions(questions);
  let settings = Object.assign({}, DEFAULT_SETTINGS, loadJSON(SET_KEY, {}));
  settings.cats = Object.assign({}, DEFAULT_SETTINGS.cats, settings.cats || {});

  function saveQuestions() {
    saveJSON(QS_KEY, questions);
  }

  function saveSettings() {
    saveJSON(SET_KEY, settings);
  }

  // ---------- asset preload ----------
  const images = {};
  let imagesTotal = Object.keys(ASSET_IMAGES).length;
  let imagesLoaded = 0;

  function preloadImages() {
    for (const key of Object.keys(ASSET_IMAGES)) {
      const img = new Image();
      img.onload = onImageDone;
      img.onerror = onImageDone;
      img.src = ASSET_IMAGES[key];
      images[key] = img;
    }
  }

  function onImageDone() {
    imagesLoaded += 1;
    const pct = Math.round((imagesLoaded / imagesTotal) * 100);
    $('loadBar').style.width = pct + '%';
    $('loadText').textContent = pct + '%';
    if (imagesLoaded >= imagesTotal) {
      setTimeout(() => {
        $('loaderOverlay').hidden = true;
      }, 220);
    }
  }

  // ---------- audio ----------
  const AudioSys = {
    ctx: null,
    nodes: {},
    bgmNodes: {},
    bgmNode: null,
    fadeTimers: new Map(),

    ensureCtx() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },

    init() {
      for (const name of Object.keys(AUDIO_FILES)) {
        const a = new Audio(AUDIO_FILES[name]);
        a.preload = 'auto';
        this.nodes[name] = a;
      }
      for (const key of Object.keys(BGM_TRACKS)) {
        const a = new Audio(BGM_TRACKS[key].src);
        a.loop = true;
        // 只预加载当前选中的曲目，其余曲目切过去时再加载，避免首屏一次性下载近 10MB 音频
        a.preload = key === settings.bgmTrack ? 'auto' : 'none';
        this.bgmNodes[key] = a;
      }
      this.bgmNode = this.bgmNodes[settings.bgmTrack] || this.bgmNodes.nes;
      this.applyVolumes();
    },

    setBgmTrack(key) {
      const next = this.bgmNodes[key] || this.bgmNodes.nes;
      const same = settings.bgmTrack === key;
      settings.bgmTrack = key;
      saveSettings();
      if (!same) this._crossfadeTo(next);
      else this._ensurePlaying(next);
    },

    _ensureLoaded(node) {
      if (!node) return;
      if (node.preload !== 'auto' || node.readyState === 0) {
        node.preload = 'auto';
        try { node.load(); } catch (e) { /* ignore */ }
      }
    },

    // 统一、平滑的曲目过渡：旧曲渐隐的同时新曲渐入（同一时长 + 缓动），避免叠加或断档
    _crossfadeTo(next) {
      if (!next) return;
      this._ensureLoaded(next);
      const old = this.bgmNode;
      if (old === next) { this._ensurePlaying(next); return; }
      if (!settings.bgm) {
        this.bgmNode = next;
        this.fadeTo(next, clamp(settings.bgmVol, 0, 1), 0.35);
        return;
      }
      const target = clamp(settings.bgmVol, 0, 1);
      const dur = 0.55; // 对称交叉淡化时长
      // 旧曲若确实在播，则同步渐隐到停；否则直接切
      const oldActive = old && !old.paused;
      this.bgmNode = next;
      if (old && oldActive) {
        this.fadeTo(old, 0, dur, () => {
          try { old.pause(); } catch (e) { /* ignore */ }
        });
      }
      // 新曲从 0 开始淡入，与旧曲淡出形成真正的交叉淡化
      next.volume = 0;
      try {
        if (next.paused) {
          next.currentTime = 0;
          const p = next.play();
          if (p && p.catch) p.catch(() => {});
        }
      } catch (e) { /* ignore */ }
      this.fadeTo(next, target, dur);
    },

    _ensurePlaying(node) {
      if (!settings.bgm || !node) return;
      this._ensureLoaded(node);
      try {
        if (node.paused) {
          node.currentTime = 0;
          const p = node.play();
          if (p && p.catch) p.catch(() => {});
        }
      } catch (e) { /* ignore */ }
      this.fadeTo(node, clamp(settings.bgmVol, 0, 1), 0.4);
    },

    fadeTo(node, target, dur, onDone) {
      // 每个节点独立的淡入/淡出定时器（用 Map 以对象身份作键，避免音频元素被转成同一字符串键导致互相覆盖）
      if (this.fadeTimers.has(node)) clearInterval(this.fadeTimers.get(node));
      const start = node.volume;
      const t0 = performance.now();
      const timer = setInterval(() => {
        // smoothstep 缓动：起止更柔和，淡入淡出更自然不机械
        const raw = clamp((performance.now() - t0) / (dur * 1000), 0, 1);
        const e = raw * raw * (3 - 2 * raw);
        node.volume = start + (target - start) * e;
        if (raw >= 1) {
          clearInterval(timer);
          this.fadeTimers.delete(node);
          if (onDone) onDone();
        }
      }, 30);
      this.fadeTimers.set(node, timer);
    },

    _cancelAllFades() {
      for (const timer of this.fadeTimers.values()) clearInterval(timer);
      this.fadeTimers.clear();
    },

    applyVolumes() {
      for (const name of Object.keys(this.nodes)) {
        this.nodes[name].volume = clamp(settings.sfxVol, 0, 1);
      }
      const target = clamp(settings.bgmVol, 0, 1);
      for (const key of Object.keys(this.bgmNodes)) {
        const node = this.bgmNodes[key];
        // 正在渐隐/渐入的节点不要被打断，其余统一音量
        if (this.fadeTimers.has(node) || node === this.bgmNode) continue;
        node.volume = target;
      }
    },

    play(name) {
      if (!settings.sfx) return;
      if (name === 'laser') {
        this.synthLaser();
        return;
      }
      if (name === 'beam') {
        this.synthBeam();
        return;
      }
      if (name === 'applause') {
        this.synthFanfare();
        return;
      }
      const a = this.nodes[name];
      if (!a) return;
      try {
        a.currentTime = 0;
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
      } catch (e) {
        // ignore autoplay restrictions; sounds resume after user interaction
      }
    },

    startBgm(forceFade) {
      if (!settings.bgm || !this.bgmNode) return;
      this._ensureLoaded(this.bgmNode);
      const target = clamp(settings.bgmVol, 0, 1);
      if (forceFade || this.bgmNode.paused) {
        this.bgmNode.volume = 0;
        const p = this.bgmNode.play();
        if (p && p.catch) p.catch(() => {});
        this.fadeTo(this.bgmNode, target, 0.6);
      } else {
        this.bgmNode.volume = target;
      }
    },

    stopBgm() {
      const node = this.bgmNode;
      if (!node) return;
      this.fadeTo(node, 0, 0.4, () => {
        try {
          node.pause();
          node.currentTime = 0;
        } catch (e) {
          // ignore
        }
      });
    },

    hardPause() {
      this._cancelAllFades();
      // 暂停当前播放的 BGM 节点
      const cur = this.bgmNode;
      for (const key of Object.keys(this.bgmNodes)) {
        const node = this.bgmNodes[key];
        if (!node.paused && (!cur || node === cur)) {
          try {
            node.pause();
          } catch (e) {
            // ignore
          }
        }
      }
    },

    _crossfade(next) {
      this._crossfadeTo(next || this.bgmNode);
    },

    playTemporary(key) {
      if (!settings.bgm) return;
      this._crossfadeTo(this.bgmNodes[key] || this.bgmNodes.nes);
    },

    restoreBgm() {
      if (!settings.bgm) return;
      this._crossfadeTo(this.bgmNodes[settings.bgmTrack] || this.bgmNodes.nes);
    },

    synthLaser() {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(920, t);
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.14);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    },

    synthBeam() {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(120, t);
      osc.frequency.exponentialRampToValueAtTime(1500, t + 0.55);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.3, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.75);

      const noise = ctx.createBufferSource();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      noise.buffer = buf;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.18, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      noise.connect(ng);
      ng.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.62);
    },

    synthCombo(combo) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const base = 320 + Math.min(combo, 12) * 55;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.8, t + 0.2);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    },

    synthFanfare() {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      // 上行大调琶音 C5-E5-G5-C6，胜利感
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const start = t + 0.02;
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, start + i * 0.09);
        const env = gain.gain;
        env.setValueAtTime(0.0001, start + i * 0.09);
        env.exponentialRampToValueAtTime(0.2, start + i * 0.09 + 0.02);
        env.exponentialRampToValueAtTime(0.0001, start + i * 0.09 + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start + i * 0.09);
        osc.stop(start + i * 0.09 + 0.52);
      });
    }
  };

  // ---------- views ----------
  function showView(id) {
    document.querySelectorAll('.view').forEach((v) => {
      v.hidden = v.id !== id;
    });
  }

  // ---------- setup view ----------
  function renderCatCounts() {
    for (const key of CAT_ORDER) {
      const n = questions.filter((q) => q.category === key).length;
      $('catCount' + key.charAt(0).toUpperCase() + key.slice(1)).textContent = n;
    }
  }

  function updateMission() {
    const activeCats = settings.mode === 'ice' ? ['ice'] : CAT_ORDER;
    const pool = questions.filter((q) => activeCats.includes(q.category));
    $('totalCountText').textContent = settings.count;
    $('totalLivesText').textContent = settings.lives;
    $('totalTimeText').textContent = settings.timeSec + 's';
    const note = settings.mode === 'ice'
      ? (pool.length ? '互相了解 · ' + pool.length + ' 题' : '互相了解题目为空，请先添加')
      : (pool.length ? '可用题目 ' + pool.length + ' 题 · 三类合卷混合抽题' : '题库为空，请先到题库管理添加题目');
    $('bankNote').textContent = note;
    $('startBtn').disabled = pool.length === 0;
    document.querySelectorAll('#countChips .chip').forEach((c) => {
      c.classList.toggle('active', Number(c.dataset.count) === settings.count);
    });
    document.querySelectorAll('#timeChips .chip').forEach((c) => {
      c.classList.toggle('active', Number(c.dataset.time) === settings.timeSec);
    });
    document.querySelectorAll('#modeChips .chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.mode === settings.mode);
    });
    $('livesVal').textContent = settings.lives;
    $('sfxToggle').checked = settings.sfx;
    $('bgmToggle').checked = settings.bgm;
    $('bgmSelect').value = settings.bgmTrack;
    $('screenScale').value = String(settings.screenScale);
    $('autoFullscreen').checked = settings.autoFullscreen;
    $('sfxVol').value = Math.round(settings.sfxVol * 100);
    $('bgmVol').value = Math.round(settings.bgmVol * 100);
    saveSettings();
  }

  function bindSetup() {
    $('countChips').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      settings.count = Number(chip.dataset.count);
      updateMission();
      AudioSys.play('click');
    });
    $('timeChips').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      settings.timeSec = Number(chip.dataset.time);
      updateMission();
      AudioSys.play('click');
    });
    $('modeChips').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      settings.mode = chip.dataset.mode === 'ice' ? 'ice' : 'mix';
      updateMission();
      AudioSys.play('click');
    });
    $('livesMinus').addEventListener('click', () => {
      settings.lives = clamp(settings.lives - 1, 2, 8);
      updateMission();
      AudioSys.play('click');
    });
    $('livesPlus').addEventListener('click', () => {
      settings.lives = clamp(settings.lives + 1, 2, 8);
      updateMission();
      AudioSys.play('click');
    });
    $('sfxToggle').addEventListener('change', () => {
      settings.sfx = $('sfxToggle').checked;
      updateMission();
      if (settings.sfx) AudioSys.play('click');
    });
    $('bgmToggle').addEventListener('change', () => {
      settings.bgm = $('bgmToggle').checked;
      updateMission();
      if (settings.bgm) AudioSys.startBgm();
      else AudioSys.stopBgm();
    });
    $('bgmSelect').addEventListener('change', () => {
      AudioSys.setBgmTrack($('bgmSelect').value);
    });
    $('screenScale').addEventListener('change', () => {
      settings.screenScale = Number($('screenScale').value) || 1;
      updateMission();
      resizeCanvas();
      AudioSys.play('click');
    });
    $('autoFullscreen').addEventListener('change', () => {
      settings.autoFullscreen = $('autoFullscreen').checked;
      updateMission();
      AudioSys.play('click');
    });
    $('sfxVol').addEventListener('input', () => {
      settings.sfxVol = Number($('sfxVol').value) / 100;
      updateMission();
      AudioSys.applyVolumes();
    });
    $('bgmVol').addEventListener('input', () => {
      settings.bgmVol = Number($('bgmVol').value) / 100;
      updateMission();
      AudioSys.applyVolumes();
    });
    $('startBtn').addEventListener('click', () => {
      AudioSys.ensureCtx();
      startGame();
    });
    // 主菜单「题库管理」进入题库编辑器
    $('menuBank').addEventListener('click', () => {
      AudioSys.play('click');
      showView('editorView');
      renderEditor();
    });
    $('fullscreenBtn').addEventListener('click', toggleFullscreen);
  }

  // ---------- 3A 主菜单：左右面板切换 + 右侧动态预览(attract) ----------
  let activeMenuPanel = 'home';
  const STAGE_IDS = { home: 'stageHome', settings: 'stageSettings', help: 'stageHelp' };

  function setMenuPanel(panel) {
    if (panel === 'bank') {
      AudioSys.play('click');
      showView('editorView');
      renderEditor();
      return;
    }
    if (!STAGE_IDS[panel]) return;
    activeMenuPanel = panel;
    for (const key of Object.keys(STAGE_IDS)) {
      const st = $(STAGE_IDS[key]);
      if (st) st.classList.toggle('is-active', key === panel);
    }
    document.querySelectorAll('#setupView .rail-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.panel === panel);
    });
    AudioSys.play('click');
  }

  function bindMenu() {
    document.querySelectorAll('#setupView .rail-item').forEach((b) => {
      b.addEventListener('click', () => setMenuPanel(b.dataset.panel));
    });
    if ($('settingsBackBtn')) $('settingsBackBtn').addEventListener('click', () => setMenuPanel('home'));
    if ($('helpBackBtn')) $('helpBackBtn').addEventListener('click', () => setMenuPanel('home'));
    startMenuPreview();
  }

  // 右侧战场动态预览：星空 + 飘落敌机 + 战机 + 光束(仅主画面显示时运行)
  // ---------- 3A 主菜单右侧动态背景（精致 attract 战斗场面） ----------
  let menuPreviewRAF = 0;
  const ENEMY_KEYS = ['enemyRed1', 'enemyBlue1', 'enemyGreen1', 'enemyBlack1', 'ufo'];
  const attract = { stars: [], dust: [], enemies: [], bolts: [], puffs: [], meteors: [], fire: 0, nextSpawn: 0, nextMeteor: 2, t: 0 };

  function seedMenuScene() {
    attract.stars = []; attract.dust = [];
    for (let i = 0; i < 170; i++) {
      attract.stars.push({ x: rand(0, 1), y: rand(0, 1), z: rand(0.25, 1), tw: rand(0, 6.28), sp: rand(0.006, 0.03) });
    }
    for (let i = 0; i < 26; i++) {
      attract.dust.push({ x: rand(0, 1), y: rand(0, 1), r: rand(0.8, 2.6), a: rand(0.04, 0.2), vx: rand(-6, 6) / 1e4, vy: rand(8, 30) / 1e4, ph: rand(0, 6.28) });
    }
    attract.enemies = []; attract.bolts = []; attract.puffs = []; attract.meteors = [];
    attract.fire = rand(0.6, 1.4); attract.nextSpawn = 0.2;
  }

  // 轻微缓动，用于引擎光/星云脉动
  const ease01 = (x) => x * x * (3 - 2 * x);

  function startMenuPreview() {
    const cvs = $('menuCanvas');
    if (!cvs) return;
    seedMenuScene();
    cancelAnimationFrame(menuPreviewRAF);
    const ctx = cvs.getContext('2d');
    const imgOK = (k) => { const i = images[k]; return i && i.complete && i.width > 0; };

    function explode(x, y, hue, count) {
      const n = count || 14;
      for (let i = 0; i < n; i++) {
        const ang = rand(0, Math.PI * 2), spd = rand(0.4, 2.6);
        attract.puffs.push({
          kind: 'spark', x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          hue, r: rand(1.6, 4), t: 0, dur: rand(0.5, 1)
        });
      }
    }

    function tick(now) {
      menuPreviewRAF = requestAnimationFrame(tick);
      const view = $('setupView');
      const home = $('stageHome');
      if (!view || view.hidden) return;
      if (!home || !home.classList.contains('is-active')) return;
      const W = cvs.width, H = cvs.height;
      const t = now / 1000;
      attract.t = t;
      const PX = W, PY = H;

      // ===== 1. 深空底色 =====
      const bg = ctx.createLinearGradient(0, 0, 0, PY);
      bg.addColorStop(0, '#07041c');
      bg.addColorStop(0.5, '#150d3d');
      bg.addColorStop(1, '#040210');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, PX, PY);

      // ===== 2. 缓慢飘动的星云云带（additive） =====
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const neb = [
        { x: 0.74, y: 0.22, r: 0.5, hue: '74,92,255', dr: 0.02, pulse: 0.05 },
        { x: 0.22, y: 0.68, r: 0.42, hue: '42,208,255', dr: -0.025, pulse: 0.04 },
        { x: 0.52, y: 0.5, r: 0.6, hue: '168,120,255', dr: 0.012, pulse: 0.03 }
      ];
      for (let i = 0; i < neb.length; i++) {
        const n = neb[i];
        const cx = n.x * PX + Math.sin(t * 0.12 + i * 2.1) * PX * 0.03;
        const cy = n.y * PY + Math.cos(t * 0.09 + i) * PY * 0.02;
        const r = n.r * Math.min(PX, PY) * (1 + 0.05 * Math.sin(t * n.pulse + i * 1.7));
        const rad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        rad.addColorStop(0, 'rgba(' + n.hue + ',0.32)');
        rad.addColorStop(0.55, 'rgba(' + n.hue + ',0.10)');
        rad.addColorStop(1, 'rgba(' + n.hue + ',0)');
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, PX, PY);
      }
      ctx.restore();

      // ===== 3. 远景带光环行星（缓慢公转感） =====
      const pl = { x: 0.5 + 0.32 * Math.cos(t * 0.05), y: 0.2 + 0.05 * Math.sin(t * 0.07) };
      const prx = pl.x * PX, pry = pl.y * PY, pr = Math.min(PX, PY) * 0.085;
      // 外层柔光（additive 大晕）
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bigGlow = ctx.createRadialGradient(prx, pry, pr * 0.6, prx, pry, pr * 2.2);
      bigGlow.addColorStop(0, 'rgba(180,160,255,0.18)');
      bigGlow.addColorStop(0.5, 'rgba(120,180,255,0.07)');
      bigGlow.addColorStop(1, 'rgba(120,180,255,0)');
      ctx.fillStyle = bigGlow;
      ctx.fillRect(0, 0, PX, PY);
      ctx.restore();
      // 星体主体
      const body = ctx.createRadialGradient(prx - pr * 0.35, pry - pr * 0.4, pr * 0.1, prx, pry, pr);
      body.addColorStop(0, '#d6c8ff');
      body.addColorStop(0.4, '#7a64d6');
      body.addColorStop(1, '#1f1547');
      ctx.save();
      ctx.beginPath();
      ctx.arc(prx, pry, pr, 0, Math.PI * 2);
      ctx.fillStyle = body;
      ctx.fill();
      // 明暗交界
      const sh = ctx.createRadialGradient(prx - pr * 0.4, pry - pr * 0.4, pr * 0.5, prx, pry, pr * 1.4);
      sh.addColorStop(0, 'rgba(0,0,0,0)');
      sh.addColorStop(1, 'rgba(4,2,18,0.78)');
      ctx.fillStyle = sh;
      ctx.fill();
      // 边缘高光
      ctx.globalCompositeOperation = 'lighter';
      const rim = ctx.createRadialGradient(prx - pr * 0.45, pry - pr * 0.5, pr * 0.6, prx, pry, pr);
      rim.addColorStop(0.85, 'rgba(190,210,255,0)');
      rim.addColorStop(1, 'rgba(190,210,255,0.35)');
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.arc(prx, pry, pr, 0, 6.29);
      ctx.fill();
      ctx.restore();
      // 光环（椭圆描边，轻微倾斜）
      ctx.save();
      ctx.translate(prx, pry);
      ctx.rotate(-0.35 + Math.sin(t * 0.06) * 0.04);
      ctx.scale(1, 0.34);
      ctx.beginPath();
      ctx.arc(0, 0, pr * 1.75, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(140,220,255,0.55)';
      ctx.lineWidth = Math.max(2, pr * 0.10);
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(120,200,255,0.25)';
      ctx.lineWidth = Math.max(5, pr * 0.24);
      ctx.stroke();
      ctx.restore();

      // ===== 4. 分层星场（近处向镜头后方飘移+远处缓慢） =====
      for (const s of attract.stars) {
        const dir = s.z > 0.6 ? 1 : -0.25;          // 近星后退、远星微微前移
        s.y += s.sp * 40 * dir * 0.01;
        s.y = (s.y + 1.05) % 1.05 - 0.025;
        s.x += Math.sin(t * 0.2 + s.tw) * 4e-5;
        const tw = 0.5 + 0.5 * Math.sin(t * 2.4 + s.tw);
        ctx.globalAlpha = (0.2 + 0.55 * s.z) * (0.5 + 0.5 * tw);
        ctx.fillStyle = s.z > 0.8 ? '#eaf6ff' : s.z > 0.5 ? '#9fd4ff' : '#5b78c9';
        const sz = s.z * (s.z > 0.8 ? 2.6 : 1.7);
        ctx.fillRect(s.x * PX, s.y * PY, sz, sz);
      }
      ctx.globalAlpha = 1;

      // ===== 5. 漂浮尘埃微光 =====
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const d of attract.dust) {
        d.x += d.vx; d.y += d.vy;
        if (d.x < 0) d.x = 1; if (d.x > 1) d.x = 0;
        if (d.y < 0) d.y = 1; if (d.y > 1) d.y = 0;
        const tw = 0.6 + 0.4 * Math.sin(t * 1.6 + d.ph);
        ctx.globalAlpha = d.a * tw;
        ctx.fillStyle = '#bcdcff';
        ctx.beginPath();
        ctx.arc(d.x * PX, d.y * PY, d.r, 0, 6.29);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // ===== 5.5 流星划空（additive 拖尾） =====
      attract.nextMeteor -= 1 / 60;
      if (attract.nextMeteor <= 0 && attract.meteors.length < 2) {
        attract.meteors.push({
          x0: rand(-0.1, 0.4), y0: rand(-0.1, 0.15),
          dx: rand(0.5, 1.0), dy: rand(0.35, 0.6), len: rand(0.1, 0.25), life: rand(1.4, 2.2),
          t: 0, hue: Math.random() < 0.5 ? '170,210,255' : '255,200,140'
        });
        attract.nextMeteor = rand(3.5, 7.5);
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = attract.meteors.length - 1; i >= 0; i--) {
        const m = attract.meteors[i];
        m.t += 1 / 60;
        if (m.t > m.life) { attract.meteors.splice(i, 1); continue; }
        const k = m.t / m.life;
        const px2 = (m.x0 + m.dx * m.t) * PX;
        const py2 = (m.y0 + m.dy * m.t) * PY;
        const tx = (m.x0 + m.dx * m.t - m.dx * m.len) * PX;
        const ty = (m.y0 + m.dy * m.t - m.dy * m.len) * PY;
        const grad = ctx.createLinearGradient(tx, ty, px2, py2);
        grad.addColorStop(0, 'rgba(' + m.hue + ',0)');
        grad.addColorStop(0.6, 'rgba(' + m.hue + ',0.6)');
        grad.addColorStop(1, 'rgba(' + m.hue + ',1)');
        ctx.globalAlpha = (1 - k) * 0.9;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px2, py2);
        ctx.stroke();
        // 头光
        ctx.globalAlpha = (1 - k);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(px2, py2, 2, 0, 6.29);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // ===== 6. 敌机：成梯队缓压下压（sprite 为主，含引擎光点） =====
      attract.nextSpawn -= 1 / 60;
      const alive = attract.enemies.filter((e) => !e.dead).length;
      if (attract.nextSpawn <= 0 && alive < 6) {
        const key = ENEMY_KEYS[(Math.random() * ENEMY_KEYS.length) | 0];
        attract.enemies.push({
          key, x: rand(0.12, 0.88), y: -0.08, spd: rand(0.02, 0.038),
          ph: rand(0, 6.28), wobA: rand(0.006, 0.014), wobF: rand(0.8, 1.6), roll: rand(-0.18, 0.18), dead: false, df: 0
        });
        attract.nextSpawn = rand(0.5, 1.1);
      }
      for (let i = attract.enemies.length - 1; i >= 0; i--) {
        const e = attract.enemies[i];
        if (e.dead) { e.df += 1 / 60; if (e.df > 0.45) attract.enemies.splice(i, 1); continue; }
        e.y += e.spd;
        const ex = e.x * PX + Math.sin(t * e.wobF + e.ph) * e.wobA * PX;
        const ey = e.y * PY;
        if (e.y > 1.16) { attract.enemies.splice(i, 1); continue; }
        if (imgOK(e.key)) {
          const im = images[e.key];
          const ew = 78, eh = ew * (im.height / im.width);
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(e.roll);
          ctx.drawImage(im, -ew / 2, -eh / 2, ew, eh);
          ctx.restore();
        }
        // 敌机底部引擎微光
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const eg = ctx.createRadialGradient(ex, ey + 12, 0, ex, ey + 12, 9);
        eg.addColorStop(0, 'rgba(255,120,90,0.5)');
        eg.addColorStop(1, 'rgba(255,120,90,0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(ex, ey + 12, 9, 0, 6.29);
        ctx.fill();
        ctx.restore();
      }

      // ===== 7. 我方战机 + 引擎尾焰 + 炮口光 =====
      const hp = { x: W / 2, y: H * 0.82 + Math.sin(t * 0.9) * 8 };
      let playerW = 0, playerH = 0;
      if (imgOK('player')) {
        const im = images.player;
        playerW = 170; playerH = playerW * (im.height / im.width);
        ctx.save();
        ctx.translate(hp.x, hp.y);
        ctx.shadowColor = 'rgba(62,230,255,0.85)';
        ctx.shadowBlur = 30;
        ctx.drawImage(im, -playerW / 2, -playerH / 2, playerW, playerH);
        ctx.restore();
      }
      // 引擎火焰（闪烁）
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (imgOK('engine')) {
        const im = images.engine;
        const ew = 44 + Math.sin(t * 30) * 6, eh = ew * (im.height / im.width);
        ctx.globalAlpha = 0.9;
        ctx.drawImage(im, hp.x - ew / 2, hp.y + playerH / 2 - 6, ew, eh);
      }
      const flame = ctx.createRadialGradient(hp.x, hp.y + playerH / 2 + 6, 0, hp.x, hp.y + playerH / 2 + 6, 30);
      flame.addColorStop(0, 'rgba(120,255,255,0.85)');
      flame.addColorStop(0.4, 'rgba(62,200,255,0.35)');
      flame.addColorStop(1, 'rgba(62,200,255,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.arc(hp.x, hp.y + playerH / 2 + 6, 30, 0, 6.29);
      ctx.fill();
      ctx.restore();

      // ===== 8. 我方开炮（additive 光束弹 + 命中爆炸） =====
      attract.fire -= 1 / 60;
      if (attract.fire <= 0) {
        attract.bolts.push({ x: hp.x + rand(-4, 4), y: hp.y - playerH / 2, vy: 0.014, len: 0 });
        attract.fire = rand(1.1, 1.9);
        // 炮口后坐火花
        explode(hp.x, hp.y - playerH / 2, '140,255,200', 6);
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = attract.bolts.length - 1; i >= 0; i--) {
        const b = attract.bolts[i];
        b.y -= b.vy;
        b.len = Math.min(1, b.len + 0.25);
        // 命中检测（最近未死亡敌机）
        let hitEnemy = null, hitD = 1e9;
        for (const e of attract.enemies) {
          if (e.dead || e.y <= b.y) continue;
          const ex = e.x * PX + Math.sin(t * e.wobF + e.ph) * e.wobA * PX;
          const ey = e.y * PY;
          const dd = (ex - b.x) * (ex - b.x) + (ey - b.y) * (ey - b.y);
          if (dd < hitD) { hitD = dd; hitEnemy = { e, ex, ey }; }
        }
        if (hitEnemy && hitD < 46 * 46) {
          const { e, ex, ey } = hitEnemy;
          e.dead = true; e.df = 0;
          // 爆炸：冲击环 + 火花 + 金光
          attract.puffs.push({ kind: 'ring', x: ex, y: ey, r: 6, max: 70, hue: '255,205,90', t: 0, dur: 0.45 });
          attract.puffs.push({ kind: 'ring', x: ex, y: ey, r: 2, max: 40, hue: '140,255,200', t: 0, dur: 0.3 });
          explode(ex, ey, '255,190,90', 16);
          explode(ex, ey, '90,230,255', 6);
          attract.bolts.splice(i, 1);
          continue;
        }
        if (b.y < 0.04) {
          attract.puffs.push({ kind: 'ring', x: b.x, y: b.y * PY, r: 4, max: 26, hue: '140,255,200', t: 0, dur: 0.25 });
          attract.bolts.splice(i, 1);
          continue;
        }
        // 画光束弹体（头亮、尾拖光）
        const by = b.y * PY;
        const brad = ctx.createRadialGradient(b.x, by, 0, b.x, by, 26);
        brad.addColorStop(0, 'rgba(150,255,220,0.95)');
        brad.addColorStop(0.25, 'rgba(90,230,255,0.5)');
        brad.addColorStop(1, 'rgba(90,230,255,0)');
        ctx.fillStyle = brad;
        ctx.beginPath();
        ctx.arc(b.x, by, 26, 0, 6.29);
        ctx.fill();
        // 细光束主干
        ctx.fillStyle = 'rgba(230,255,245,0.9)';
        ctx.beginPath();
        ctx.ellipse(b.x, by, 3, 22, 0, 0, 6.29);
        ctx.fill();
      }
      ctx.restore();

      // ===== 9. 爆炸/火花/冲击环 =====
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = attract.puffs.length - 1; i >= 0; i--) {
        const p = attract.puffs[i];
        p.t += 1 / 60;
        if (p.t >= p.dur) { attract.puffs.splice(i, 1); continue; }
        const k = p.t / p.dur;
        if (p.kind === 'ring') {
          const rr = p.r + (p.max - p.r) * ease01(k);
          ctx.globalAlpha = (1 - k) * 0.9;
          ctx.strokeStyle = 'rgba(' + p.hue + ',0.8)';
          ctx.lineWidth = Math.max(1, 5 * (1 - k));
          ctx.beginPath();
          ctx.arc(p.x, p.y, rr, 0, 6.29);
          ctx.stroke();
        } else {
          p.x += p.vx; p.y += p.vy; p.vy += 0.02;
          ctx.globalAlpha = (1 - k);
          ctx.fillStyle = 'rgba(' + p.hue + ',0.95)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (1 - k * 0.5), 0, 6.29);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // ===== 10. 合成暗角 + 中部提亮（保证文字可读又保留画面） =====
      const vig = ctx.createRadialGradient(W / 2, H * 0.42, H * 0.18, W / 2, H * 0.5, H * 1.05);
      vig.addColorStop(0, 'rgba(2,1,10,0.08)');
      vig.addColorStop(0.5, 'rgba(2,1,10,0.18)');
      vig.addColorStop(0.85, 'rgba(2,1,10,0.40)');
      vig.addColorStop(1, 'rgba(2,1,10,0.68)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, PX, PY);
    }
    menuPreviewRAF = requestAnimationFrame(tick);
  }

  // ---------- editor ----------
  let filterCat = 'all';
  let editingId = null;

  function renderEditor() {
    $('catTabs').innerHTML = '';
    const tabs = [{ key: 'all', label: '全部题目', color: '#f6f3ff' }].concat(
      CAT_ORDER.map((key) => ({ key, label: CATS[key].full, color: CATS[key].color }))
    );
    for (const tab of tabs) {
      const n = tab.key === 'all' ? questions.length : questions.filter((q) => q.category === tab.key).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-tab' + (filterCat === tab.key ? ' active' : '');
      btn.dataset.cat = tab.key;
      btn.style.color = filterCat === tab.key ? tab.color : '';
      btn.textContent = tab.label + ' · ' + n;
      $('catTabs').appendChild(btn);
    }
    $('editorTitle').textContent = filterCat === 'all' ? '全部题目' : CATS[filterCat].full;
    $('clearCatBtn').textContent = filterCat === 'all' ? '清空全部' : '清空当前';
    renderQuestionList();
    renderCatCounts();
    updateMission();
  }

  function renderQuestionList() {
    const list = $('questionList');
    list.innerHTML = '';
    const rows = questions.filter((q) => filterCat === 'all' || q.category === filterCat);
    if (!rows.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = '当前列表还没有题目，点击右上角新增。';
      list.appendChild(empty);
      return;
    }
    rows.forEach((q) => {
      const row = document.createElement('article');
      row.className = 'question-row';
      const main = document.createElement('div');
      main.className = 'question-row-main';
      const p = document.createElement('p');
      p.textContent = q.text;
      main.appendChild(p);
      const meta = document.createElement('div');
      meta.className = 'question-row-meta';
      const cat = CATS[q.category];
      const tag = document.createElement('span');
      tag.className = 'category-tag';
      tag.style.color = cat.color;
      tag.style.background = cat.color + '22';
      tag.textContent = cat.tag + ' · ' + cat.name;
      meta.appendChild(tag);
      const diff = DIFFS[q.difficulty] || DIFFS[2];
      const diffTag = document.createElement('span');
      diffTag.className = 'difficulty-tag';
      diffTag.style.color = diff.color;
      diffTag.style.background = diff.color + '22';
      diffTag.textContent = '难度 ' + diff.name;
      meta.appendChild(diffTag);
      const badge = document.createElement('span');
      badge.className = 'mode-badge';
      badge.textContent = q.mode === 'open' ? '开放题 · 回答即开炮' : '选择题';
      meta.appendChild(badge);
      if (q.mode === 'choice') {
        q.options.forEach((opt, i) => {
          const line = document.createElement('span');
          line.className = 'option-line';
          if (i === q.answer) {
            const mark = document.createElement('b');
            mark.textContent = '✓ ';
            line.appendChild(mark);
          }
          line.appendChild(document.createTextNode(opt));
          meta.appendChild(line);
        });
      }
      main.appendChild(meta);
      row.appendChild(main);

      const actions = document.createElement('div');
      actions.className = 'row-actions';
      actions.appendChild(actionBtn('edit', '编辑', 'btn-grey', q.id));
      actions.appendChild(actionBtn('copy', '复制', 'btn-blue', q.id));
      actions.appendChild(actionBtn('del', '删除', 'btn-red', q.id));
      row.appendChild(actions);
      list.appendChild(row);
    });
  }

  function actionBtn(action, label, cls, id) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn ' + cls + ' btn-sm';
    btn.dataset.action = action;
    btn.dataset.id = id;
    btn.textContent = label;
    return btn;
  }

  function openEdit(id) {
    editingId = id || null;
    const q = id ? questions.find((x) => x.id === id) : null;
    $('editPanel').hidden = false;
    $('editPanelTitle').textContent = q ? '编辑题目' : '新增题目';
    $('editText').value = q ? q.text : '';
    $('editOptions').innerHTML = '';
    const catKey = q ? q.category : (filterCat !== 'all' ? filterCat : 'ice');
    $('editCategory').value = catKey;
    $('editDifficulty').value = String(q ? q.difficulty : (catKey === 'ice' ? 1 : catKey === 'words' ? 2 : 3));
    setEditModeUI(catKey);
    $('editorError').hidden = true;
    const options = q && q.mode === 'choice' ? q.options : ['', '', '', ''];
    for (let i = 0; i < 4; i++) {
      const row = document.createElement('div');
      row.className = 'option-row';
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'optCorrect';
      radio.value = String(i);
      radio.checked = q && q.mode === 'choice' && q.answer === i;
      const letter = document.createElement('span');
      letter.className = 'opt-letter';
      letter.textContent = String.fromCharCode(65 + i);
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 60;
      input.placeholder = '选项 ' + String.fromCharCode(65 + i);
      input.value = options[i] || '';
      row.appendChild(radio);
      row.appendChild(letter);
      row.appendChild(input);
      $('editOptions').appendChild(row);
    }
  }

  function setEditModeUI(cat) {
    const mode = cat === 'ice' ? 'open' : 'choice';
    $('editModeText').textContent = mode === 'open' ? '开放题 · 回答即开炮' : '选择题';
    $('editOptionsWrap').hidden = mode === 'open';
    return mode;
  }

  function closeEdit() {
    $('editPanel').hidden = true;
    editingId = null;
  }

  function saveEdit() {
    const text = $('editText').value.trim();
    const cat = $('editCategory').value;
    const difficulty = Number($('editDifficulty').value) || 2;
    const mode = cat === 'ice' ? 'open' : 'choice';
    if (!text) {
      showEditorError('题干不能为空');
      return;
    }
    let options = [];
    let answer = -1;
    if (mode === 'choice') {
      const inputs = Array.from($('editOptions').querySelectorAll('input[type="text"]'));
      options = inputs.map((i) => i.value.trim()).filter(Boolean);
      const radio = $('editOptions').querySelector('input[type="radio"]:checked');
      answer = radio ? Number(radio.value) : -1;
      if (options.length < 2) {
        showEditorError('选择题至少需要 2 个选项');
        return;
      }
      if (answer < 0 || answer >= inputs.length || !inputs[answer].value.trim()) {
        showEditorError('请勾选一个非空的正确答案');
        return;
      }
    }
    const existing = editingId ? questions.find((x) => x.id === editingId) : null;
    if (existing) {
      existing.category = cat;
      existing.difficulty = difficulty;
      existing.text = text;
      existing.mode = mode;
      existing.options = options;
      existing.answer = answer;
    } else {
      questions.push({ id: uid(), category: cat, difficulty, mode, text, options, answer });
    }
    saveQuestions();
    closeEdit();
    renderEditor();
  }

  function showEditorError(msg) {
    const el = $('editorError');
    el.style.color = '';
    el.textContent = msg;
    el.hidden = false;
  }

  function showEditorSuccess(msg) {
    const el = $('editorError');
    el.style.color = '#5eea8d';
    el.textContent = msg;
    el.hidden = false;
  }

  function exportJSON() {
    const payload = { version: 1, questions };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '问答空战题库.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const list = Array.isArray(data) ? data : (data && Array.isArray(data.questions) ? data.questions : null);
        if (!list) throw new Error('格式不正确');
        const normalized = list.map((q, i) => {
          if (!q || typeof q.text !== 'string' || !q.text.trim()) throw new Error('第 ' + (i + 1) + ' 题缺少题干');
          if (!CATS[q.category]) throw new Error('第 ' + (i + 1) + ' 题分类无效');
          const mode = q.category === 'ice' ? 'open' : (q.mode === 'open' ? 'open' : 'choice');
          const options = Array.isArray(q.options) ? q.options.filter((o) => typeof o === 'string' && o.trim()) : [];
          let answer = -1;
          if (mode === 'choice') {
            if (options.length < 2) throw new Error('第 ' + (i + 1) + ' 题选项少于 2 个');
            answer = Number(q.answer);
            if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) throw new Error('第 ' + (i + 1) + ' 题答案下标无效');
          }
          const diff = Number(q.difficulty);
          const difficulty = diff === 1 || diff === 2 || diff === 3 ? diff : (q.category === 'ice' ? 1 : q.category === 'words' ? 2 : 3);
          return { id: typeof q.id === 'string' && q.id ? q.id : uid(), category: q.category, difficulty, mode, text: q.text.trim(), options, answer };
        });
        if (!confirm('导入将覆盖当前全部题库，确定继续？')) return;
        questions = normalized;
        saveQuestions();
        closeEdit();
        renderEditor();
        showEditorSuccess('导入成功');
        setTimeout(() => ($('editorError').hidden = true), 1600);
      } catch (e) {
        showEditorError('导入失败：' + e.message);
      }
    };
    reader.readAsText(file);
  }

  function bindEditor() {
    $('editorBackBtn').addEventListener('click', () => {
      AudioSys.play('click');
      AudioSys.stopBgm();
      showView('setupView');
      updateMission();
    });
    $('catTabs').addEventListener('click', (e) => {
      const tab = e.target.closest('.cat-tab');
      if (!tab) return;
      filterCat = tab.dataset.cat;
      closeEdit();
      renderEditor();
      AudioSys.play('click');
    });
    $('addQuestionBtn').addEventListener('click', () => {
      openEdit(null);
      AudioSys.play('click');
    });
    $('editCategory').addEventListener('change', () => {
      setEditModeUI($('editCategory').value);
    });
    $('editCancel').addEventListener('click', () => {
      closeEdit();
      AudioSys.play('click');
    });
    $('editSave').addEventListener('click', saveEdit);
    $('questionList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.dataset.action === 'edit') {
        openEdit(id);
      } else if (btn.dataset.action === 'copy') {
        const src = questions.find((q) => q.id === id);
        questions.push(Object.assign({}, clone(src), { id: uid() }));
        saveQuestions();
        renderEditor();
      } else if (btn.dataset.action === 'del') {
        if (!confirm('删除这道题？')) return;
        questions = questions.filter((q) => q.id !== id);
        saveQuestions();
        renderEditor();
      }
      AudioSys.play('click');
    });
    $('exportBtn').addEventListener('click', () => {
      exportJSON();
      AudioSys.play('click');
    });
    $('importBtn').addEventListener('click', () => {
      $('importFile').click();
      AudioSys.play('click');
    });
    $('importFile').addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) importJSON(e.target.files[0]);
      e.target.value = '';
    });
    $('resetBtn').addEventListener('click', () => {
      if (!confirm('恢复示例题库将覆盖当前全部题目，确定继续？')) return;
      questions = clone(SAMPLE_QUESTIONS);
      saveQuestions();
      closeEdit();
      renderEditor();
      AudioSys.play('click');
    });
    $('clearCatBtn').addEventListener('click', () => {
      const target = filterCat === 'all' ? null : filterCat;
      if (!confirm(target ? '清空“' + CATS[target].full + '”下的全部题目？' : '清空全部题目？')) return;
      questions = target ? questions.filter((q) => q.category !== target) : [];
      saveQuestions();
      closeEdit();
      renderEditor();
      AudioSys.play('click');
    });
  }

  // ---------- game state ----------
  const canvas = $('gameCanvas');
  const ctx = canvas.getContext('2d');
  let state = null;
  let keys = { left: false, right: false };
  let pointerX = null;
  let lastTime = 0;
  let vignetteCanvas = null;

  function resetState() {
    state = {
      running: true,
      over: false,
      endIn: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      lives: settings.lives,
      kills: 0,
      answered: 0,
      correct: 0,
      wrong: 0,
      monsters: [],
      particles: [],
      question: null,
      questionRemain: settings.timeSec,
      questionFreeze: 0,
      nextQuestionIn: 1.5,
      spawnIn: 0.35,
      queue: buildMixedQueue(),
      queueIndex: 0,
      planeX: W / 2,
      tilt: 0,
      time: 0,
      strikeFx: null,
      invincible: 0,
      shake: 0,
      flash: 0,
      goldFlash: 0,
      lastTick: -1,
      stars: makeStars(),
      floaters: [],
      rings: [],
      trail: [],
      comboPulse: 0,
      hitstop: 0,
      paused: false,
      countdown: 2.0,
      boss: null,
      bossActive: false,
      bossKilled: false,
      bullets: [],
      suppressDrops: false
    };
    pointerX = null;
    keys.left = false;
    keys.right = false;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildMixedQueue() {
    const activeCats = settings.mode === 'ice' ? ['ice'] : CAT_ORDER;
    const start = Math.floor(Math.random() * activeCats.length);
    const order = activeCats.slice(start).concat(activeCats.slice(0, start));
    const buckets = {};
    for (const key of activeCats) {
      buckets[key] = shuffle(questions.filter((q) => q.category === key));
    }
    const max = Math.max.apply(null, activeCats.map((k) => buckets[k].length));
    const out = [];
    for (let i = 0; i < max; i++) {
      for (const key of order) {
        if (buckets[key][i]) out.push(buckets[key][i]);
      }
    }
    return out;
  }

  function planeY() {
    return H - 130;
  }

  function makeStars() {
    const layers = [];
    for (let i = 0; i < 3; i++) {
      const arr = [];
      const n = 46 + i * 22;
      for (let j = 0; j < n; j++) {
        arr.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 1 + i * 0.8 + Math.random() * 1.2,
          speed: 16 + i * 26 + Math.random() * 14,
          alpha: 0.35 + Math.random() * 0.5
        });
      }
      layers.push(arr);
    }
    return layers;
  }

  function startGame() {
    resetState();
    $('qCard').hidden = true;
    $('qCard').classList.remove('wrong', 'good');
    setQuestionVeil(false);
    $('battleSfxBtn').style.opacity = settings.sfx ? '1' : '0.35';
    $('battleBgmBtn').style.opacity = settings.bgm ? '1' : '0.35';
    hideToast();
    $('pauseOverlay').hidden = true;
    const hint = $('touchHint');
    clearTimeout(hintTimer);
    if (isTouchDevice()) {
      hint.hidden = false;
      hintTimer = setTimeout(() => { hint.hidden = true; }, 4200);
    } else {
      hint.hidden = true;
    }
    updateHud();
    showView('gameView');
    resizeCanvas();
    AudioSys.startBgm();
    if (settings.autoFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }

  function setQuestionVeil(show) {
    $('questionVeil').hidden = !show;
    $('battleWrap').classList.toggle('question-mode', show);
  }

  function nextQuestion() {
    const pool = state.queue;
    if (state.queueIndex >= pool.length) {
      state.queue = shuffle(pool);
      state.queueIndex = 0;
    }
    const q = state.queue[state.queueIndex++];
    state.question = q;
    state.questionRemain = settings.timeSec;
    state.questionFreeze = 0.6;
    state.lastTick = -1;
    const card = $('qCard');
    card.hidden = false;
    card.classList.remove('wrong', 'good');
    setQuestionVeil(true);
    const cat = CATS[q.category];
    $('qCat').textContent = cat.full;
    $('qCat').style.color = cat.color;
    $('qCat').style.background = cat.color + '2a';
    const diff = DIFFS[q.difficulty] || DIFFS[2];
    $('qDiff').textContent = diff.name;
    $('qDiff').style.color = diff.color;
    $('qDiff').style.background = diff.color + '22';
    $('qText').textContent = q.text;
    const opts = $('qOptions');
    opts.innerHTML = '';
    $('qOpenBtn').hidden = true;
    if (q.mode === 'choice') {
      q.options.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'q-option';
        btn.dataset.i = String(i);
        const key = document.createElement('span');
        key.className = 'opt-key';
        key.textContent = String.fromCharCode(65 + i);
        btn.appendChild(key);
        btn.appendChild(document.createTextNode(opt));
        opts.appendChild(btn);
      });
    } else {
      $('qOpenBtn').hidden = false;
    }
    updateTimerUi();
    AudioSys.play('question');
  }

  function answerChoice(i) {
    if (!state || !state.question || state.over) return;
    const q = state.question;
    if (q.mode !== 'choice') return;
    const correct = i === q.answer;
    Array.from($('qOptions').querySelectorAll('.q-option')).forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === q.answer) btn.classList.add('correct');
      if (idx === i && !correct) btn.classList.add('wrong');
    });
    resolveQuestion(correct);
  }

  function answerOpen() {
    if (!state || !state.question || state.over) return;
    const q = state.question;
    if (q.mode !== 'open') return;
    const card = $('qCard');
    card.classList.add('good');
    resolveQuestion(true);
  }

  function resolveQuestion(correct) {
    if (!state || state.over) return;
    const q = state.question;
    state.question = null;
    state.answered += 1;
    setQuestionVeil(false);
    state.nextQuestionIn = correct ? 0.85 : 1.4;
    const card = $('qCard');
    if (correct) {
      state.correct += 1;
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      praiseCombo();
      if ({ 2: 1, 3: 1, 5: 1, 8: 1, 12: 1 }[state.combo]) {
        state.comboPulse = 1;
        spawnRing(state.planeX, planeY(), '#5eea8d', 430, 10);
      }
      const comboBonus = Math.max(0, state.combo - 1) * 10;
      const gain = 50 + comboBonus;
      state.score += gain;
      addFloater('+' + gain + (comboBonus ? ' 连击!' : ''), state.planeX, planeY() - 90, '#3ee6ff');
      AudioSys.play('correct');
      performStrike(q);
    } else {
      state.wrong += 1;
      state.combo = 0;
      AudioSys.play('wrong');
      card.classList.add('wrong');
      setTimeout(() => card.classList.remove('wrong'), 350);
    }
    setTimeout(() => {
      card.hidden = true;
    }, correct ? 260 : 1200);
    updateHud();
    if (state.answered >= settings.count && !state.bossActive && !state.over) {
      spawnBoss();
    }
  }

  function performStrike(q) {
    if (!state || state.over) return;
    const remain = Math.max(0, state.questionRemain);
    const used = settings.timeSec - remain;
    const ratio = settings.timeSec ? used / settings.timeSec : 0;
    const speedBonus = ratio <= 0.3 ? 2 : ratio <= 0.7 ? 1 : 0;
    const level = clamp((q.difficulty || 2) + speedBonus, 1, 5);
    const counts = { 1: 10, 2: 15, 3: 25, 4: Infinity, 5: Infinity };
    const damage = level >= 5 ? 2 : 1;
    let targets;
    if (level >= 4) {
      targets = state.monsters.slice();
    } else {
      const sorted = state.monsters.slice().sort((a, b) => b.y - a.y);
      targets = sorted.slice(0, counts[level]);
    }
    const killsBefore = state.kills;
    let damaged = 0;
    for (const m of targets) {
      m.hp -= damage;
      if (m.hp <= 0) {
        killMonster(m);
      } else {
        m.flashT = 0.3;
        damaged += 1;
        spawnParticle('spark1', m.x, m.y, 0, 0, 0, 0.18, 24, 8, true);
        AudioSys.play('hit');
      }
    }
    const killedHere = state.kills - killsBefore;
    if (killedHere >= 3) {
      addFloater(killedHere >= 6 ? '全场清空！' : killedHere + ' 连杀！', W / 2, H * 0.5, '#ff7a6b', 46);
    }
    if (state.bossActive && state.boss && state.boss.hp > 0) {
      state.boss.hp -= damage;
      state.boss.flashT = 0.3;
      if (state.boss.hp <= 0) {
        killBoss();
      } else {
        spawnParticle('spark1', state.boss.x + rand(-20, 20), state.boss.y + rand(-20, 20), rand(-20, 20), rand(-20, 20), 0, 0.3, 16, 0, true);
        AudioSys.play('hit');
      }
    }
    state.strikeFx = {
      level,
      t: level >= 5 ? 1.15 : 0.85,
      x: state.planeX,
      kind: level >= 5 ? 'nova' : level >= 4 ? 'full' : level >= 3 ? 'wide' : 'beam'
    };
    spawnMuzzle();
    if (level >= 5) {
      state.hitstop = Math.max(state.hitstop, 0.09);
      state.goldFlash = Math.max(state.goldFlash, 0.8);
      spawnRing(state.planeX, planeY() - 40, '#ffd166', 620, 14);
    }
    state.shake = Math.max(state.shake, level >= 5 ? 18 : level >= 4 ? 11 : 6);
    state.flash = Math.max(state.flash, level >= 5 ? 0.45 : level >= 4 ? 0.4 : 0.25);
    if (damaged) AudioSys.play('hit');
    if (level >= 5) AudioSys.play('boom');
    else if (level >= 4) AudioSys.play('beam');
    else AudioSys.play('laser');
    const speedName = speedBonus >= 2 ? '急速' : speedBonus === 1 ? '迅速' : '稳定';
    const name = level >= 5 ? '终极清屏' : level >= 4 ? '全场清屏' : '清屏打击';
    const hitText = level >= 4 ? '全场' : '前 ' + targets.length + ' 只';
    showToast(speedName + ' · ' + name + ' · 命中 ' + hitText);
  }

  function spawnMonster() {
    const eliteChance = Math.min(0.35, 0.12 + state.answered * 0.02 + state.kills * 0.004);
    const isElite = Math.random() < eliteChance;
    let img;
    let w;
    let h;
    let r;
    let hp;
    let base;
    if (isElite) {
      img = 'ufo';
      w = 132;
      h = 94;
      r = 56;
      hp = 2;
      base = 74 + state.answered * 2.6;
    } else {
      const types = ['enemyBlack1', 'enemyBlack2', 'enemyBlue1', 'enemyGreen1', 'enemyRed1', 'enemyRed2'];
      img = types[Math.floor(Math.random() * types.length)];
      w = 96;
      h = 88;
      r = 42;
      hp = 1;
      base = 62 + state.answered * 3.2;
    }
    state.monsters.push({
      img,
      w,
      h,
      x: rand(90, W - 90),
      y: -90,
      speed: base * rand(0.9, 1.2),
      r,
      hp,
      maxHp: hp,
      phase: Math.random() * Math.PI * 2,
      wobble: rand(10, 26),
      rot: rand(-0.14, 0.14),
      flashT: 0
    });
  }

  function spawnMuzzle() {
    const mx = state.planeX;
    const my = planeY() - 30;
    spawnParticle('flare', mx, my, 0, 0, 0, 0.16, 70, 40, true);
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + rand(-0.45, 0.45);
      const sp = rand(140, 460);
      spawnParticle(Math.random() < 0.5 ? 'muzzle1' : 'muzzle2', mx, my, Math.cos(a) * sp, Math.sin(a) * sp, rand(0, 6), rand(0.16, 0.38), rand(12, 22), -8, true);
    }
  }

  function killMonster(m) {
    const idx = state.monsters.indexOf(m);
    if (idx >= 0) state.monsters.splice(idx, 1);
    state.kills += 1;
    const pts = m.maxHp > 1 ? 200 : 100;
    state.score += pts;
    if (m.maxHp > 1) state.hitstop = Math.max(state.hitstop, 0.05);
    addFloater('+' + pts, m.x, m.y, m.maxHp > 1 ? '#ffd166' : '#5eea8d');
    spawnExplosion(m.x, m.y, m.r);
    state.shake = Math.max(state.shake, 5);
    AudioSys.play('explode');
    // 直接赠送道具（不再需要战机飞行拾取），数量随之减少
    if (!state.suppressDrops && Math.random() < (m.maxHp > 1 ? 0.18 : 0.03)) {
      grantRandomPowerup();
    }
    updateHud();
  }

  function grantRandomPowerup() {
    const keys = Object.keys(POWERUPS);
    const type = keys[Math.floor(Math.random() * keys.length)];
    applyPowerup(type);
  }

  function applyPowerup(type) {
    const x = state.planeX;
    const y = planeY() - 70;
    if (type === 'life') {
      if (state.lives < settings.lives) {
        state.lives += 1;
        addFloater('生命 +1', x, y, POWERUPS.life.color);
      } else {
        state.score += 200;
        addFloater('+200 分数', x, y, POWERUPS.life.color);
      }
      AudioSys.play('correct');
    } else if (type === 'clear') {
      // 清屏连锁击杀不再产生道具（避免护盾叠加/刷分）
      state.suppressDrops = true;
      for (const m of state.monsters.slice()) killMonster(m);
      state.suppressDrops = false;
      addFloater('清屏!', x, y, POWERUPS.clear.color);
      AudioSys.play('boom');
    } else if (type === 'score') {
      state.score += 500;
      addFloater('+500', x, y, POWERUPS.score.color);
      AudioSys.play('correct');
    } else if (type === 'shield') {
      state.invincible = 5;
      addFloater('护盾 5 秒！', x, y, POWERUPS.shield.color);
      AudioSys.play('correct');
    }
    updateHud();
  }

  function spawnBoss() {
    state.bossActive = true;
    state.boss = { x: W / 2, y: -140, hp: 3, maxHp: 3, dir: 1, t: 0, minionIn: 1.6, fireIn: 1.2, flashT: 0 };
    showToast('Boss 来袭！');
    AudioSys.play('boom');
    AudioSys.playTemporary('steel');
  }

  function updateBoss(dt, slow) {
    const b = state.boss;
    const sd = dt * slow;
    const enraged = b.hp <= 1;
    b.t += sd;
    b.flashT = Math.max(0, b.flashT - dt);
    const targetY = 150;
    if (b.y < targetY) {
      b.y += 70 * sd;
    } else {
      b.y = targetY;
      b.x += b.dir * 110 * (enraged ? 1.8 : 1) * sd;
      if (b.x < 140) b.dir = 1;
      if (b.x > W - 140) b.dir = -1;
    }
    b.minionIn -= sd;
    if (b.minionIn <= 0 && b.y >= targetY - 1) {
      spawnMonster();
      b.minionIn = enraged ? 0.55 : Math.max(0.9, 1.8 - state.answered * 0.02);
    }
    b.fireIn -= sd;
    if (b.fireIn <= 0 && b.y >= targetY - 1) {
      fireBossBullets();
      b.fireIn = enraged ? 1.6 : 3.0;
    }
  }

  function fireBossBullets() {
    const b = state.boss;
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i - 1) * 0.4;
      const speed = 220;
      state.bullets.push({ x: b.x, y: b.y + 55, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 12 });
    }
    AudioSys.play('laser');
  }

  function killBoss() {
    const b = state.boss;
    state.boss = null;
    state.bossActive = false;
    state.bossKilled = true;
    state.bullets = [];
    state.score += 1000;
    addFloater('BOSS 击破！+1000', W / 2, H * 0.32, '#ffd166', 50);
    spawnExplosion(b.x, b.y, 110);
    for (let i = 0; i < 5; i++) {
      spawnExplosion(b.x + rand(-90, 90), b.y + rand(-60, 60), 60);
    }
    spawnRing(b.x, b.y, '#ffd166', 520, 12);
    state.shake = 30;
    state.flash = 0.5;
    state.goldFlash = 1;
    state.hitstop = 0.14;
    AudioSys.play('boom');
    $('qCard').hidden = true;
    state.over = true;
    state.endIn = 2.2;
    updateHud();
  }

  function hitPlayer(x, y) {
    if (state.over) return;
    state.lives -= 1;
    state.combo = 0;
    state.shake = 20;
    state.flash = 0.9;
    AudioSys.play('glass');
    spawnExplosion(x, y, 46);
    updateHud();
    if (state.lives <= 0) {
      state.over = true;
      state.endIn = 1.5;
      $('qCard').hidden = true;
    }
  }

  function loseLife(m) {
    if (state.over) return;
    const idx = state.monsters.indexOf(m);
    if (idx >= 0) state.monsters.splice(idx, 1);
    hitPlayer(m.x, H - 80);
  }

  function endGame() {
    if (!state || !state.running) return;
    state.over = true;
    state.endIn = 0.15;
    state.paused = false;
    $('pauseOverlay').hidden = true;
    $('qCard').hidden = true;
  }

  function togglePause() {
    if (!state || !state.running) return;
    state.paused = !state.paused;
    $('pauseOverlay').hidden = !state.paused;
    if (state.paused) {
      AudioSys.hardPause();
    } else if (settings.bgm) {
      AudioSys.startBgm();
    }
  }

  function setResultStars(n, bossKilled) {
    const box = $('resultStars');
    if (!box) return;
    // 击破 Boss 视为解锁满星荣誉（保底 2 星）
    let lit = n;
    if (bossKilled && lit < 2) lit = 2;
    lit = clamp(lit, 1, 3);
    Array.from(box.querySelectorAll('.rs')).forEach((s) => {
      const idx = Number(s.dataset.s);
      s.classList.toggle('lit', idx <= lit);
    });
    if (lit === 3) AudioSys.play('applause');
  }

  function showResult() {
    state.running = false;
    AudioSys.restoreBgm();
    const totalAnswered = state.correct + state.wrong;
    const acc = totalAnswered ? Math.round((state.correct / totalAnswered) * 100) : 0;
    let rating = 'C · 继续训练';
    let praise = '继续训练，下次更棒！';
    let stars = 1;
    if (acc >= 90 && state.maxCombo >= 3) { rating = 'S · 空中王牌'; praise = '太强了！你就是空中王牌！'; stars = 3; }
    else if (acc >= 85) { rating = 'A · 精准打击'; praise = '精准打击，漂亮！'; stars = 3; }
    else if (acc >= 60) { rating = 'B · 稳定输出'; praise = '稳定输出，继续加油！'; stars = 2; }
    const crashed = state.lives <= 0;
    $('resultTitle').textContent = crashed ? '战机坠落' : '作战完成';
    $('resultRating').textContent = rating;
    $('resultPraise').textContent = praise;
    // 战机坠落时降低荣誉感，最多给 1 星，避免“坠机还拿三星”的违和
    setResultStars(crashed ? 1 : stars, state.bossKilled && !crashed);
    $('resultBoss').hidden = !state.bossKilled;
    $('resKills').textContent = state.kills;
    $('resCorrect').textContent = state.correct;
    $('resWrong').textContent = state.wrong;
    $('resAccuracy').textContent = acc + '%';
    $('resCombo').textContent = state.maxCombo;

    const best = loadJSON(BEST_KEY, { score: 0 });
    const isNew = state.score > best.score;
    if (isNew) {
      best.score = state.score;
      saveJSON(BEST_KEY, best);
    }
    const bestEl = $('resultBest');
    if (bestEl) {
      bestEl.textContent = isNew ? '新纪录！历史最高 ' + best.score + ' 分' : '历史最高 ' + best.score + ' 分';
      bestEl.classList.toggle('new-record', isNew);
    }

    showView('resultView');
  }

  function updateHud() {
    if (!state) return;
    $('hudLives').innerHTML = '';
    for (let i = 0; i < settings.lives; i++) {
      const img = document.createElement('img');
      img.src = ASSET_IMAGES.life;
      img.alt = '';
      img.className = i < state.lives ? '' : 'lost-life';
      $('hudLives').appendChild(img);
    }
    $('hudScore').textContent = state.score;
    const comboEl = $('hudCombo');
    comboEl.textContent = state.combo;
    comboEl.classList.toggle('combo-active', state.combo >= 3);
    $('hudProgress').textContent = state.bossActive ? 'BOSS' : state.answered + '/' + settings.count;
  }

  function updateTimerUi() {
    if (!state || !state.question) return;
    const remain = Math.max(0, state.questionRemain);
    const secs = Math.ceil(remain);
    $('qTimerText').textContent = secs;
    $('qTimerBar').style.width = (remain / settings.timeSec) * 100 + '%';
    if (secs <= 3 && secs !== state.lastTick) {
      state.lastTick = secs;
      AudioSys.play('tick');
    }
  }

  let toastTimer = null;
  let hintTimer = null;
  const isTouchDevice = () => ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 1500);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    $('toast').hidden = true;
  }

  // ---------- particles ----------
  function spawnParticle(imgKey, x, y, vx, vy, rot, life, size, grow, additive) {
    if (!state) return;
    state.particles.push({ imgKey, x, y, vx, vy, rot, vr: rand(-3, 3), life, maxLife: life, size, grow, additive: !!additive });
  }

  function addFloater(text, x, y, color, size) {
    if (!state) return;
    state.floaters.push({ text, x, y, color: color || '#ffffff', size: size || 26, life: 1.0, maxLife: 1.0, vy: 72 });
  }

  function praiseCombo() {
    const words = { 2: '漂亮！', 3: '连击！', 5: '太棒了！', 8: '无人能挡！', 12: '超级王牌！' };
    if (words[state.combo]) {
      addFloater(words[state.combo], W / 2, H * 0.32, '#ffd166', 52);
      AudioSys.synthCombo(state.combo);
    }
  }

  function spawnRing(x, y, color, maxR, width) {
    if (!state) return;
    state.rings.push({ x, y, maxR, life: 0.45, maxLife: 0.45, color, width: width || 5 });
  }

  function spawnExplosion(x, y, scale) {
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(60, 300) * (scale / 42);
      spawnParticle(Math.random() < 0.5 ? 'fire1' : 'fire2', x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0, 6), rand(0.3, 0.6), rand(16, 42) * (scale / 42), 30, true);
    }
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(180, 460) * (scale / 42);
      spawnParticle(Math.random() < 0.5 ? 'spark1' : 'spark2', x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0, 6), rand(0.22, 0.5), rand(6, 13), -8, true);
    }
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(14, 60);
      spawnParticle(Math.random() < 0.5 ? 'smoke1' : 'smoke2', x, y, Math.cos(a) * sp, Math.sin(a) * sp - 30, rand(0, 6), rand(0.55, 1.0), rand(26, 56) * (scale / 42), 46, false);
    }
    spawnParticle('flare', x, y, 0, 0, 0, 0.16, 34 * (scale / 36), 90, true);
    spawnParticle('glow', x, y, 0, 0, 0, 0.22, 60 * (scale / 36), 120, true);
    spawnRing(x, y, '#ffd166', scale * 2.2, 6);
  }

  // ---------- render ----------
  function drawBackground(dt, slow) {
    const bg = images.space;
    if (bg && bg.complete && bg.naturalWidth) ctx.drawImage(bg, 0, 0, W, H);
    else {
      ctx.fillStyle = '#0b0620';
      ctx.fillRect(0, 0, W, H);
    }

    const nebula = ctx.createLinearGradient(0, 0, W, H);
    nebula.addColorStop(0, 'rgba(88, 52, 148, 0.22)');
    nebula.addColorStop(0.5, 'rgba(14, 92, 122, 0.14)');
    nebula.addColorStop(1, 'rgba(120, 52, 78, 0.16)');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, W, H);

    state.stars.forEach((layer, li) => {
      ctx.fillStyle = li === 2 ? 'rgba(255, 220, 140, 1)' : li === 1 ? 'rgba(150, 235, 255, 1)' : 'rgba(255,255,255,1)';
      for (const s of layer) {
        s.y += s.speed * dt * slow;
        if (s.y > H + 4) {
          s.y = -4;
          s.x = Math.random() * W;
        }
        ctx.globalAlpha = s.alpha;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;

    // planet
    const px = 1290;
    const py = 185;
    const pr = 96;
    const g = ctx.createRadialGradient(px - 26, py - 24, 18, px, py, pr);
    g.addColorStop(0, '#ffd9a0');
    g.addColorStop(0.55, '#e07a4f');
    g.addColorStop(1, '#7a2f52');
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = '#ff9e6b';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(px, py, pr + 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawPlane(dt) {
    const img = images.player;
    const x = state.planeX;
    const y = planeY();
    const flicker = 0.75 + Math.sin(state.time * 42) * 0.25;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(state.tilt);
    if (state.combo >= 3) {
      const pulse = 0.7 + Math.sin(state.time * 6) * 0.3;
      const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 92);
      aura.addColorStop(0, 'rgba(255, 209, 102, 0)');
      aura.addColorStop(0.55, 'rgba(255, 209, 102, ' + (0.22 * pulse) + ')');
      aura.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalCompositeOperation = 'lighter';
    const flame = images.engine;
    if (flame && flame.complete && flame.naturalWidth) {
      ctx.globalAlpha = 0.85;
      ctx.drawImage(flame, -13, 30, 26, 52 * flicker);
      ctx.globalAlpha = 0.4;
      ctx.drawImage(images.glow, -30, 20, 60, 70 * flicker);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (img && img.complete && img.naturalWidth) {
      ctx.globalAlpha = state.invincible > 0 ? 0.35 + 0.65 * Math.abs(Math.sin(state.time * 16)) : 1;
      ctx.drawImage(img, -60, -46, 120, 92);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawMonster(m) {
    const img = images[m.img];
    if (!img || !img.complete || !img.naturalWidth) return;
    const bob = Math.sin(state.time * 2.4 + m.phase) * 4;
    const elite = m.maxHp > 1;
    ctx.save();
    ctx.translate(m.x, m.y + bob);
    ctx.rotate(Math.sin(state.time * 1.8 + m.phase) * 0.12 + m.rot);
    if (elite) {
      const pulse = 0.8 + Math.sin(state.time * 5 + m.phase) * 0.2;
      const bubble = ctx.createRadialGradient(0, 0, m.r * 0.3, 0, 0, m.r + 16);
      bubble.addColorStop(0, 'rgba(255, 224, 140, 0.05)');
      bubble.addColorStop(0.7, 'rgba(255, 184, 76, 0.12)');
      bubble.addColorStop(1, 'rgba(255, 209, 102, 0.24)');
      ctx.fillStyle = bubble;
      ctx.beginPath();
      ctx.arc(0, 0, m.r + 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = 'rgba(255, 209, 102, 0.9)';
      ctx.shadowBlur = 26 * pulse;
    }
    ctx.drawImage(img, -m.w / 2, -m.h / 2, m.w, m.h);
    ctx.shadowBlur = 0;
    if (elite) {
      ctx.strokeStyle = 'rgba(255, 209, 102, ' + (0.5 + 0.3 * Math.sin(state.time * 3 + m.phase)) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, m.r + 26, m.r * 0.72 + 18, state.time * 1.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(62, 230, 255, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, m.r + 38, m.r * 0.5 + 12, -state.time * 1.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(-11, -m.h / 2 - 12);
      ctx.lineTo(-7, -m.h / 2 - 24);
      ctx.lineTo(-2, -m.h / 2 - 15);
      ctx.lineTo(3, -m.h / 2 - 26);
      ctx.lineTo(8, -m.h / 2 - 15);
      ctx.lineTo(12, -m.h / 2 - 24);
      ctx.lineTo(15, -m.h / 2 - 12);
      ctx.closePath();
      ctx.fill();
    }
    if (m.flashT > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 255, 255, ' + clamp(m.flashT * 3, 0, 0.9) + ')';
      ctx.beginPath();
      ctx.arc(0, 0, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
    if (elite) {
      const ratio = clamp(m.hp / m.maxHp, 0, 1);
      const bx = m.x - 36;
      const by = m.y - m.h / 2 - 18;
      ctx.fillStyle = 'rgba(10, 8, 30, 0.75)';
      ctx.fillRect(bx, by, 72, 8);
      ctx.fillStyle = ratio > 0.5 ? 'rgba(255, 209, 102, 0.95)' : 'rgba(255, 93, 108, 0.95)';
      ctx.fillRect(bx + 1, by + 1, 70 * ratio, 6);
    }
  }

  function drawBoss() {
    if (!state.boss) return;
    const b = state.boss;
    const img = images.ufo;
    const size = 180;
    const bob = Math.sin(b.t * 2) * 8;
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    const pulse = 0.7 + Math.sin(b.t * 5) * 0.3;
    const enraged = b.hp <= 1;
    const auraRgb = enraged ? '255, 80, 90' : '255, 209, 102';
    const aura = ctx.createRadialGradient(0, 0, 20, 0, 0, 170);
    aura.addColorStop(0, 'rgba(' + auraRgb + ', ' + (0.35 * pulse) + ')');
    aura.addColorStop(1, 'rgba(' + auraRgb + ', 0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 170, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.rotate(Math.sin(b.t * 1.6) * 0.08);
    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
    } else {
      ctx.fillStyle = '#ff7a6b';
      ctx.beginPath();
      ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (b.flashT > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 255, 255, ' + clamp(b.flashT * 3, 0, 0.9) + ')';
      ctx.beginPath();
      ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const ratio = clamp(b.hp / b.maxHp, 0, 1);
    const bw = 340;
    const bx = b.x - bw / 2;
    const by = b.y - 120;
    ctx.fillStyle = 'rgba(10, 8, 30, 0.8)';
    ctx.fillRect(bx, by, bw, 18);
    ctx.fillStyle = ratio > 0.5 ? '#ffd166' : '#ff5d6c';
    ctx.fillRect(bx + 2, by + 2, (bw - 4) * ratio, 14);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, 18);
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 18px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BOSS', b.x, by - 14);
  }

  function drawBullets() {
    for (const b of state.bullets) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, b.r);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      g.addColorStop(0.4, 'rgba(255, 80, 90, 0.85)');
      g.addColorStop(1, 'rgba(255, 80, 90, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawStrikeFx() {
    const fx = state.strikeFx;
    if (!fx || fx.t <= 0) return;
    const total = fx.kind === 'nova' ? 1.15 : 0.85;
    const alpha = clamp(fx.t / total, 0, 1);
    const x = fx.x;
    const y = planeY();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (fx.kind === 'nova') {
      const prog = 1 - alpha;
      const radius = prog * Math.hypot(W, H) * 1.1 + 20;
      const grad = ctx.createRadialGradient(x, y, 10, x, y, radius);
      grad.addColorStop(0, 'rgba(255, 255, 255, ' + 0.95 * alpha + ')');
      grad.addColorStop(0.3, 'rgba(130, 240, 255, ' + 0.55 * alpha + ')');
      grad.addColorStop(1, 'rgba(90, 80, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 209, 102, ' + 0.75 * alpha + ')';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const width = fx.kind === 'full' ? 200 : fx.kind === 'wide' ? 150 : 84;
      const grad = ctx.createLinearGradient(x - width, 0, x + width, 0);
      if (fx.kind === 'wide' || fx.kind === 'full') {
        grad.addColorStop(0, 'rgba(62, 230, 255, 0)');
        grad.addColorStop(0.25, 'rgba(62, 230, 255, ' + 0.5 * alpha + ')');
        grad.addColorStop(0.5, 'rgba(255, 255, 255, ' + 0.9 * alpha + ')');
        grad.addColorStop(0.75, 'rgba(255, 209, 102, ' + 0.55 * alpha + ')');
        grad.addColorStop(1, 'rgba(255, 209, 102, 0)');
      } else {
        grad.addColorStop(0, 'rgba(62, 230, 255, 0)');
        grad.addColorStop(0.5, 'rgba(140, 245, 255, ' + 0.75 * alpha + ')');
        grad.addColorStop(1, 'rgba(62, 230, 255, 0)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x - width / 2, 0, width, y);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + 0.85 * alpha + ')';
      ctx.fillRect(x - Math.max(6, width * 0.06), 0, Math.max(12, width * 0.12), y);
      if (fx.kind !== 'beam') {
        const ringR = (1 - alpha) * 320 + 40;
        ctx.strokeStyle = 'rgba(255, 209, 102, ' + 0.7 * alpha + ')';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(x, y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawParticles(dt) {
    for (const p of state.particles) {
      const img = images[p.imgKey];
      if (!img || !img.complete || !img.naturalWidth) continue;
      const t = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      if (p.additive) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = t;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.drawImage(img, -p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters() {
    for (const f of state.floaters) {
      const t = clamp(f.life / f.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = t;
      ctx.font = '700 ' + (f.size || 26) + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function drawRings() {
    for (const r of state.rings) {
      const prog = 1 - r.life / r.maxLife;
      const alpha = r.life / r.maxLife;
      const radius = r.maxR * prog;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * alpha;
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawTrail() {
    for (const t of state.trail) {
      const a = t.life / 0.3;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * 0.45;
      ctx.fillStyle = '#3ee6ff';
      ctx.beginPath();
      ctx.arc(t.x, t.y, 3 + 7 * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawComboPulse() {
    if (!state.comboPulse || state.comboPulse <= 0) return;
    const k = state.comboPulse; // 1 -> 0
    const ease = k * k * (3 - 2 * k); // smooth out
    const px = state.planeX;
    const py = planeY();
    // 全屏绿色微光
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(px, py, 40, px, py, H * 0.75);
    g.addColorStop(0, 'rgba(94, 234, 141, ' + 0.4 * ease + ')');
    g.addColorStop(1, 'rgba(94, 234, 141, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function getVignette() {
    if (vignetteCanvas) return vignetteCanvas;
    vignetteCanvas = document.createElement('canvas');
    vignetteCanvas.width = W;
    vignetteCanvas.height = H;
    const v = vignetteCanvas.getContext('2d');
    const g = v.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.78);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
    v.fillStyle = g;
    v.fillRect(0, 0, W, H);
    return vignetteCanvas;
  }

  function drawPowerups() {
    // 道具体系已改为击杀直接赠送，不再渲染掉落道具
  }

  // ---------- main loop ----------
  function update(dt) {
    if (!state || !state.running) return;
    if (state.paused) return;
    if (state.hitstop > 0) {
      state.hitstop -= dt;
      return;
    }
    state.time += dt;
    if (state.countdown > 0) {
      const prev = Math.ceil(state.countdown);
      state.countdown -= dt;
      const now = Math.ceil(state.countdown);
      if (now !== prev && now > 0) AudioSys.play('tick');
      if (state.countdown <= 0) {
        state.countdown = 0;
        showToast('开战！');
        AudioSys.play('boom');
      }
    }
    const playing = state.countdown <= 0;
    const freeze = state.questionFreeze > 0;
    // 答题期间敌方进一步放慢：原为 0.5，再放慢 0.5 即乘 0.5 → 0.25
    const slow = state.question ? (freeze ? 0 : 0.25) : 1;

    if (state.question) {
      if (state.questionFreeze > 0) state.questionFreeze -= dt;
      if (!freeze) {
        state.questionRemain -= dt;
        if (state.questionRemain <= 0) resolveQuestion(false);
        updateTimerUi();
      }
    } else if (state.answered < settings.count || state.bossActive) {
      state.nextQuestionIn -= dt;
      if (state.nextQuestionIn <= 0) nextQuestion();
    }

    if (!state.question && playing) {
      state.spawnIn -= dt;
      if (state.spawnIn <= 0) {
        const count = state.answered >= 4 ? 3 : 2;
        for (let i = 0; i < count; i++) spawnMonster();
        state.spawnIn = Math.max(0.08, 0.24 - state.answered * 0.012);
      }
    }

    for (const m of state.monsters) {
      m.y += m.speed * dt * slow;
      m.x += Math.sin(state.time * 1.5 + m.phase) * m.wobble * dt * slow;
      m.flashT = Math.max(0, (m.flashT || 0) - dt);
      if (m.maxHp > 1 && Math.random() < dt * 5) {
        spawnParticle('spark1', m.x + rand(-18, 18), m.y + rand(-18, 18), rand(-8, 8), rand(20, 46), 0, 0.4, 6, 0, true);
      }
      if (m.y > H + 70) {
        loseLife(m);
        continue;
      }
      if (state.invincible <= 0) {
        const dx = m.x - state.planeX;
        const dy = m.y - planeY();
        const rr = m.r + 52;
        if (dx * dx + dy * dy < rr * rr) {
          loseLife(m);
          state.invincible = 1.2;
        }
      }
    }

    if (state.bossActive && state.boss) updateBoss(dt, slow);

    const bulletSurvivors = [];
    for (const b of state.bullets) {
      b.x += b.vx * dt * slow;
      b.y += b.vy * dt * slow;
      let hit = false;
      if (state.invincible <= 0) {
        const dx = b.x - state.planeX;
        const dy = b.y - planeY();
        if (dx * dx + dy * dy < 42 * 42) {
          hitPlayer(b.x, b.y);
          state.invincible = 1.2;
          hit = true;
        }
      }
      if (!hit && b.y < H + 40 && b.x > -40 && b.x < W + 40) {
        bulletSurvivors.push(b);
      }
    }
    state.bullets = bulletSurvivors;

    if (state.strikeFx) {
      state.strikeFx.t -= dt;
      if (state.strikeFx.t <= 0) state.strikeFx = null;
    }

    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 1.8 * dt;
      p.vy *= 1 - 1.8 * dt;
      p.rot += p.vr * dt;
      p.life -= dt;
      p.size += p.grow * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);

    for (const f of state.floaters) {
      f.y -= f.vy * dt;
      f.life -= dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);

    for (const r of state.rings) {
      r.life -= dt;
    }
    state.rings = state.rings.filter((r) => r.life > 0);

    if (state.comboPulse > 0) state.comboPulse = Math.max(0, state.comboPulse - dt * 1.5);

    if (pointerX !== null) {
      state.planeX += (pointerX - state.planeX) * Math.min(1, dt * 12);
      const targetTilt = (pointerX - state.planeX) * 0.004;
      state.tilt += (targetTilt - state.tilt) * Math.min(1, dt * 10);
    } else {
      const dir = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
      state.planeX += dir * 640 * dt;
      const targetTilt = dir * 0.3;
      state.tilt += (targetTilt - state.tilt) * Math.min(1, dt * 8);
    }
    state.planeX = clamp(state.planeX, 70, W - 70);

    state.trail.push({ x: state.planeX, y: planeY() + 6, life: 0.3 });
    for (const t of state.trail) t.life -= dt;
    state.trail = state.trail.filter((t) => t.life > 0);
    if (state.trail.length > 46) state.trail.splice(0, state.trail.length - 46);

    state.shake = Math.max(0, state.shake - dt * 34);
    state.flash = Math.max(0, state.flash - dt * 1.6);
    state.goldFlash = Math.max(0, state.goldFlash - dt * 1.5);
    state.invincible = Math.max(0, state.invincible - dt);

    if (state.over) {
      state.endIn -= dt;
      if (state.endIn <= 0) showResult();
    }
  }

  function render(dt) {
    // 每帧重置为逻辑坐标系，避免变换累积
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    if (state.shake > 0) {
      const ox = (Math.random() - 0.5) * state.shake;
      const oy = (Math.random() - 0.5) * state.shake;
      ctx.translate(ox, oy);
    }

    const slow = state.question ? 0.25 : 1;
    drawBackground(dt, slow);
    drawStrikeFx();
    for (const m of state.monsters) drawMonster(m);
    drawBoss();
    drawBullets();
    drawParticles(dt);
    drawRings();
    drawTrail();
    drawComboPulse();
    drawPlane(dt);
    drawFloaters();
    ctx.restore();

    ctx.drawImage(getVignette(), 0, 0, W, H);

    if (state.countdown > 0) {
      const n = Math.max(1, Math.ceil(state.countdown));
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 140px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.fillStyle = 'rgba(62, 230, 255, 0.92)';
      ctx.shadowColor = 'rgba(62, 230, 255, 0.85)';
      ctx.shadowBlur = 46;
      ctx.fillText(String(n), W / 2, H / 2 - 40);
      ctx.restore();
    }

    if (state.flash > 0) {
      ctx.fillStyle = 'rgba(255, 80, 90, ' + clamp(state.flash, 0, 1) * 0.3 + ')';
      ctx.fillRect(0, 0, W, H);
    }

    // 金色胜利闪帧（Boss 击破 / 全场清屏等爆发时刻）
    if (state.goldFlash > 0) {
      const k = clamp(state.goldFlash, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const gg = ctx.createRadialGradient(W / 2, H / 2, H * 0.15, W / 2, H / 2, H * 0.85);
      gg.addColorStop(0, 'rgba(255, 214, 90, ' + 0.42 * k + ')');
      gg.addColorStop(1, 'rgba(255, 180, 40, 0)');
      ctx.fillStyle = gg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function frame(now) {
    const dt = clamp((now - lastTime) / 1000, 0, 0.05);
    lastTime = now;
    if (state && state.running) {
      update(dt);
      render(dt);
    }
    requestAnimationFrame(frame);
  }

  // ---------- canvas / input ----------
  function resizeCanvas() {
    const wrap = $('battleWrap');
    const cw = wrap.clientWidth - 20;
    const ch = wrap.clientHeight - 20;
    const scale = Math.min(cw / W, ch / H) * (settings.screenScale || 1);
    const cssW = Math.max(320, Math.floor(W * scale));
    const cssH = Math.floor(H * scale);
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  }

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H
    };
  }

  function bindBattle() {
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyP') {
        if (state && state.running) {
          e.preventDefault();
          togglePause();
        }
        return;
      }
      const hasQuestion = state && state.running && state.question;

      // 移动：方向键始终有效；A/D 仅在无题目时用于移动，避免与答题冲突
      if (e.code === 'ArrowLeft' || (e.code === 'KeyA' && !hasQuestion)) {
        keys.left = true;
        pointerX = null;
        if (state && state.running) e.preventDefault();
      }
      if (e.code === 'ArrowRight' || (e.code === 'KeyD' && !hasQuestion)) {
        keys.right = true;
        pointerX = null;
        if (state && state.running) e.preventDefault();
      }

      if (!hasQuestion || e.repeat) return;
      const q = state.question;
      if (q.mode === 'choice') {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyB: 1, KeyC: 2, KeyD: 3 };
        if (map[e.code] !== undefined) {
          e.preventDefault();
          answerChoice(map[e.code]);
        }
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        answerOpen();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    });
    canvas.addEventListener('mousemove', (e) => {
      pointerX = canvasPoint(e.clientX, e.clientY).x;
    });
    canvas.addEventListener('mouseleave', () => {
      pointerX = null;
    });
    canvas.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      pointerX = canvasPoint(t.clientX, t.clientY).x;
      $('touchHint').hidden = true;
      e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      pointerX = canvasPoint(t.clientX, t.clientY).x;
      e.preventDefault();
    }, { passive: false });

    $('qOptions').addEventListener('click', (e) => {
      const btn = e.target.closest('.q-option');
      if (!btn || btn.disabled) return;
      answerChoice(Number(btn.dataset.i));
    });
    $('qOpenBtn').addEventListener('click', answerOpen);
    $('battlePauseBtn').addEventListener('click', () => {
      AudioSys.play('click');
      togglePause();
    });
    $('resumeBtn').addEventListener('click', () => {
      AudioSys.play('click');
      togglePause();
    });
    $('pauseEndBtn').addEventListener('click', () => {
      AudioSys.play('click');
      state.paused = false;
      $('pauseOverlay').hidden = true;
      endGame();
    });
    $('pauseSetupBtn').addEventListener('click', () => {
      AudioSys.play('click');
      state.paused = false;
      state.running = false;
      $('pauseOverlay').hidden = true;
      AudioSys.stopBgm();
      showView('setupView');
      updateMission();
    });
    $('endGameBtn').addEventListener('click', endGame);
    $('battleSfxBtn').addEventListener('click', () => {
      settings.sfx = !settings.sfx;
      saveSettings();
      $('battleSfxBtn').style.opacity = settings.sfx ? '1' : '0.35';
      if (settings.sfx) AudioSys.play('click');
    });
    $('battleBgmBtn').addEventListener('click', () => {
      settings.bgm = !settings.bgm;
      saveSettings();
      $('battleBgmBtn').style.opacity = settings.bgm ? '1' : '0.35';
      if (settings.bgm) AudioSys.startBgm();
      else AudioSys.stopBgm();
    });
    $('battleTrackBtn').addEventListener('click', () => {
      const keys = Object.keys(BGM_TRACKS);
      const idx = keys.indexOf(settings.bgmTrack);
      const next = keys[(idx + 1) % keys.length];
      AudioSys.setBgmTrack(next);
      showToast('背景音乐 · ' + BGM_TRACKS[next].name);
    });
    $('battleFullscreenBtn').addEventListener('click', toggleFullscreen);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        AudioSys.hardPause();
      } else if (state && state.running && settings.bgm) {
        AudioSys.startBgm();
      }
    });
    $('againBtn').addEventListener('click', () => {
      AudioSys.play('click');
      startGame();
    });
    $('resultSetupBtn').addEventListener('click', () => {
      AudioSys.play('click');
      AudioSys.stopBgm();
      showView('setupView');
      updateMission();
    });
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }

  // ---------- boot ----------
  function bindUI() {
    bindSetup();
    bindMenu();
    bindEditor();
    bindBattle();
  }

  bindUI();
  updateMission();
  renderCatCounts();
  preloadImages();
  AudioSys.init();
  resizeCanvas();
  requestAnimationFrame((now) => {
    lastTime = now;
    requestAnimationFrame(frame);
  });
})();
