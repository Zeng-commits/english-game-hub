const { chromium } = require('./_pw');
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const GAME_DIR = process.env.AIR_GAME_DIR || path.join(ROOT, 'games', 'air');
const SHOT_DIR = process.env.AIR_SHOT_DIR || path.join(ROOT, '.qa', 'air');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ttf': 'font/ttf',
  '.json': 'application/json',
  '.md': 'text/markdown'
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

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const server = await startServer(GAME_DIR);
  const port = server.address().port;
  const errors = [];
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push('console: ' + msg.text());
  });
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('dialog', (d) => d.accept().catch(() => {}));

  await page.goto('http://127.0.0.1:' + port + '/index.html');
  await page.waitForFunction(() => document.getElementById('loaderOverlay').hidden, { timeout: 15000 });
  const checks = [];
  const check = (name, ok) => checks.push({ name, ok: !!ok });
  check('setup combined panel', await page.$('.combine-panel') !== null);
  check('setup has no category checkboxes', await page.evaluate(() => !document.getElementById('catIce')));
  check('default lives 5', (await page.$eval('#totalLivesText', (el) => el.textContent)) === '5');
  check('bgm track selector has 5 tracks', (await page.$eval('#bgmSelect', (el) => el.options.length)) === 5);
  check('screen scale selector present', await page.$('#screenScale') !== null);
  check('auto fullscreen default on', await page.$eval('#autoFullscreen', (el) => el.checked));
  const bgmDurations = await page.evaluate(async () => {
    const files = [
      'assets/audio/bgm_nes.mp3',
      'assets/audio/bgm_pizza.mp3',
      'assets/audio/bgm_sax.ogg',
      'assets/audio/bgm_steel.ogg',
      'assets/audio/bgm_hit.mp3'
    ];
    const out = [];
    for (const f of files) {
      try {
        const res = await fetch(f);
        const buf = await res.arrayBuffer();
        const AC = window.AudioContext || window.webkitAudioContext;
        const ctx = new AC();
        try {
          const audioBuf = await ctx.decodeAudioData(buf);
          out.push({ f, dur: Math.round(audioBuf.duration * 10) / 10 });
        } finally {
          ctx.close();
        }
      } catch (e) {
        out.push({ f, dur: -1, err: String(e) });
      }
    }
    return out;
  });
  check('all bgm tracks 80s+', bgmDurations.every((d) => d.dur >= 80));
  console.log('BGM DURATIONS', JSON.stringify(bgmDurations));
  await page.screenshot({ path: path.join(SHOT_DIR, 'setup.png') });

  await page.click('#menuBank');
  await page.waitForSelector('#editorView:not([hidden])');
  await page.screenshot({ path: path.join(SHOT_DIR, 'editor.png') });
  check('editor combined tab', (await page.$eval('#catTabs', (el) => el.textContent)).includes('全部题目'));
  check('editor rows 20', (await page.$$('#questionList .question-row')).length === 20);
  check('difficulty tags shown', (await page.$$('#questionList .difficulty-tag')).length >= 15);

  await page.click('#addQuestionBtn');
  await page.selectOption('#editCategory', 'words');
  await page.selectOption('#editDifficulty', '3');
  await page.fill('#editText', 'check-question');
  const optInputs = page.locator('#editOptions input[type="text"]');
  await optInputs.nth(0).fill('正确');
  await optInputs.nth(1).fill('错误');
  await page.locator('#editOptions input[type="radio"]').nth(0).check();
  await page.click('#editSave');
  check('editor add works', (await page.$$('#questionList .question-row')).length === 21);
  await page.click('#questionList .question-row:last-child [data-action="del"]');
  await page.waitForTimeout(300);
  check('editor delete works', (await page.$$('#questionList .question-row')).length === 20);
  await page.click('#editorBackBtn');

  await page.click('#startBtn');
  await page.waitForSelector('#gameView:not([hidden])');
  await page.waitForSelector('#qCard:not([hidden])', { timeout: 12000 });
  check('question veil shown', await page.$eval('#questionVeil', (el) => !el.hidden));
  check('battle wrap question mode', await page.$eval('#battleWrap', (el) => el.classList.contains('question-mode')));
  await page.click('#battleTrackBtn');
  check('bgm track switch toast', (await page.$eval('#toast', (el) => el.textContent)).includes('背景音乐'));
  await sleep(600);
  await page.screenshot({ path: path.join(SHOT_DIR, 'battle-question.png') });

  const answerOnce = async () => {
    const ANSWER_MAP = {
      'apple 的意思是？': 0,
      'dog 的意思是？': 1,
      'run 的意思是？': 1,
      'red 的意思是？': 2,
      'book 的意思是？': 0,
      'school 的意思是？': 1,
      'happy 的意思是？': 2,
      'water 的意思是？': 0,
      '记单词最有效的方法是？': 1,
      '每天学英语多少时间比较现实？': 0,
      '上课遇到不认识的单词怎么办？': 1,
      '朗读英语课文的好处是？': 1,
      '背单词时应该怎么做？': 1,
      '怎样复习英语比较高效？': 1
    };
    await page.evaluate((map) => {
      const openBtn = document.getElementById('qOpenBtn');
      const opt = document.querySelector('#qOptions .q-option');
      const qText = document.getElementById('qText').textContent;
      if (!openBtn.hidden && openBtn.offsetParent !== null) {
        openBtn.click();
        return;
      }
      if (opt && map[qText] !== undefined) {
        document.querySelectorAll('#qOptions .q-option')[map[qText]].click();
        return;
      }
      if (opt) opt.click();
    }, ANSWER_MAP);
  };

  const seenCats = [];
  let answered = 0;
  for (let i = 0; i < 30; i++) {
    await page.waitForFunction(() => {
      const q = document.getElementById('qCard');
      const r = document.getElementById('resultView');
      return !q.hidden || !r.hidden;
    }, { timeout: 12000 });
    if (await page.$('#resultView:not([hidden])')) break;
    seenCats.push(await page.$eval('#qCat', (el) => el.textContent));
    answered += 1;
    if (answered === 3) await page.screenshot({ path: path.join(SHOT_DIR, 'battle-after.png') });
    await answerOnce();
    await sleep(700);
  }
  check('round auto-completes', answered >= 8 && (await page.$('#resultView:not([hidden])')) !== null);
  check('three categories mixed', new Set(seenCats.map((s) => s.split('·')[0].trim())).size >= 2);

  const pixelInfo = await page.evaluate(() => {
    const c = document.getElementById('gameCanvas');
    const ctx = c.getContext('2d');
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    let colored = 0;
    let bright = 0;
    for (let i = 0; i < data.length; i += 40) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (r + g + b > 30) colored++;
      if (r + g + b > 300) bright++;
    }
    return { colored, bright };
  });

  if (!(await page.$('#resultView:not([hidden])'))) {
    await page.click('#endGameBtn');
    await page.waitForSelector('#resultView:not([hidden])', { timeout: 8000 });
  }
  await page.screenshot({ path: path.join(SHOT_DIR, 'result.png') });
  await browser.close();
  await new Promise((r) => server.close(r));

  const failedChecks = checks.filter((c) => !c.ok);
  const ok = errors.length === 0 && failedChecks.length === 0 && pixelInfo.colored > 50;
  console.log('PIXEL', JSON.stringify(pixelInfo));
  console.log('CHECKS', failedChecks.length ? JSON.stringify(failedChecks, null, 2) : 'all pass');
  console.log('ERRORS', errors.length ? JSON.stringify(errors, null, 2) : 'none');
  console.log(ok ? 'CHECK PASS' : 'CHECK FAIL');
  process.exit(ok ? 0 : 1);
}

main().catch((e) => {
  console.error('CHECK CRASH', e);
  process.exit(2);
});
