const { chromium } = require('./_pw');
const { pathToFileURL } = require('url');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const GAME = path.join(ROOT, 'games', 'town', 'index.html');
const SHOT_DIR = process.env.WORDTOWN_SHOT_DIR || path.join(ROOT, '.qa', 'town');
const BACKUP = path.join(os.tmpdir(), 'word-town-backup.json');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png'
};

function startServer(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let pathname = decodeURIComponent(req.url.split('?')[0]);
      if (pathname === '/') pathname = '/index.html';
      if (pathname === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }
      const file = path.join(dir, pathname);
      fs.readFile(file, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end('not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function waitFor(page, fn, msg, timeout) {
  const end = Date.now() + (timeout || 8000);
  while (Date.now() < end) {
    try {
      const v = await fn();
      if (v) return v;
    } catch (e) {
      // keep waiting
    }
    await page.waitForTimeout(40);
  }
  throw new Error(msg || 'waitFor timeout');
}

async function shot(page, name) {
  if (!fs.existsSync(SHOT_DIR)) fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: false });
}

async function state(page) {
  return page.evaluate(() => window.__WORDTOWN__.getState());
}

async function setupTeacher(page) {
  await page.locator('#teacherSetup').waitFor({ state: 'visible' });
  await page.fill('#setupPw1', 'teacher123');
  await page.fill('#setupPw2', 'teacher123');
  await page.click('#teacherSetupBtn');
  await page.locator('#teacherLoginForm').waitFor({ state: 'visible' });
  await page.fill('#teacherPasswordInput', 'teacher123');
  await page.click('#teacherLoginBtn');
  await page.locator('#teacherView').waitFor({ state: 'visible' });
}

async function loginTeacher(page) {
  await page.click('#roleTabTeacher');
  await page.locator('#teacherLoginForm').waitFor({ state: 'visible' });
  await page.fill('#teacherPasswordInput', 'teacher123');
  await page.click('#teacherLoginBtn');
  await page.locator('#teacherView').waitFor({ state: 'visible' });
}

async function loginStudent(page, name) {
  await page.click('#roleTabStudent');
  await page.locator('#studentPanel').waitFor({ state: 'visible' });
  await page.selectOption('#studentSelect', { label: name });
  await page.fill('#studentPasswordInput', '1234');
  await page.click('#studentLoginBtn');
  await page.locator('#studentView').waitFor({ state: 'visible' });
  await page.waitForTimeout(300);
}

async function canvasOk(page) {
  const sample = await page.evaluate(() => window.__WORDTOWN__.sampleCanvas());
  assert(sample && sample.w > 0 && sample.h > 0, 'canvas size ' + JSON.stringify(sample));
  assert(sample.non > 0.3, 'canvas too blank ' + JSON.stringify(sample));
  assert(sample.max - sample.min > 20, 'canvas low contrast ' + JSON.stringify(sample));
  return sample;
}

async function texturesOk(page) {
  return waitFor(page, () => page.evaluate(() => {
    const t = window.__WORDTOWN__.texturesReady();
    return t.brick && t.glass && t.gold && t.roof && t.grass;
  }), 'textures loaded');
}

async function createStudent(page) {
  await page.click('#addStudentBtn');
  await page.locator('#studentModal').waitFor({ state: 'visible' });
  await page.fill('#studentNameInput', '小明');
  await page.fill('#studentPwInput', '1234');
  await page.click('#studentSaveBtn');
  await waitFor(page, () => page.evaluate(() => window.__WORDTOWN__.getState().students.length === 1), 'student created');
}

async function directAdd(page, kind, qty) {
  await page.click(`.seg-btn[data-kind="${kind}"]`);
  await page.fill('#teacherQtyInput', String(qty));
  await page.click('#teacherDirectBtn');
}

async function studentSubmit(page, qNew, qReview, qConfuse, note) {
  await page.click('.side-tab[data-stab="add"]');
  await page.fill('#stuNewQty', String(qNew));
  await page.fill('#stuReviewQty', String(qReview));
  await page.fill('#stuConfuseQty', String(qConfuse));
  await page.fill('#stuNoteInput', note || '');
  await page.click('#stuSubmitBtn');
}

(async () => {
  const server = await startServer(path.join(ROOT, 'games', 'town'));
  const URL = 'http://127.0.0.1:' + server.address().port + '/index.html';
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  const remote = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('request', (r) => {
    const u = r.url();
    if (/^https?:/i.test(u) && u.indexOf('127.0.0.1') === -1) remote.push(u);
  });
  page.on('dialog', (d) => d.accept());

  await page.goto(URL);
  await page.waitForTimeout(400);
  assert(await page.locator('#loginView').isVisible(), 'login visible');
  const loginSample = await page.evaluate(() => {
    const c = document.getElementById('loginTown');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let non = 0;
    for (let i = 0; i < d.length; i += 97) if (d[i + 3] > 0) non++;
    return non / Math.ceil(d.length / 97);
  });
  assert(loginSample > 0.6, 'login town art blank ' + loginSample);
  await shot(page, 'desktop-login.png');

  await setupTeacher(page);
  await createStudent(page);
  await directAdd(page, 'new', 2);
  let st = await state(page);
  assert(st.students[0].count === 2 && st.students[0].new === 2, 'direct add 2 bricks, got ' + JSON.stringify(st.students[0]));

  await page.click('#teacherLogoutBtn');
  await loginStudent(page, '小明');
  st = await state(page);
  assert(st.role === 'student' && st.student.count === 2 && st.student.pending === 0, 'student initial state ' + JSON.stringify(st));

  await studentSubmit(page, 2, 1, 1, '本周完成');
  await waitFor(page, () => page.evaluate(() => window.__WORDTOWN__.getState().student.pending === 4), 'pending 4 units');
  st = await state(page);
  assert(st.student.count === 2 && st.student.pending === 4, 'pending after submit ' + JSON.stringify(st.student));
  const subCount = await page.evaluate(() => window.__WORDTOWN__.getDb().students[0].submissions.length);
  assert(subCount === 3, 'three submissions created, got ' + subCount);
  await shot(page, 'desktop-student-pending.png');

  await page.click('#studentLogoutBtn');
  await loginTeacher(page);
  await waitFor(page, () => page.evaluate(() => window.__WORDTOWN__.getState().students[0].pending === 4), 'teacher sees 4 pending');
  assert(await page.locator('#pendingList .record-row').count() === 3, 'three pending rows');
  await shot(page, 'desktop-teacher-pending.png');

  await page.click('#approveAllBtn');
  await waitFor(page, () => page.evaluate(() => {
    const s = window.__WORDTOWN__.getState().students[0];
    return s.count === 6 && s.pending === 0;
  }), 'approve all -> 6 bricks');
  st = await state(page);
  assert(st.students[0].rank === '小镇', 'rank town, got ' + st.students[0].rank);
  await shot(page, 'desktop-teacher-approved.png');

  const dump = await page.evaluate(() => JSON.stringify(window.__WORDTOWN__.getDb()));
  fs.writeFileSync(BACKUP, dump, 'utf8');

  await page.click('#undoBtn');
  await waitFor(page, () => page.evaluate(() => window.__WORDTOWN__.getState().students[0].count === 5), 'undo -> 5 bricks');
  await page.setInputFiles('#importFile', BACKUP);
  await waitFor(page, () => page.evaluate(() => window.__WORDTOWN__.getState().students[0].count === 6), 'import restores 6 bricks');

  await page.click('#teacherLogoutBtn');
  await loginStudent(page, '小明');
  const sample = await canvasOk(page);
  await texturesOk(page);
  assert(sample.avg > 10, 'student canvas has content');
  st = await state(page);
  assert(st.student.rank === '小镇' && st.student.landmarks.indexOf('公园') !== -1, 'rank and park landmark ' + JSON.stringify(st.student));
  await shot(page, 'desktop-student-town.png');

  const matId = await page.evaluate(() => {
    const ms = window.__WORDTOWN__.getDb().students[0].materials.filter((m) => m.x === 0 && m.y === 0);
    ms.sort((a, b) => b.z - a.z);
    return ms[0].id;
  });
  const fromPt = await page.evaluate((id) => window.__WORDTOWN__.screenFor(id), matId);
  const toPt = await page.evaluate(() => window.__WORDTOWN__.screenForTile(5, 2, 0));
  assert(fromPt && toPt, 'drag coordinates available');
  await page.mouse.move(fromPt.x, fromPt.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(
      Math.round(fromPt.x + (toPt.x - fromPt.x) * i / 8),
      Math.round(fromPt.y + (toPt.y - fromPt.y) * i / 8)
    );
  }
  await page.mouse.up();
  await page.waitForTimeout(200);
  const moved = await page.evaluate((id) => {
    const m = window.__WORDTOWN__.getDb().students[0].materials.find((x) => x.id === id);
    return m ? { x: m.x, y: m.y, z: m.z } : null;
  }, matId);
  assert(moved && moved.x === 5 && moved.y === 2 && moved.z === 0, 'material dragged to 5,2,0, got ' + JSON.stringify(moved));

  await page.goto(URL);
  await page.waitForTimeout(500);
  await page.locator('#studentView').waitFor({ state: 'visible' });
  await canvasOk(page);
  const afterReload = await page.evaluate((id) => {
    const m = window.__WORDTOWN__.getDb().students[0].materials.find((x) => x.id === id);
    return m ? { x: m.x, y: m.y, z: m.z } : null;
  }, matId);
  assert(afterReload && afterReload.x === 5 && afterReload.y === 2, 'position persists after reload ' + JSON.stringify(afterReload));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(URL);
  await page.waitForTimeout(500);
  await page.locator('#studentView').waitFor({ state: 'visible' });
  await canvasOk(page);
  let overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(overflow <= 1, 'mobile student overflow ' + overflow);
  // 手机端学生标题保持单行，四项材料单独成行而不是把标题挤成竖排
  const mobileHead = await page.evaluate(() => {
    const h1 = document.querySelector('#studentView .brand-text h1').getBoundingClientRect();
    const chips = document.querySelector('#studentView .count-chips').getBoundingClientRect();
    const brand = document.querySelector('#studentView .brand').getBoundingClientRect();
    return { h1w: Math.round(h1.width), h1h: Math.round(h1.height), chipsTop: Math.round(chips.top), brandBottom: Math.round(brand.bottom) };
  });
  assert(mobileHead.h1h < 34 && mobileHead.h1w > 70, 'student title stays on one line ' + JSON.stringify(mobileHead));
  assert(mobileHead.chipsTop >= mobileHead.brandBottom - 2, 'material chips sit under the title row ' + JSON.stringify(mobileHead));
  await shot(page, 'mobile-student.png');

  await page.click('#studentLogoutBtn');
  await loginTeacher(page);
  await page.locator('#teacherView').waitFor({ state: 'visible' });
  overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(overflow <= 1, 'mobile teacher overflow ' + overflow);
  await shot(page, 'mobile-teacher.png');

  assert(errors.length === 0, 'errors: ' + errors.join(' | '));
  assert(remote.length === 0, 'remote requests: ' + remote.join(' | '));

  await browser.close();
  server.close();
  console.log('WORD TOWN CHECK OK');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
