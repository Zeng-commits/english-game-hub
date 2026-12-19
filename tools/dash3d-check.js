// 单词冲刺 3D · 验收脚本
// 覆盖：菜单默认选中首关 / 3D 画面有内容 / 方向键换道与跳跃 / 自动通关（全对）/ 答错扣血后仍可通关并记录错词 / 移动端适配 / 无控制台报错
// 运行：node tools/dash3d-check.js   （需先安装 playwright，或设置 PLAYWRIGHT_PATH）
const { chromium } = require('./_pw');
const { pathToFileURL } = require('url');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const GAME = path.join(ROOT, 'games', 'dash3d', 'index.html');
const SHOT_DIR = process.env.DASH3D_SHOT_DIR || path.join(ROOT, '.qa', 'dash3d');
const URL = pathToFileURL(GAME).href;
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function canvasOk(page) {
  const sample = await page.evaluate(() => window.__DASH3D__.sampleCanvas());
  assert(sample && sample.w > 0 && sample.h > 0, 'canvas size ' + JSON.stringify(sample));
  assert(sample.avg > 10, 'canvas too blank ' + JSON.stringify(sample));
  assert(sample.max - sample.min > 20, 'canvas low contrast ' + JSON.stringify(sample));
  return sample;
}

async function shot(page, name) {
  if (!fs.existsSync(SHOT_DIR)) fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: false });
}

// 基于时间余量的自动驾驶：先选最安全车道，再在合适时机跳过跨栏
async function autoplay(page) {
  const deadline = Date.now() + 100000;
  while (Date.now() < deadline) {
    const snap = await page.evaluate(() => ({
      st: window.__DASH3D__.getState(),
      gate: window.__DASH3D__.getCurrentGate(),
      obs: window.__DASH3D__.getObstacles(),
      speed: window.__DASH3D__.getSpeed()
    }));
    const st = snap.st;
    if (st.phase === 'result') return st;
    if (st.phase !== 'playing') { await page.waitForTimeout(30); continue; }
    const speed = Math.max(4, snap.speed);
    const gate = snap.gate;
    // 每条车道最近的前方障碍（z 越大越近）
    const near = [null, null, null];
    for (const o of snap.obs) {
      if (!near[o.lane] || o.z > near[o.lane].z) near[o.lane] = o;
    }
    // 某车道安全时间（秒）：跨栏可跳过，给 0.5s 宽限
    const safeT = (l) => {
      const o = near[l];
      if (!o) return 99;
      return (-o.z) / speed + (o.kind === 'barrier' ? 0.5 : 0);
    };
    // 期望车道：门近时尽量提前并到正确车道（若正确车道前有紧贴的方块障碍则先绕开）
    let pref = st.lane;
    if (gate && gate.z > -20) {
      const o = near[gate.correctLane];
      const blockingBeforeGate = o && o.kind === 'block' && o.z > gate.z && (-o.z) / speed < 0.42;
      if (!blockingBeforeGate) pref = gate.correctLane;
    }
    // 候选顺序：pref 优先，其次离 pref 与当前车道近的
    const candidates = [0, 1, 2].sort((a, b) => {
      const pa = (a === pref ? -10 : 0) + Math.abs(a - pref) + Math.abs(a - st.lane) * 0.4;
      const pb = (b === pref ? -10 : 0) + Math.abs(b - pref) + Math.abs(b - st.lane) * 0.4;
      return pa - pb;
    });
    let pick = pref;
    for (const l of candidates) {
      const needed = 0.28 + 0.24 * Math.abs(l - st.lane);
      if (safeT(l) >= needed) { pick = l; break; }
    }
    if (pick !== st.lane) {
      await page.evaluate((d) => window.__DASH3D__.moveLane(d), pick - st.lane);
    } else {
      // 同车道遇到跨栏：在到达前 0.2~0.5s 起跳（按时间而非固定距离判断，快慢速度都适用）
      const o = near[pick];
      if (o && o.kind === 'barrier' && st.grounded) {
        const t = (-o.z) / speed;
        if (t > 0.18 && t < 0.48) await page.evaluate(() => window.__DASH3D__.jump());
      }
    }
    await page.waitForTimeout(28);
  }
  return null;
}

async function waitGate(page, minZ) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const gate = await page.evaluate(() => window.__DASH3D__.getCurrentGate());
    if (gate && gate.z > minZ) return gate;
    await page.waitForTimeout(28);
  }
  throw new Error('gate timeout');
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  const remote = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('request', (r) => { if (/^https?:/i.test(r.url())) remote.push(r.url()); });

  // ---------- 菜单 ----------
  await page.goto(URL);
  await page.waitForTimeout(700);
  assert(await page.locator('#menuScreen').isVisible(), 'menu visible');
  assert((await page.locator('.level-card').count()) === 3, 'three built-in levels');
  assert(await page.locator('.btn-home').count() === 1, 'home link present');
  assert((await page.locator('.btn-home').getAttribute('href')) === '../../index.html', 'home link href');
  // 默认选中第一关，开始按钮可用
  assert(await page.locator('.level-card[data-id="L1"]').evaluate((el) => el.classList.contains('selected')), 'L1 auto-selected');
  assert(!(await page.locator('#startBtn').isDisabled()), 'start button enabled by default');
  const menuSample = await canvasOk(page);
  await shot(page, 'desktop-menu.png');

  // ---------- 进入 L1，键盘操作 ----------
  await page.locator('#startBtn').click();
  await page.waitForTimeout(450);
  let st = await page.evaluate(() => window.__DASH3D__.getState());
  assert(st.phase === 'playing' && st.levelId === 'L1', 'playing L1 after start: ' + JSON.stringify(st));
  const playSample = await canvasOk(page);
  await shot(page, 'desktop-play.png');

  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  st = await page.evaluate(() => window.__DASH3D__.getState());
  assert(st.lane === 2, 'ArrowRight moves lane, got ' + st.lane);
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(100);
  st = await page.evaluate(() => window.__DASH3D__.getState());
  assert(st.lane === 1, 'ArrowLeft moves lane back, got ' + st.lane);
  await page.keyboard.press('Space');
  let jumped = false;
  for (let i = 0; i < 14; i++) {
    st = await page.evaluate(() => window.__DASH3D__.getState());
    if (st.y > 0.2) { jumped = true; break; }
    await page.waitForTimeout(30);
  }
  assert(jumped, 'Space jumps');

  // ---------- 全对通关 ----------
  await page.evaluate(() => window.__DASH3D__.setSpeed(2));
  const resultState = await autoplay(page);
  assert(resultState, 'autoplay finished');
  assert(resultState.runSuccess === true, 'run success, got ' + JSON.stringify(resultState));
  assert(resultState.correct === resultState.gatesTotal, 'all gates correct ' + resultState.correct + '/' + resultState.gatesTotal);
  assert(resultState.wrongList.length === 0, 'no wrong answers');
  assert(resultState.hearts > 0, 'hearts remain, got ' + resultState.hearts);
  assert(await page.locator('#resultScreen').isVisible(), 'result screen visible');
  await page.screenshot({ path: path.join(SHOT_DIR, 'desktop-result.png') });

  // ---------- 答错一题：判定 → 撞门扣血 → 记录错词，仍能通关 ----------
  await page.goto(URL);
  await page.waitForTimeout(500);
  await page.locator('#startBtn').click();
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__DASH3D__.setSpeed(2));
  const wrongGate = await waitGate(page, -32);
  const wrongLane = wrongGate.correctLane === 0 ? 1 : 0;
  await page.evaluate((l) => {
    const cur = window.__DASH3D__.getState().lane;
    window.__DASH3D__.moveLane(l - cur);
  }, wrongLane);
  // 一直待在错误车道，等判定与撞门
  let judged = false;
  let crashed = false;
  const t1 = Date.now();
  while (Date.now() - t1 < 8000) {
    st = await page.evaluate(() => window.__DASH3D__.getState());
    if (st.gatesAnswered >= 1) judged = true;
    if (judged && st.hearts === 2) { crashed = true; break; }
    await page.waitForTimeout(28);
  }
  st = await page.evaluate(() => window.__DASH3D__.getState());
  assert(judged, 'first gate judged');
  assert(crashed, 'wrong gate costs one heart after crash, got hearts=' + st.hearts);
  assert(st.wrongList.length === 1, 'wrong recorded, got ' + JSON.stringify(st.wrongList));
  const wrongResult = await autoplay(page);
  assert(wrongResult && wrongResult.runSuccess === true, 'wrong path still finishes: ' + JSON.stringify(wrongResult));
  assert(wrongResult.wrongList.length === 1, 'wrong list preserved');
  assert(wrongResult.correct === wrongResult.gatesTotal - 1, 'one gate wrong, got ' + wrongResult.correct + '/' + wrongResult.gatesTotal);
  assert(wrongResult.hearts === 2, 'hearts 2 at end, got ' + wrongResult.hearts);
  assert(await page.locator('#wrongReview').isVisible(), 'wrong review visible');
  assert((await page.locator('#wrongList li').count()) === 1, 'wrong review item shown');
  await page.screenshot({ path: path.join(SHOT_DIR, 'desktop-result-wrong.png') });

  // ---------- 移动端 ----------
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(URL);
  await page.waitForTimeout(600);
  assert(await page.locator('#menuScreen').isVisible(), 'mobile menu visible');
  let overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(overflow <= 1, 'mobile menu overflow ' + overflow);
  await shot(page, 'mobile-menu.png');
  await page.locator('#startBtn').click();
  await page.waitForTimeout(700);
  const mobileSample = await canvasOk(page);
  const box = await page.locator('#gameCanvas').boundingBox();
  assert(box && Math.abs(box.width - 390) < 2, 'canvas fills mobile width, got ' + (box && box.width));
  assert(await page.locator('#hud').isVisible(), 'mobile hud visible');
  overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(overflow <= 1, 'mobile play overflow ' + overflow);
  await shot(page, 'mobile-play.png');

  assert(errors.length === 0, 'errors: ' + errors.join(' | '));
  assert(remote.length === 0, 'remote requests: ' + remote.join(' | '));
  assert(await page.evaluate(() => window.THREE && window.THREE.REVISION === '128'), 'three r128 loaded');
  await browser.close();
  console.log('DASH3D CHECK OK  (menu avg=' + menuSample.avg.toFixed(1) + ', play avg=' + playSample.avg.toFixed(1) + ', mobile avg=' + mobileSample.avg.toFixed(1) + ')');
})().catch((e) => { console.error(e); process.exit(1); });
