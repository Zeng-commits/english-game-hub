// 单词侦探社 · 验收脚本
// 覆盖：首页布局 / 新建词单并持久化 / 四个案件素材 / 答错→重试→完成一局 / 专家级限时 / 移动端无横向溢出
// 运行：node tools/detective-check.js   （需先安装 playwright，或设置 PLAYWRIGHT_PATH）
const { chromium } = require('./_pw');
const { pathToFileURL } = require('url');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const URL = pathToFileURL(path.join(ROOT, 'games', 'detective', 'index.html')).href;
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function imgOk(page, sel) {
  return page.evaluate((s) => {
    const el = document.querySelector(s);
    return !!el && el.complete && el.naturalWidth > 0;
  }, sel);
}

// 反复作答直到出现结算页；onFirstWrong 在第一次遇到选择题时故意点错
async function playToResult(page, opts) {
  opts = opts || {};
  let wrongDone = !opts.wrongFirst;
  let guard = 0;
  while (!(await page.locator('#resultView').isVisible())) {
    guard++;
    assert(guard < 120, 'playToResult guard');
    if (await page.locator('#storyArea').isVisible()) {
      if (await page.locator('#choiceArea').isVisible()) {
        await page.locator('#choiceABtn').click();
      } else {
        await page.locator('#continueBtn').click();
      }
      await page.waitForTimeout(120);
      continue;
    }
    if (await page.locator('#wrongFeedback').isVisible()) {
      await page.locator('#retryBtn').click();
      await page.waitForTimeout(100);
      continue;
    }
    if (await page.evaluate(() => !document.querySelector('#questionArea').hidden)) {
      if (await page.locator('#choiceOptions').isVisible()) {
        const n = await page.locator('.choice-answer').count();
        const order = [];
        for (let i = 0; i < n; i++) order.push(i);
        if (!wrongDone) order.reverse(); // 反序点，第一次很可能点是错的
        for (const i of order) {
          await page.locator('.choice-answer').nth(i).click();
          await page.waitForTimeout(140);
          if (await page.locator('#wrongFeedback').isVisible()) {
            wrongDone = true;
            await page.locator('#retryBtn').click();
            await page.waitForTimeout(120);
          } else {
            break;
          }
        }
      } else {
        await page.locator('#correctBtn').click();
        await page.waitForTimeout(120);
      }
    }
    await page.waitForTimeout(120);
  }
  return guard;
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));

  await page.goto(URL);
  await page.waitForTimeout(500);
  assert(await page.locator('.app-header').isVisible(), 'header visible');
  assert(await page.locator('.home-link').getAttribute('href') === '../../index.html', 'home link back to arcade');
  assert((await page.locator('.case-option').count()) === 4, 'four cases');
  for (const id of ['noodle', 'kingdom', 'catcan', 'soup']) {
    assert(await imgOk(page, '.case-option[data-case="' + id + '"] .case-thumb'), id + ' thumb loads');
  }

  // 桌面端：面板收起编辑器时词单面板应占满整行
  const widths = await page.evaluate(() => {
    const l = document.querySelector('.setup-layout').getBoundingClientRect();
    const p = document.querySelector('.list-panel').getBoundingClientRect();
    return { layout: Math.round(l.width), panel: Math.round(p.width) };
  });
  assert(widths.panel >= widths.layout - 4, 'list panel fills layout: ' + JSON.stringify(widths));

  // 新建词单（6 个词）并保存
  await page.locator('#sampleListBtn').click();
  await page.waitForTimeout(200);
  await page.locator('#newListBtn').click();
  await page.locator('#editorPanel').waitFor({ state: 'visible' });
  await page.locator('#listNameInput').fill('Unit 3 验收词单');
  const words = [['apple', '苹果'], ['banana', '香蕉'], ['orange', '橙子'], ['grape', '葡萄'], ['pear', '梨'], ['peach', '桃子']];
  for (let i = 0; i < words.length; i++) {
    if (i > 0) await page.locator('#addWordBtn').click();
    const row = page.locator('.word-row').nth(i);
    await row.locator('input').nth(0).fill(words[i][0]);
    await row.locator('input').nth(1).fill(words[i][1]);
  }
  const split = await page.evaluate(() => {
    const l = document.querySelector('.setup-layout').getBoundingClientRect();
    const p = document.querySelector('.list-panel').getBoundingClientRect();
    const e = document.querySelector('#editorPanel').getBoundingClientRect();
    return { panelW: Math.round(p.width), editorW: Math.round(e.width) };
  });
  assert(split.editorW >= 300 && split.panelW >= 400, 'editor opens as right column: ' + JSON.stringify(split));
  await page.locator('#saveListBtn').click();
  await page.waitForTimeout(300);
  assert(!(await page.locator('#editorPanel').isVisible()), 'editor closed after save');
  const cardCount = await page.locator('.list-card').count();
  assert(cardCount === 2, 'sample + custom list cards, got ' + cardCount);
  assert((await page.locator('.list-card h3').allTextContents()).some((t) => t.includes('Unit 3 验收词单')), 'custom list card visible');

  // 刷新后仍存在
  await page.reload();
  await page.waitForTimeout(400);
  assert((await page.locator('.list-card h3').allTextContents()).some((t) => t.includes('Unit 3 验收词单')), 'list persisted');

  // 启蒙级 + 第一个案件：标记一题答错 → 重试 → 完成
  await page.locator('.level-option[data-level="easy"]').click();
  await page.locator('.case-option[data-case="noodle"] .case-start').click();
  await page.locator('#gameView').waitFor({ state: 'visible' });
  assert((await page.locator('#gameCaseName').textContent()) === '忘情牛肉面馆失窃案', 'case title');
  assert((await page.locator('#storyScene').getAttribute('src')) === 'assets/case-noodle.svg', 'case art used');
  assert(await imgOk(page, '#storyScene'), 'case art loads');
  assert((await page.locator('#endGameBtn').isVisible()), 'end button visible');
  await playToResult(page, { wrongFirst: true });
  assert(await page.locator('#resultView').isVisible(), 'result visible');
  assert((await page.locator('#resultFound').textContent()) === '8 / 8', '8/8 found');
  const acc = await page.locator('#resultAccuracy').textContent();
  assert(/%/.test(acc) && !acc.startsWith('100'), 'accuracy reflects the mistake, got ' + acc);

  // 专家级限时
  await page.locator('#backToListsBtn').click();
  await page.waitForTimeout(300);
  await page.locator('.level-option[data-level="expert"]').click();
  await page.locator('.case-option[data-case="soup"] .case-start').click();
  await page.locator('#gameView').waitFor({ state: 'visible' });
  await page.locator('#continueBtn').click();
  await page.locator('#questionArea').waitFor({ state: 'visible' });
  assert(await page.locator('#timerStat').isVisible(), 'expert timer visible');
  const t0 = await page.locator('#timerText').textContent();
  await page.waitForTimeout(1200);
  assert((await page.locator('#timerText').textContent()) !== t0, 'timer ticks');
  assert(await imgOk(page, '#storyScene'), 'soup art loads');
  await page.locator('#endGameBtn').click();
  await page.locator('#resultView').waitFor({ state: 'visible' });

  // 移动端
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(URL);
  await page.waitForTimeout(400);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(overflow <= 1, 'mobile overflow ' + overflow);
  const cols = await page.evaluate(() => getComputedStyle(document.querySelector('.case-options')).gridTemplateColumns.split(' ').length);
  assert(cols === 1, 'mobile case options single column, got ' + cols);
  assert(errors.length === 0, 'errors: ' + errors.join(' | '));

  await browser.close();
  console.log('DETECTIVE CHECK OK');
})().catch((e) => { console.error(e); process.exit(1); });
