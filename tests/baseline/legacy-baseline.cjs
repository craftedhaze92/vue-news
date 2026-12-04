// Baseline scenarios for the legacy Vue 2 app (tag: legacy-vue2).
// Intercepts api.hnpwa.com with tests/fixtures/hn and injects delays/failures.
// Usage: see tests/baseline/README.md
const { chromium } = (() => {
  try { return require('@playwright/test'); } catch { return require('playwright'); }
})();
const fs = require('node:fs');
const path = require('node:path');

const FIXTURES = path.join(__dirname, '..', 'fixtures', 'hn');
const BASE = process.env.LEGACY_BASE_URL || 'http://localhost:5173/vue-news';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (rel) => {
  const p = path.join(FIXTURES, rel);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : 'null';
};
const list = (cat) => JSON.parse(read(`${cat}/1.json`));
const firstTitle = (cat) => list(cat)[0].title.trim();

// rules: { news: {delay, status}, item: {...} | () => {...} }
async function setup(browser, rules = {}) {
  const page = await browser.newPage();
  const log = { requests: [], console: [] };
  page.on('console', (m) => { if (m.type() === 'error') log.console.push(m.text().split('\n')[0]); });
  page.on('pageerror', (e) => log.console.push('pageerror: ' + e.message));
  await page.route('https://api.hnpwa.com/**', async (route) => {
    const rel = new URL(route.request().url()).pathname.replace(/^\/v0\//, ''); // news/1.json
    const kind = rel.split('/')[0];
    log.requests.push(rel);
    const rule = typeof rules[kind] === 'function' ? rules[kind]() : rules[kind] || {};
    if (rule.delay) await sleep(rule.delay);
    if (rule.status) return route.fulfill({ status: rule.status, body: 'error' });
    return route.fulfill({ status: 200, contentType: 'application/json', body: read(rel) });
  });
  return { page, log };
}

async function shownCategory(page) {
  const shown = await page.$$eval('.news-title', (els) => els.map((e) => e.textContent.trim()));
  if (!shown.length) return 'EMPTY';
  return ['news', 'ask', 'jobs'].find((c) => shown[0] === firstTitle(c)) || 'UNKNOWN';
}
const spinnerVisible = async (page) => !!(await page.$('.lds-facebook'));

const scenarios = {
  'B-01': async (b) => {
    const { page, log } = await setup(b);
    await page.goto(BASE + '/'); await page.waitForSelector('.news-title');
    return { url: page.url(), shown: await shownCategory(page), count: (await page.$$('.post')).length,
      spinner: await spinnerVisible(page), requests: log.requests };
  },
  'B-02': async (b) => {
    const { page } = await setup(b, { ask: { status: 500 } });
    await page.goto(BASE + '/news'); await page.waitForSelector('.news-title');
    await page.click('text=Ask'); await sleep(1500);
    return { url: page.url(), shown: await shownCategory(page), spinner: await spinnerVisible(page) };
  },
  'B-03': async (b) => {
    const { page } = await setup(b, { news: { status: 500 } });
    await page.goto(BASE + '/news'); await sleep(1500);
    return { url: page.url(), shown: await shownCategory(page), spinner: await spinnerVisible(page),
      bodyText: (await page.innerText('#app')).replace(/\s+/g, ' ') };
  },
  'B-04': async (b) => {
    const { page } = await setup(b, { ask: { delay: 2000 }, jobs: { delay: 200 } });
    await page.goto(BASE + '/news'); await page.waitForSelector('.news-title');
    await page.click('text=Ask'); await sleep(50); await page.click('text=Jobs');
    await sleep(600); const at600ms = { url: page.url(), shown: await shownCategory(page) };
    await sleep(2500); const at3100ms = { url: page.url(), shown: await shownCategory(page) };
    return { at600ms, at3100ms };
  },
  'B-05': async (b) => {
    const { page } = await setup(b, { ask: { delay: 2000 } });
    await page.goto(BASE + '/news'); await page.waitForSelector('.news-title');
    await page.click('text=Ask'); await sleep(50); await page.click('text=News'); await sleep(3500);
    return { url: page.url(), shown: await shownCategory(page), spinnerAfter3500ms: await spinnerVisible(page) };
  },
  'B-06': async (b) => {
    let n = 0;
    const { page } = await setup(b, { item: () => (n++ === 0 ? {} : { delay: 1500 }) });
    await page.goto(BASE + '/ask'); await page.waitForSelector('.news-title');
    const links = await page.$$('.news-title a');
    const A = (await links[0].innerText()).trim(); const B = (await links[1].innerText()).trim();
    await links[0].click(); await page.waitForSelector('h2'); await sleep(300);
    await page.goBack(); await page.waitForSelector('.news-title'); await sleep(600);
    await (await page.$$('.news-title a'))[1].click(); await sleep(400);
    const duringLoading = (await page.innerText('h2')).trim(); const spinner = await spinnerVisible(page);
    await sleep(1600);
    return { A, B, duringLoading, spinnerDuringLoading: spinner, after: (await page.innerText('h2')).trim() };
  },
  'B-06a': async (b) => {
    const [a, c] = list('ask');
    const { page, log } = await setup(b);
    await page.goto(`${BASE}/item/${a.id}`); await page.waitForSelector('h2');
    await page.evaluate((id) => { history.pushState({}, '', `/vue-news/item/${id}`); dispatchEvent(new PopStateEvent('popstate')); }, c.id);
    await sleep(1000);
    return { url: page.url(), shownTitle: (await page.innerText('h2')).trim(), expected: c.title,
      itemRequests: log.requests.filter((r) => r.startsWith('item/')) };
  },
  'B-07': async (b) => {
    const { page } = await setup(b, { item: { delay: 1500 } });
    await page.goto(`${BASE}/item/${list('ask')[0].id}`); await sleep(400);
    return { hasUndefinedText: (await page.innerText('#app')).includes('undefined'),
      hasUserUndefinedLink: (await page.innerHTML('#app')).includes('/user/undefined') };
  },
  'B-08': async (b) => {
    const { page, log } = await setup(b);
    await page.goto(BASE + '/item/99999999999'); await sleep(1000);
    return { text: (await page.innerText('#app')).replace(/\s+/g, ' '), console: log.console };
  },
  'B-09': async (b) => {
    const { page } = await setup(b);
    await page.goto(BASE + '/unknown'); await sleep(800);
    return { text: (await page.innerText('#app')).replace(/\s+/g, ' ') };
  },
  'B-10': async (b) => {
    const { page, log } = await setup(b);
    await page.setViewportSize({ width: 1280, height: 400 });
    await page.goto(BASE + '/ask'); await page.waitForSelector('.news-title');
    await page.evaluate(() => window.scrollTo(0, 800)); await sleep(200);
    const scrollBefore = await page.evaluate(() => window.scrollY);
    await (await page.$$('.news-title a'))[12].click(); await page.waitForURL(/item/); await sleep(800);
    await page.goBack(); await page.waitForSelector('.news-title'); await sleep(800);
    return { scrollBefore, scrollAfterBack: await page.evaluate(() => window.scrollY),
      listRequests: log.requests.filter((r) => r.startsWith('ask/')).length, requests: log.requests };
  },
  'B-11': async (b) => {
    const { page } = await setup(b);
    await page.goto(BASE + '/user/mtlynch'); await page.waitForSelector('.fa-user', { state: 'attached' }); await sleep(2500);
    return page.$eval('.fa-user', (el) => ({ fontFamily: getComputedStyle(el, '::before').fontFamily,
      width: el.getBoundingClientRect().width }));
  },
};

(async () => {
  const results = {};
  for (const [id, fn] of Object.entries(scenarios)) {
    const browser = await chromium.launch();
    try { results[id] = await fn(browser); } catch (e) { results[id] = { error: e.message }; } finally { await browser.close(); }
  }
  const out = { measuredAt: new Date().toISOString(), base: BASE, results };
  if (process.env.BASELINE_OUT) fs.writeFileSync(process.env.BASELINE_OUT, JSON.stringify(out, null, 2) + '\n');
  console.log(JSON.stringify(out, null, 2));
})();
