// 作品集首页 · 验收脚本
// 覆盖：首页资源全部可加载且无控制台报错 / 内部链接可达 / 图片正常显示 / 三档视口无横向溢出 / 滚动后内容全部显现 / 四个游戏入口可进入并能返回首页
// 运行：node tools/site-check.js   （需先安装 playwright，或设置 PLAYWRIGHT_PATH）
const { chromium } = require('./_pw');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.ttf': 'font/ttf', '.json': 'application/json', '.md': 'text/plain; charset=utf-8',
  '.webp': 'image/webp'
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      if (p === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      const file = path.join(ROOT, p);
      fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); res.end('not found'); return; }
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

(async () => {
  const server = await startServer();
  const port = server.address().port;
  const base = 'http://127.0.0.1:' + port + '/';
  const browser = await chromium.launch({ executablePath: CHROME });

  // ---------- 1. 首页：桌面 ----------
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  const failed = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); });
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForTimeout(600);

  assert((await page.title()).includes('英语游戏馆'), 'title');
  assert((await page.locator('.game-card').count()) === 4, 'four game cards');
  assert((await page.locator('.nav-brand').count()) === 1, 'brand');

  // 所有图片都能加载
  const badImgs = await page.evaluate(() => Array.from(document.images).filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.currentSrc || i.src));
  assert(badImgs.length === 0, 'images failed: ' + badImgs.join(', '));

  // 所有站内链接都指向存在的文件
  const hrefs = await page.evaluate(() => Array.from(document.querySelectorAll('a[href]')).map((a) => a.getAttribute('href')).filter((h) => h && !/^(#|https?:|mailto:)/.test(h)));
  const uniqueHrefs = Array.from(new Set(hrefs));
  assert(uniqueHrefs.length >= 4, 'internal links present: ' + uniqueHrefs.length);
  for (const h of uniqueHrefs) {
    const url = new URL(h, base).href;
    const resp = await ctx.request.get(url);
    assert(resp.status() === 200, 'link target ' + h + ' status ' + resp.status());
  }

  // 滚动整页，触发所有显现动画
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= total; y += 600) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(90);
  }
  await page.waitForTimeout(500);
  assert((await page.evaluate(() => document.querySelectorAll('[data-reveal]:not(.in)').length)) === 0, 'all reveal blocks shown');
  assert((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1, 'desktop overflow');

  // 导航锚点可用
  await page.locator('.nav-brand').click();
  await page.waitForFunction(() => window.scrollY < 40, null, { timeout: 4000 }).catch(() => {});
  assert((await page.evaluate(() => window.scrollY)) < 40, 'brand link goes to top');
  await page.locator('.nav-cta').click();
  await page.waitForFunction(() => {
    const r = document.getElementById('games').getBoundingClientRect();
    return r.top >= 60 && r.top <= 200;
  }, null, { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(250);
  const gTop = await page.evaluate(() => Math.round(document.getElementById('games').getBoundingClientRect().top));
  assert(gTop >= 60 && gTop <= 200, 'nav CTA scrolls to games section, top=' + gTop);

  // ---------- 2. 四款游戏入口：进入 + 返回 ----------
  const entries = [
    ['detective', '单词侦探社', '.case-options'],
    ['town', '单词小镇', '.login-view'],
    ['dash3d', '单词冲刺 3D', '#menuScreen'],
    ['air', '问答空战', '.menu-rail'],
  ];
  for (const [slug, title, sel] of entries) {
    await page.goto(base + 'games/' + slug + '/index.html', { waitUntil: 'load' });
    await page.waitForTimeout(700);
    assert((await page.title()).includes(title), slug + ' title: ' + (await page.title()));
    assert(await page.locator(sel).first().isVisible(), slug + ' main view visible');
    const home = page.locator('a[href="../../index.html"]').first();
    assert((await home.count()) === 1, slug + ' has home link');
    assert(await home.isVisible(), slug + ' home link visible');
    await home.click();
    await page.waitForLoadState('load');
    await page.waitForTimeout(300);
    assert(new URL(page.url()).pathname === '/index.html' || new URL(page.url()).pathname === '/', slug + ' back to portal, got ' + page.url());
  }

  assert(errors.length === 0, 'console/page errors: ' + errors.join(' | '));
  assert(failed.length === 0, 'failed requests: ' + failed.join(' | '));
  await ctx.close();

  // ---------- 3. 其它视口：无横向溢出 ----------
  for (const [w, h, mobile] of [[1024, 768, false], [820, 1100, false], [390, 844, true], [360, 740, true]]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: mobile });
    const p = await c.newPage();
    await p.goto(base, { waitUntil: 'load' });
    await p.waitForTimeout(400);
    const overflow = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth);
    assert(overflow <= 1, 'overflow at ' + w + 'px: ' + overflow);
    // 主标题不应被裁切
    const clip = await p.evaluate(() => {
      const el = document.getElementById('hero-title');
      const r = el.getBoundingClientRect();
      return r.right > window.innerWidth + 1 || r.left < -1;
    });
    assert(!clip, 'hero title clipped at ' + w);
    await c.close();
  }

  await browser.close();
  server.close();
  console.log('SITE CHECK OK  (links=' + uniqueHrefs.length + ', games=4, viewports=5)');
})().catch((e) => { console.error(e); process.exit(1); });
