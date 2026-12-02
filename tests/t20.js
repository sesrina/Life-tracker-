const { chromium, devices } = require('playwright');
const out = process.argv[2];
const BASE = 'http://localhost:8123/';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  const calls = []; let n = 0; const created = {};
  await ctx.route('https://tasks.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"items":[]}' }));
  await ctx.route('https://www.googleapis.com/**', async (route) => {
    const r = route.request(); const u = new URL(r.url());
    const json = (o, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (u.pathname.endsWith('/calendarList')) return json({ items: [{ id: 'me', primary: true, summary: 'me', backgroundColor: '#9fe1e7', selected: true }] });
    if (r.method() === 'GET') return json({ items: Object.entries(created).map(([id, body]) => ({ id, summary: body.summary, start: body.start, end: body.end })) });
    calls.push(`${r.method()} ${decodeURIComponent(u.pathname.replace('/calendar/v3', ''))} ${r.postData() || ''}`);
    if (r.method() === 'POST') { const id = 'ev' + (++n); created[id] = JSON.parse(r.postData()); return json({ id }); }
    if (r.method() === 'PATCH') return json({});
    if (r.method() === 'DELETE') { delete created[u.pathname.split('/').pop()]; return route.fulfill({ status: 204, body: '' }); }
    return json({}, 404);
  });
  await p.goto(BASE);
  await p.evaluate(() => {
    const d = new Date(); d.setDate(d.getDate() + 1); const k = d.toISOString().slice(0, 10);
    localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { toured: true }, google: { clientId: 'x.apps.googleusercontent.com', connected: true, lastSync: Date.now() } }));
    localStorage.setItem('cute-planner-gtoken', JSON.stringify({ token: 'T', exp: Date.now() + 3e6 }));
    window.__tomorrow = k;
  });
  await p.reload(); await p.waitForTimeout(500);
  const tomorrow = await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); });
  // to-do without a time but with notification -> asks for a time
  await p.click('#add-fab'); await p.click('[data-addwhat="todo"]');
  console.log('notify field visible:', await p.isVisible('#f-remind-field'), '| hint:', await p.textContent('#f-remind-hint'));
  await p.fill('#f-title', 'Take vitamins'); await p.selectOption('#f-remind', '0');
  await p.click('#sheet-form button[type=submit]');
  console.log('no time error:', await p.textContent('#f-error'));
  await p.fill('#f-date', tomorrow); await p.fill('#f-time', '09:00');
  await p.click('#sheet-form button[type=submit]'); await p.waitForTimeout(800);
  console.log('todo meta:', (await p.textContent('#view-today, #todo-list')).includes('🔔') ? 'has bell' : 'no bell');
  // event with 30 min notification
  await p.click('#add-fab'); await p.click('[data-addwhat="event"]');
  await p.fill('#f-title', 'Nail client'); await p.fill('#f-date', tomorrow); await p.fill('#f-time', '16:00');
  await p.uncheck('#f-gsync'); await p.selectOption('#f-remind', '30');
  await p.click('#sheet-form button[type=submit]'); await p.waitForTimeout(800);
  // sync -> reminders shouldn't appear twice
  await p.click('#gsync'); await p.waitForTimeout(1000);
  await p.click('.tab[data-view="week"]'); await p.click('#week-next').catch(() => {});
  await p.click('#week-today').catch(() => {});
  const gcalDup = await p.locator('li.gcal').count();
  console.log('google duplicates shown in planner:', gcalDup);
  // tick the to-do off -> reminder deleted
  await p.click('.tab[data-view="todos"]');
  await p.click('#todo-list li .check'); await p.waitForTimeout(800);
  console.log('CALLS:\n' + calls.map(c => c.slice(0, 260)).join('\n'));
  console.log('stored:', await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('cute-planner-v1')).todos.map(t => ({ t: t.title, remind: t.remind, gEvId: t.gEvId, done: t.done })))));
  console.log('errors', errs); await b.close();
})();
