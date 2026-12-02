const { chromium, devices } = require('playwright');
const out = process.argv[2];
const BASE = 'http://localhost:8123/';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 30, 8, 5) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  const calls = []; let n = 0;
  await ctx.route('https://tasks.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"items":[]}' }));
  await ctx.route('https://www.googleapis.com/**', async (route) => {
    const r = route.request(); const u = new URL(r.url());
    const json = (o, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (u.pathname.endsWith('/calendarList')) return json({ items: [{ id: 'me', primary: true, summary: 'me', selected: true }] });
    if (r.method() === 'GET') return json({ items: [] });
    calls.push(`${r.method()} ${(r.postData() || '').slice(0, 120)}`);
    if (r.method() === 'POST') return json({ id: 'w' + (++n) });
    if (r.method() === 'DELETE') return route.fulfill({ status: 204, body: '' });
    return json({});
  });
  await p.goto(BASE);
  await p.evaluate(() => {
    localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { toured: true }, google: { clientId: 'x.apps.googleusercontent.com', connected: true, lastSync: Date.now() } }));
    localStorage.setItem('cute-planner-gtoken', JSON.stringify({ token: 'T', exp: Date.now() + 3e6 }));
  });
  await p.reload(); await p.waitForTimeout(400);
  console.log('card hidden with no plants:', await p.$eval('#garden-card', e => e.hidden));
  // add via + menu
  await p.click('#add-fab'); await p.click('[data-addwhat="plant"]');
  await p.fill('#garden-name', 'Mateo'); await p.selectOption('#garden-type', 'tomato');
  console.log('tomato suggested every:', await p.inputValue('#garden-every'), '|', await p.textContent('#garden-tip'));
  await p.check('#garden-outdoor');
  console.log('outdoor tomato every:', await p.inputValue('#garden-every'));
  await p.fill('#garden-last', '2026-11-28'); await p.fill('#garden-remind', '08:00');
  await p.waitForTimeout(200); await p.screenshot({ path: out + '/garden-edit.png' });
  await p.click('#garden-form button[type=submit]'); await p.waitForTimeout(800);
  // more plants
  for (const [name, type, last] of [['Beza', 'basil', '2026-11-29'], ['String of hearts', 'hearts', '2026-11-25'], ['Rosemary', 'rosemary', '2026-11-20']]) {
    await p.click('#add-fab'); await p.click('[data-addwhat="plant"]');
    await p.fill('#garden-name', name); await p.selectOption('#garden-type', type);
    if (name === 'Beza') await p.check('#garden-outdoor');
    await p.fill('#garden-last', last); await p.click('#garden-form button[type=submit]'); await p.waitForTimeout(300);
  }
  console.log('today card:', (await p.textContent('#garden-card')).replace(/\s+/g, ' ').trim());
  await p.evaluate(() => document.getElementById('garden-card').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/garden-today.png' });
  const xpBefore = await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).plant.xp);
  await p.click('#garden-card [data-water] >> nth=0'); await p.waitForTimeout(800);
  console.log('toast:', await p.textContent('#toast-msg'), '| pip xp +', (await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).plant.xp)) - xpBefore);
  console.log('today card after:', (await p.textContent('#garden-card')).replace(/\s+/g, ' ').trim());
  // manager
  await p.click('[data-garden-manage]'); await p.waitForTimeout(300);
  console.log('manager rows:', await p.locator('#garden-list .garden-row').count());
  await p.screenshot({ path: out + '/garden-manager.png' });
  await p.click('#garden-done');
  // week view
  await p.click('.tab[data-view="week"]');
  console.log('week waterings:', (await p.$$eval('.garden-week-item', els => els.map(e => e.closest('.day-card').querySelector('.dow').textContent + ' ' + e.textContent))).join(' | '));
  console.log('CALLS:\n' + calls.join('\n'));
  console.log('errors', errs); await b.close();
})();
