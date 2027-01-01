// The web app in a real browser (CI, after the web app is built; Mojtaba 2026-11-15: «CI/CD کامل»): the server is started
// with a file database in a temporary folder and the built app (app-web), a guest signs in, and the main pages open
// without an error, and the home start button starts a test. Needs the `playwright` package and its Chromium:
// `npm run test:e2e` (the workflow installs them).
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const PORT = 3980 + Math.floor(Math.random() * 9);
const B = `http://127.0.0.1:${PORT}`;
let server, dir, browser, log = '';

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tp-e2e-'));
  const env = { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', DB_FILE: path.join(dir, 'db.json') };
  for (const k of ['TP_VAULT_SECRET', 'ORACLE_CONNECT_STRING', 'DATABASE_URL', 'OCI_BUCKET', 'INVITE_CODE']) delete env[k];
  server = spawn(process.execPath, ['server.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  server.stdout.on('data', d => { log += d; });
  server.stderr.on('data', d => { log += d; });
  let up = false;
  for (let i = 0; i < 60 && !up; i++) {
    try { const r = await fetch(`${B}/api/health`); up = r.ok && (await r.json()).db; } catch { /* not up yet */ }
    if (!up) await new Promise(r => setTimeout(r, 500));
  }
  if (!up) throw new Error(`the server did not start:\n${log}`);
  browser = await chromium.launch();
});
after(async () => {
  if (browser) await browser.close();
  if (server) server.kill();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

// A page of the app as a signed-in guest in the given language, with every page error collected.
async function createGuest() {
  const r = await fetch(`${B}/api/guest`, { method: 'POST', headers: { 'x-client': 'app' } });
  assert.equal(r.status, 200, 'guest');
  const { token } = await r.json();
  return token;
}

// The mock history cases share a guest, each with its own browser storage.
let dashboardGuest;
async function open(pathname, ui = 'fa', scheme, palette = scheme && ({en:'violet',fa:'emerald',da:'coral'})[ui]) {
  const token = scheme ? await (dashboardGuest ??= createGuest()) : await createGuest();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(([t, u, palette]) => {
    if (palette) localStorage.setItem('tp.palette', palette);
    localStorage.setItem('tp.onboarded', '4'); localStorage.setItem('tp_token', t); localStorage.setItem('tp.ui', u);
  }, [token, ui, palette]);
  if (scheme) {
    await ctx.route('**/api/courseprogress', route => route.fulfill({
      json: { done: ui === 'da' ? {} : { 'car-check': 100, belts: 200, 'retired-lesson': 300 } }
    }));
    await ctx.route('**/api/me', async route => {
      const response = await route.fetch();
      const json = await response.json();
      // Start each fixture in system mode. A previous test may have saved a manual
      // override on the shared guest, even though browser storage is isolated.
      json.settings = { ...json.settings, ui, palette, mode: 'system', langChosen: true };
      const results = [[4,25],[9,25],[25,25],[8,10],[4,5],[12,15],[16,20],[0,5],[14,15],[10,20],[20,25],[22,25]];
      json.attempts = results.map(([right, total], i) => {
        const score = ui === 'da' ? Math.min(right, Math.floor(total * 0.72)) : right;
        return {
          mode: 'new', at: Date.now() - (12-i)*2*86400000, secs: 150,
          items: Array.from({length: total}, (_, j) => ({id: i*25+j+1, ok: j<score, w: Number(j>=score)}))
        };
      });
      await route.fulfill({response, json});
    });
  }
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (scheme) await page.emulateMedia({ colorScheme: scheme });
  await page.goto(B + pathname);
  // (a first-run screen, if one shows, is passed)
  const next = page.getByText(/^(Continue|ادامه|Fortsæt)$/).last();
  if (await next.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false)) { await next.click(); await page.goto(B + pathname); }
  return { page, ctx, errors };
}

test('home opens and the Nordic start button starts a test', async () => {
  const { page, ctx, errors } = await open('/','en');
  await page.getByTestId('start-test').waitFor({ timeout: 20000 });
  await page.waitForTimeout(3000);   // (the page settles: its cards rise in)
  await page.getByTestId('start-test').click();
  const duration = page.getByTestId('test-duration');
  assert.match(await duration.innerText(), /25 minutes/);
  for (const n of [5,15,20,25,10]) {
    await page.getByTestId('start-'+n).click();
    assert.equal((await duration.innerText()).trim(), n+' minutes');
  }
  assert.ok(!page.url().endsWith('/run'));
  await page.getByTestId('confirm-start-test').click();
  await page.waitForURL(/\/run/, { timeout: 15000 });
  await page.goto(B+'/exam');
  await page.getByTestId('tests-page').getByTestId('start-test').click();
  assert.equal((await duration.innerText()).trim(),'10 minutes');
  await page.getByTestId('start-15').click();
  assert.equal((await duration.innerText()).trim(),'15 minutes');
  await page.getByTestId('confirm-start-test').click();
  await page.waitForURL(/\/run/, {timeout:15000});
  assert.deepEqual(errors, []);
  await ctx.close();
});

for (const [p, ui] of [['/learn', 'en'], ['/exam', 'fa'], ['/settings', 'da']]) {
  test(`${p} opens (${ui})`, async () => {
    const { page, ctx, errors } = await open(p, ui);
    await page.getByRole('tablist').waitFor({ timeout: 20000 });
    await page.waitForTimeout(1500);
    assert.equal(await page.getByText(/^(This page didn't open|این صفحه باز نشد)/).count(), 0);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

// Match the colour actually painted at the top, including the area behind an installed web app.
async function checkWebTop(page, scheme) {
  const wide = page.viewportSize().width >= 900;
  const header = page.getByTestId(wide ? 'desktop-nav' : 'main-page-header').filter({visible:true});
  await page.waitForFunction(mode => document.documentElement.style.colorScheme === mode, scheme, {timeout:5000});
  const colors = await header.evaluate((el, wide) => {
    const meta = document.querySelectorAll('meta[name="theme-color"]');
    const style = document.createElement('span').style;
    style.backgroundColor = meta.length === 1 ? meta[0].content : '';
    return {
      top: getComputedStyle(wide ? el : el.parentElement).backgroundColor,
      html: getComputedStyle(document.documentElement).backgroundColor,
      body: getComputedStyle(document.body).backgroundColor,
      theme: style.backgroundColor,
    };
  }, wide);
  assert.notEqual(colors.top, 'rgba(0, 0, 0, 0)');
  for (const key of ['html','body','theme']) assert.equal(colors[key], colors.top, JSON.stringify(colors));
  return colors.top;
}

// Compare the gradient colours independently of the button's dimensions.
async function checkExamFooter(page) {
  const view = page.getByTestId('tests-page');
  const start = await view.getByTestId('start-test').boundingBox();
  const scroll = await view.getByTestId('main-page-scroll').boundingBox();
  const {width,height} = page.viewportSize();
  const bottom = width >= 900 ? height : (await page.getByRole('tablist').boundingBox()).y;
  assert.ok(start.y >= scroll.y + scroll.height - 1);
  const gap = bottom - start.y - start.height;
  assert.ok(gap >= 0 && gap <= 26, JSON.stringify({gap,start,bottom}));
}

async function startColors(page, scheme) {
  const button = page.getByTestId('start-test').filter({visible:true});
  const label = await button.getByTestId('start-test-label').evaluate(el => getComputedStyle(el).color);
  assert.equal(await button.locator('svg path').first().evaluate(el => getComputedStyle(el).fill), label);
  if (scheme === 'light') assert.equal(label, 'rgb(255, 255, 255)');
  const stops = await button.evaluate(el => {
    const gradient = [...el.querySelectorAll('div')].map(e => getComputedStyle(e).backgroundImage)
      .find(bg => bg.includes('linear-gradient'));
    return gradient?.match(/rgb\([^)]+\)/g) ?? [];
  });
  assert.equal(stops.length, 2);
  assert.notEqual(stops[0], stops[1]);
  return {label, stops};
}

test('Status area and Start test follow the Slate palette, system changes and manual overrides on /app', async () => {
  const {page,ctx,errors} = await open('/app/', 'en', 'dark', 'slate');
  try {
    await page.setViewportSize({width:440,height:956});
    await page.getByTestId('home-readiness').waitFor({timeout:15000});
    const dark = await checkWebTop(page,'dark');
    const nightButton = await startColors(page,'dark');
    await page.emulateMedia({colorScheme:'light'});
    const light = await checkWebTop(page,'light');
    const dayButton = await startColors(page,'light');
    for (const stop of [...dayButton.stops,...nightButton.stops]) {
      const [r,g,b] = stop.match(/\d+/g).map(Number);
      assert.ok(r < g && g < b && b-r < 50,stop);
    }
    assert.notDeepEqual(dayButton.stops,nightButton.stops);
    assert.notEqual(light,dark);
    await page.getByTestId('nav-settings').click();
    const profile = page.getByTestId('profile-page');
    await profile.getByText('Dark',{exact:true}).click();
    assert.equal(await checkWebTop(page,'dark'),dark);
    await page.getByTestId('nav-exam').click();
    await page.getByTestId('daily-tests-card').waitFor({timeout:10000});
    await checkExamFooter(page);
    assert.deepEqual(await startColors(page,'dark'),nightButton);
    await page.getByTestId('nav-settings').click();
    await profile.getByText('Light',{exact:true}).click();
    assert.equal(await checkWebTop(page,'light'),light);
    await page.getByTestId('nav-index').click();
    await page.getByTestId('home-readiness').waitFor({timeout:8000});
    assert.equal(await checkWebTop(page,'light'),light);
    assert.deepEqual(await startColors(page,'light'),dayButton);
    assert.deepEqual(errors,[]);
  } finally { await ctx.close(); }
});

const paths = art => art.locator('path').evaluateAll(nodes => nodes.map(n => n.getAttribute('d')));

async function checkCardArt(page, prefix) {
  if (prefix === 'exam') await checkExamFooter(page);
  for (const name of [prefix === 'home' ? 'learn' : 'clock','warning']) {
    const icon = page.getByTestId(prefix+'-art-'+name);
    const badge = await icon.boundingBox();
    assert.ok(badge.width >= 32 && badge.width === badge.height);
    assert.equal(await page.getByTestId(prefix+'-'+name).evaluate(el=>getComputedStyle(el).borderWidth),'1px');
    const svg = icon.locator('svg');
    assert.equal(await svg.getAttribute('viewBox'),'0 0 24 24');
    assert.equal(await svg.locator('[transform]').count(),0);
    assert.equal(await svg.evaluate(el => getComputedStyle(el).transform), 'none');
    assert.ok(await svg.locator('path').count() > 0);
    const box = await svg.boundingBox(), card = await fits(page,prefix+'-'+name);
    assert.ok(box && box.width === box.height && box.width >= 21 && box.width < badge.width);
    assert.ok(box.x >= card.x && box.x + box.width <= card.x + card.width);
    assert.ok(box.y >= card.y && box.y + box.height <= card.y + card.height);
  }
}

// A 10/20 result still reaches the midpoint, even with just the 80% pass line.
async function checkProgressScale(page, i, ui, expanded = false) {
  const track = await page.getByTestId('trend-track-'+i).boundingBox();
  const bar = await page.getByTestId('trend-bar-'+i).boundingBox();
  assert.equal(await page.getByTestId('trend-50').count(), 0);
  const mark = page.getByTestId('trend-80');
  assert.equal((await mark.innerText()).trim(), ui === 'fa' ? '۸۰٪' : '80%');
  assert.equal(await mark.locator('[stroke-dasharray]').count(), 0);
  const line = mark.getByTestId('trend-80-line');
  const pass = await line.boundingBox();
  assert.equal(pass.height, 1);
  assert.ok(pass.width > track.width);
  assert.notEqual(await line.evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
  const y = pass.y + pass.height / 2;
  assert.ok(track.height > 0);
  const point = await page.getByTestId('trend-point-'+i).boundingBox();
  assert.ok(point.width > bar.width && bar.width <= 2);
  assert.ok(Math.abs(point.y + point.height / 2 - bar.y) < 1);
  assert.ok(Math.abs(point.x + point.width / 2 - track.x - track.width / 2) < 1);
  assert.ok(Math.abs(y - (track.y + track.height * 0.2)) < 1);
  assert.ok(Math.abs(bar.height - track.height * 0.5) < 1);
  assert.ok(Math.abs(bar.y - y - track.height * 0.3) < 1);
  if (!expanded) {
    assert.equal(await page.locator('[data-testid^="trend-score-"]').count(), 0);
    return y;
  }
  const label = page.getByTestId('trend-score-'+i);
  assert.equal(await label.innerText(), ui === 'fa' ? '۵۰٪' : '50%');
  assert.equal(await label.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
  return y;
}

for (const [ui, scheme] of [['en','light'], ['fa','dark'], ['da','light']]) {
  test('Nordic dashboard ' + ui + ' ' + scheme, async () => {
    const { page, ctx, errors } = await open('/', ui, scheme);
    try {
      await page.getByTestId('score-9').waitFor({timeout:15000});
      await page.evaluate(() => document.fonts.ready);
      await checkWebTop(page,scheme);
      assert.equal(await page.locator('html').getAttribute('lang'), ui);
      assert.equal(await page.getByRole('tab').count(), 4);
      const accent = await page.getByTestId('home-readiness').locator('stop').first().getAttribute('stop-color');
      const hex = {en:'#6a45e8',fa:'#34d399',da:'#e5502f'}[ui];
      const rgb = hex.slice(1).match(/../g).map(x => parseInt(x, 16)).join(', ');
      assert.equal(await page.getByTestId('home-readiness').locator('stop').first().evaluate(s=>getComputedStyle(s).stopColor), 'rgb('+rgb+')', accent);
      const expected = ui === 'fa' ? '۲' : ui === 'da' ? '0' : '2';
      await page.getByTestId('home-count-learn').filter({ hasText: expected }).waitFor({timeout:5000});
      assert.equal(await page.getByTestId('home-count-learn').innerText(), expected);
      await checkCenteredGauge(page);
      await checkCardArt(page,'home');
      const digits = s => Number(s.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g,''));
      const total = digits(await page.getByTestId('home-lesson-total').innerText());
      const track = await fits(page,'home-lesson-track');
      const fill = await page.getByTestId('home-lesson-fill').evaluate(el=>el.getBoundingClientRect().width);
      assert.ok(total > 0 && Math.abs(fill-track.width*digits(expected)/total)<1);
      const warning = await paths(page.getByTestId('home-art-warning'));
      const tiles = await page.getByTestId('home-warning').boundingBox();
      const bar = await page.getByRole('tablist').boundingBox();
      assert.ok(tiles.y + tiles.height <= bar.y+1, JSON.stringify({tiles, bar}));
      const score = () => page.getByTestId('trend-value').innerText();
      const latest = await score();
      if (ui === 'en') assert.equal(latest, '88');
      for (const [range, count] of [['week',3],['month',12],['ten',10]]) {
        await page.getByTestId('trend-'+range).click();
        assert.equal(await page.locator('[data-testid^="score-"]').count(), count);
        const y = await checkProgressScale(page,count-3,ui);
        const barTop = async i => (await page.getByTestId('trend-bar-'+i).boundingBox()).y;
        if (ui === 'da') {
          // All scores below the reference in this fixture.
          assert.ok(await barTop(count-1) > y);
        } else {
          assert.ok(Math.abs(await barTop(count-2) - y) < 1.1);
          assert.ok(await barTop(count-1) < y);
        }
      }
      if (ui === 'en') {
        const fraction = () => page.getByTestId('trend-fraction').innerText();
        assert.equal(await fraction(), '22/25');
        const height = i => page.getByTestId('trend-bar-'+i).evaluate(el => el.getBoundingClientRect().height);
        const full = await height(0);
        assert.ok(full > 0);
        for (const [i, ratio, percent] of [[1,'8/10',80],[2,'4/5',80],[3,'12/15',80],[4,'16/20',80],
          [5,'0/5',0],[6,'14/15',93],[7,'10/20',50],[8,'20/25',80]]) {
          await page.getByTestId('score-'+i).click();
          assert.equal(await score(), String(percent));
          assert.equal(await fraction(), ratio);
          assert.ok(Math.abs(await height(i) - full * percent / 100) < 1);
        }
      }
      await page.getByTestId(ui === 'da' ? 'score-5' : 'score-0').click();
      if (ui === 'en') {
        assert.equal(await score(), '100');
        assert.equal(await page.getByTestId('trend-fraction').innerText(), '25/25');
      }
      const selected = await score();
      assert.notEqual(selected, latest);
      await page.getByTestId('expand-progress').click();
      assert.equal(await score(), selected);
      await checkProgressScale(page,7,ui,true);
      await page.getByTestId('close-progress').click();
      assert.equal(await score(), selected);
      const surface = id => page.getByTestId(id).evaluate(el => {
        const { backgroundColor, borderRadius } = getComputedStyle(el);
        return [backgroundColor, borderRadius];
      });
      const homeButton = await startColors(page,scheme);
      // Violet, emerald and coral each have a different dominant colour channel.
      const dominant = color => {
        const channels = color.match(/\d+/g).map(Number);
        return channels.indexOf(Math.max(...channels));
      };
      for (const stop of homeButton.stops) assert.equal(dominant(stop),dominant(rgb));
      const panel = await surface('home-progress'), tile = await surface('home-warning');
      const badgeColor = id => page.getByTestId(id).evaluate(el=>getComputedStyle(el).backgroundColor);
      assert.equal(tile[1],'20px');
      assert.deepEqual(await surface('home-learn'),tile);
      const mistakes = await page.getByTestId('home-count-warning').innerText();
      const blue = await badgeColor('home-art-learn'), green = await badgeColor('home-art-warning');
      assert.notDeepEqual(blue, green);
      await page.getByTestId('home-warning').click();
      await page.waitForURL(/\/mistakes/);
      await page.goto(B + '/exam');
      await page.getByTestId('daily-tests-card').waitFor({timeout:15000});
      await checkWebTop(page,scheme);
      assert.deepEqual(await startColors(page,scheme),homeButton);
      await checkCardArt(page,'exam');
      assert.deepEqual(await paths(page.getByTestId('exam-art-warning')),warning);
      assert.notDeepEqual(await paths(page.getByTestId('exam-art-clock')),warning);
      for (const id of ['exam-progress-card','daily-tests-card']) assert.deepEqual(await surface(id), panel);
      for (const id of ['exam-clock','exam-warning']) assert.deepEqual(await surface(id), tile);
      assert.deepEqual(await badgeColor('exam-art-clock'), blue);
      assert.deepEqual(await badgeColor('exam-art-warning'), green);
      assert.equal(await page.getByTestId('exam-count-warning').innerText(), mistakes);
      await page.locator('[data-testid^="daily-bar-fill-"]').last().click();
      await page.getByTestId('daily-tests-selection').waitFor({timeout:5000});
      const history = ui === 'en';
      await page.getByTestId(history ? 'exam-art-clock' : 'exam-art-warning').click();
      await page.waitForURL(history ? /\/history/ : /\/mistakes/, {timeout:8000});
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });
}

async function fits(page, id) {
  const box = await page.getByTestId(id).boundingBox();
  assert.ok(box && box.width > 0 && box.x >= -1 && box.x + box.width <= page.viewportSize().width + 1,
    id + ' is outside the viewport: ' + JSON.stringify(box));
  return box;
}

async function checkCenteredGauge(page) {
  const actions = page.getByTestId('home-header-actions').filter({visible:true});
  await actions.waitFor();
  assert.equal(await actions.getByRole('button').count(),2);
  assert.equal(await actions.locator('[aria-label="Premium"]').count(),0);
  assert.equal(await actions.evaluate(el=>getComputedStyle(el).borderRadius),'24px');
  const card = await fits(page,'home-readiness-card');
  const surface = await page.getByTestId('home-readiness-card').evaluate(el => {
    const {backgroundColor, backgroundImage, borderWidth, boxShadow} = getComputedStyle(el);
    return {backgroundColor, backgroundImage, borderWidth, boxShadow};
  });
  assert.deepEqual(surface, {
    backgroundColor:'rgba(0, 0, 0, 0)', backgroundImage:'none', borderWidth:'0px', boxShadow:'none'
  });
  const dial = await fits(page,'home-readiness');
  // The Tests tab can remain mounted with its own start button.
  const start = await page.getByTestId('start-test').filter({visible:true}).boundingBox();
  assert.ok(start && start.width > 0, 'Missing home start button');
  assert.equal(await page.getByTestId('home-scene').count(), 0);
  const center = card.x + card.width/2;
  for (const box of [dial, start]) {
    assert.ok(Math.abs(box.x + box.width/2 - center) <= 1, JSON.stringify({card, box}));
  }
  assert.ok(dial.y + dial.height <= start.y, JSON.stringify({dial, start}));
}

for (const [ui, width, height, scheme] of [['en',1366,850,'light'],['fa',375,812,'dark'],['da',320,640,'light']]) {
  test('Sign-in layout and email routes ' + ui, async () => {
    const ctx = await browser.newContext({viewport:{width,height},colorScheme:scheme});
    try {
      await ctx.addInitScript(lang => {
        localStorage.setItem('tp.onboarded','4');
        localStorage.setItem('tp.ui',lang);
      },ui);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      await page.goto(B + (ui === 'da' ? '/app/login' : '/login'));
      await page.getByTestId('sign-email').waitFor({timeout:15000});
      await page.evaluate(()=>document.fonts.ready);
      const panel = await fits(page,'sign-layout'), title = await fits(page,'welcome-title');
      assert.ok(Math.abs(panel.y)<1 && panel.height>=height-1 && Math.abs(panel.width-width)<1);
      assert.equal(await page.getByTestId('welcome-title').evaluate(el=>getComputedStyle(el).textAlign),'center');
      if (width<900) assert.ok(Math.abs(title.x+title.width/2-width/2)<1);
      const scene = await fits(page,'sign-illustration'), form = await fits(page,'sign-form');
      assert.ok(width >= 900 ? scene.x + scene.width <= form.x+1 : scene.y+scene.height <= form.y+1);
      const licence = page.getByTestId('sign-illustration').locator('img').first();
      await licence.waitFor({timeout:5000});
      await licence.evaluate(img => img.decode());
      assert.ok(await licence.evaluate(img => img.naturalWidth > 0 && getComputedStyle(img).objectFit === 'contain'));
      const art = await licence.boundingBox();
      assert.ok(art.width > 100 && art.height > 80 && art.y >= scene.y-1 && art.y+art.height <= scene.y+scene.height+1);
      await fits(page,'sign-guest');
      await page.getByTestId('sign-email').click();
      await page.getByTestId(ui==='da'?'sign-register':'sign-login').click();
      await page.getByTestId('sign-step').locator('input').first().waitFor({timeout:5000});
      await fits(page,'sign-step');
      assert.deepEqual(errors,[]);
    } finally { await ctx.close(); }
  });
}

// Measure the visible pill and the buttons themselves, not just the positioning wrapper.
async function checkDock(page) {
  const {width,height} = page.viewportSize();
  const host = page.getByTestId('mobile-nav');
  const pill = host.getByRole('tablist');
  const box = await pill.boundingBox();
  assert.ok(box);
  assert.equal(height - box.y - box.height, 18);
  assert.equal(box.height, 66);
  assert.ok(Math.abs(box.width - Math.min(width - 2 * (width < 360 ? 12 : 16),550)) < 1);
  assert.ok(Math.abs(box.x + box.width/2 - width/2) < 1);
  assert.equal(await host.evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
  assert.equal(await pill.evaluate(el => getComputedStyle(el).borderRadius), '33px');
  const radii = await pill.getByRole('tab').evaluateAll(nodes => nodes.map(n => getComputedStyle(n).borderRadius));
  assert.deepEqual(radii, Array(4).fill('27px'));
  const tabs = await pill.getByRole('tab').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().bottom));
  assert.equal(tabs.length, 4);
  for (const bottom of tabs) assert.equal(box.y + box.height - bottom, 6);
  return box;
}

test('Phone tabs fill the viewport even when the document is shorter by the status bar', async () => {
  const {page,ctx,errors} = await open('/','da','dark','slate');
  try {
    const session = await ctx.newCDPSession(page);
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:47,bottom:34}});
    await page.reload();
    await page.getByTestId('home-readiness').waitFor({timeout:15000});
    await page.addStyleTag({content:'body{height:calc(100% - 47px)!important}'});
    // A standalone iPhone can also underreport the visual viewport itself.
    await page.evaluate(() => {
      Object.defineProperty(navigator,'standalone',{value:true,configurable:true});
      Object.defineProperty(screen,'width',{get:()=>innerWidth,configurable:true});
      Object.defineProperty(screen,'height',{get:()=>innerHeight,configurable:true});
      Object.defineProperty(visualViewport,'height',{get:()=>innerHeight-47,configurable:true});
      window.dispatchEvent(new Event('pageshow'));
    });
    for (const [tab,id] of [['index','home-readiness'],['learn','lessons-page'],['exam','tests-page'],['settings','profile-page']]) {
      if (tab !== 'index') await page.getByTestId('nav-'+tab).click();
      await page.getByTestId(id).waitFor({timeout:10000});
      await checkDock(page);
      if (tab === 'learn') {
        const list = await page.getByTestId('lessons-page').getByTestId('main-page-scroll').boundingBox();
        assert.equal(list.y + list.height,844);
      }
      if (tab === 'exam') await checkExamFooter(page);
    }
    await page.setViewportSize({width:375,height:812});
    // setViewportSize can resolve before the standalone resize handler runs.
    await page.waitForFunction(() => document.getElementById('root').clientHeight === 812, null, {timeout:2000});
    await checkDock(page);
    assert.deepEqual(errors,[]);
  } finally { await ctx.close(); }
});

test('The rounded mobile dock floats 18px above the edge on all tabs with a 34px bottom inset', async () => {
  const {page,ctx,errors} = await open('/app/','en','dark','slate');
  try {
    const session = await ctx.newCDPSession(page);
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:62,bottom:34}});
    await page.setViewportSize({width:440,height:956});
    await page.reload();
    await page.getByTestId('home-readiness').waitFor({timeout:15000});
    // Simulate a 440x956 installed phone reporting an extra status bar in its viewport.
    await page.evaluate(() => {
      Object.defineProperty(navigator,'standalone',{value:true,configurable:true});
      Object.defineProperty(screen,'width',{value:440,configurable:true});
      Object.defineProperty(screen,'height',{value:956,configurable:true});
      Object.defineProperty(visualViewport,'height',{value:1018,configurable:true});
      window.dispatchEvent(new Event('pageshow'));
    });
    const dock = await checkDock(page);
    await page.evaluate(() => {
      Object.defineProperty(visualViewport,'height',{value:894,configurable:true});
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await checkDock(page);
    // A keyboard removes substantially more than one status bar.
    await page.evaluate(() => {
      Object.defineProperty(visualViewport,'height',{value:616,configurable:true});
      visualViewport.dispatchEvent(new Event('resize'));
    });
    const shorter = await page.getByRole('tablist').boundingBox();
    assert.equal(shorter.y + shorter.height,616 - 18);
    await page.evaluate(() => {
      delete visualViewport.height;
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await checkDock(page);
    const scroll = await fits(page,'main-page-scroll');
    assert.equal(scroll.y + scroll.height, dock.y);
    const card = await fits(page,'home-warning');
    assert.ok(card.y + card.height <= dock.y);
    const progress = await fits(page,'home-progress');
    assert.ok(Math.abs(progress.x - dock.x) < 1);
    assert.ok(Math.abs(progress.width - dock.width) < 1);
    for (const [tab,id] of [['exam','tests-page'],['learn','lessons-page'],['settings','profile-page']]) {
      await page.getByTestId('nav-'+tab).click();
      await page.getByTestId(id).waitFor({timeout:10000});
      await checkDock(page);
    }
    assert.deepEqual(errors,[]);
  } finally { await ctx.close(); }
});

test('Responsive navigation and dashboard grid across all four tabs', async () => {
  const {page,ctx,errors} = await open('/','en','light');
  try {
    await page.setViewportSize({width:1366,height:850});
    await page.getByTestId('desktop-nav').waitFor({timeout:8000});
    await page.getByTestId('score-9').waitFor({timeout:10000});
    await checkWebTop(page,'light');
    await checkCenteredGauge(page);
    const wideButton = await startColors(page,'light');
    await checkCardArt(page,'home');
    await checkProgressScale(page,7,'en');
    const book = await paths(page.getByTestId('home-art-learn'));
    assert.ok(book.length > 0);
    assert.notDeepEqual(await paths(page.getByTestId('home-art-warning')),book);
    const chart = await fits(page,'home-progress'), learn = await fits(page,'home-learn');
    assert.ok(learn.x >= chart.x+chart.width-1);
    for (const [tab, id] of [['exam','daily-tests-card'],['learn','course-resume'],['settings','settings-profile']]) {
      await page.getByTestId('nav-'+tab).click();
      await page.getByTestId(id).waitFor({timeout:10000});
      await fits(page,id);
      if (tab === 'exam') {
        await checkCardArt(page,'exam');
        assert.deepEqual(await startColors(page,'light'),wideButton);
      }
      if (tab === 'learn') {
        const lesson = page.getByTestId('course-resume').locator('svg').first();
        assert.ok((await paths(lesson)).length > 0);
        assert.notDeepEqual(await paths(lesson),book);
      }
    }
    await page.setViewportSize({width:360,height:720});
    await page.getByTestId('mobile-nav').waitFor({timeout:5000});
    await checkWebTop(page,'light');
    await page.getByTestId('nav-index').click();
    await page.getByTestId('home-readiness').waitFor({timeout:8000});
    await checkCenteredGauge(page);
    await checkDock(page);
    for (const id of ['home-progress','home-warning']) await fits(page,id);
    await page.setViewportSize({width:320,height:640});
    await page.getByTestId('home-warning').scrollIntoViewIfNeeded();
    await checkDock(page);
    await fits(page,'trend-ten');
    await checkCenteredGauge(page);
    await checkCardArt(page,'home');
    await fits(page,'home-warning');
    await checkProgressScale(page,7,'en');
    await page.getByTestId('trend-month').click();
    await page.getByTestId('score-9').click();
    assert.equal(await page.getByTestId('trend-value').innerText(),'50');
    assert.equal(await page.getByTestId('trend-fraction').innerText(),'10/20');
    await checkProgressScale(page,9,'en');
    await page.getByTestId('nav-exam').click();
    await page.getByTestId('exam-warning').waitFor({timeout:8000});
    await checkCardArt(page,'exam');
    assert.deepEqual(errors,[]);
  } finally { await ctx.close(); }
});
