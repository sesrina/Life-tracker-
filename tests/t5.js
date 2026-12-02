const { chromium, devices } = require('playwright');
const out = process.argv[2];
const BASE = 'http://localhost:8123/';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const calls = [];
  let authUrl = null;
  await ctx.route('https://accounts.google.com/**', async (route) => {
    const u = new URL(route.request().url()); authUrl = u;
    await route.fulfill({ status: 302, headers: { Location: `${u.searchParams.get('redirect_uri')}#access_token=TOKEN1&expires_in=3599&token_type=Bearer&state=${u.searchParams.get('state')}&scope=${encodeURIComponent(u.searchParams.get('scope'))}` } });
  });
  const today = new Date(); const k = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const plus = (n) => { const d = new Date(); d.setDate(d.getDate()+n); return d; };
  let nextId = 1;
  await ctx.route('https://www.googleapis.com/**', async (route) => {
    const r = route.request(); const u = new URL(r.url());
    calls.push(`${r.method()} ${decodeURIComponent(u.pathname.replace('/calendar/v3',''))} auth=${r.headers()['authorization']}`);
    const json = (o, s=200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (u.pathname.endsWith('/calendarList')) return json({ items: [
      { id: 'me@gmail.com', primary: true, summary: 'me@gmail.com', backgroundColor: '#9fe1e7', selected: true },
      { id: 'family#group', summary: 'Family', backgroundColor: '#f6bf26', selected: true },
      { id: 'hidden', summary: 'Hidden', backgroundColor: '#000000', selected: false } ] });
    if (r.method() === 'GET' && u.pathname.includes('/events')) {
      if (u.pathname.includes('me%40gmail.com') || u.pathname.includes('me@gmail.com')) {
        const t = plus(0); t.setHours(14,0,0,0);
        return json({ items: [
          { id: 'ev1', summary: 'Dentist', status: 'confirmed', htmlLink: 'https://www.google.com/calendar/event?eid=1', start: { dateTime: t.toISOString() }, end: { dateTime: t.toISOString() } },
          { id: 'ev2', summary: 'Beach trip', status: 'confirmed', start: { date: k(plus(-1)) }, end: { date: k(plus(2)) } },
          { id: 'g1', summary: 'Pushed copy', status: 'confirmed', start: { dateTime: t.toISOString() }, end: { dateTime: t.toISOString() } },
        ]});
      }
      if (u.pathname.includes('hidden')) throw new Error('hidden cal fetched');
      const t2 = plus(3); t2.setHours(9,30,0,0);
      return json({ items: [{ id: 'f1', summary: 'Grandma lunch <b>', start: { dateTime: t2.toISOString() }, end: { dateTime: t2.toISOString() } }] });
    }
    if (r.method() === 'POST') { calls.push('  body ' + r.postData()); return json({ id: 'g' + (nextId++) }); }
    if (r.method() === 'PATCH') { calls.push('  body ' + r.postData()); return json({}); }
    if (r.method() === 'DELETE') return route.fulfill({ status: 204, body: '' });
    return json({}, 404);
  });

  await ctx.route('https://tasks.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"items":[]}' }));
  await p.goto(BASE);
  await p.click('#open-settings'); await p.click('#settings-more summary');
  await p.screenshot({ path: out + '/settings1.png' });
  await p.fill('#g-client', 'not-valid');
  await p.click('#g-connect');
  console.log('bad id toast:', await p.textContent('#toast-msg'));
  await p.fill('#g-client', '12345-abc.apps.googleusercontent.com');
  await Promise.all([p.waitForURL(BASE), p.click('#g-connect')]);
  console.log('auth redirect_uri:', authUrl.searchParams.get('redirect_uri'), 'resp:', authUrl.searchParams.get('response_type'));
  await p.waitForTimeout(1500);
  console.log('url after:', p.url());
  console.log('gbar:', await p.textContent('#gsync'));
  console.log('today events:', (await p.$$eval('#today-events li', els => els.map(e => e.innerText.replace(/\s+/g,' ')))).join(' | '));
  await p.screenshot({ path: out + '/g-today.png' });
  await p.click('.tab[data-view="week"]');
  console.log('week has grandma:', await p.locator('#week-days li.gcal', { hasText: 'Grandma lunch <b>' }).count());
  // add planner event synced to google
  await p.click('.tab[data-view="today"]');
  await p.click('[data-add="event"]');
  console.log('gsync toggle visible:', await p.isVisible('#f-gsync-row'), 'checked:', await p.isChecked('#f-gsync'));
  await p.fill('#f-title', 'Yoga'); await p.fill('#f-time', '18:30');
  await p.screenshot({ path: out + '/g-sheet.png' });
  await p.click('#sheet-form button[type=submit]');
  await p.waitForTimeout(800);
  console.log('toast:', await p.textContent('#toast-msg'));
  // edit it
  await p.click('#today-events li[data-kind="event"] .item-main');
  await p.fill('#f-title', 'Yoga class');
  await p.click('#sheet-form button[type=submit]');
  await p.waitForTimeout(800);
  // delete + undo
  await p.click('#today-events li[data-kind="event"] .item-main');
  await p.click('#btn-delete');
  await p.waitForTimeout(600);
  await p.click('#toast-undo');
  await p.waitForTimeout(800);
  console.log('events stored:', await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('cute-planner-v1')).events.map(e => ({t:e.title,gId:e.gId,dirty:e.gDirty})))));
  // expired token
  await p.evaluate(() => localStorage.setItem('cute-planner-gtoken', JSON.stringify({ token: 'x', exp: Date.now() - 1 })));
  await p.reload();
  console.log('expired gbar:', await p.textContent('#gsync'), '| cached events:', await p.locator('#today-events li.gcal').count());
  // offline add while expired
  await p.click('[data-add="event"]'); await p.fill('#f-title', 'Offline thing'); await p.click('#sheet-form button[type=submit]');
  console.log('waiting gbar:', await p.textContent('#gsync'));
  await Promise.all([p.waitForURL(BASE), p.click('#gsync')]);
  console.log('silent prompt:', authUrl.searchParams.get('prompt'));
  await p.waitForTimeout(1500);
  console.log('after resync gbar:', await p.textContent('#gsync'));
  await p.click('#open-settings'); await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/settings2.png' });
  p.once('dialog', d => d.accept());
  await p.click('#g-disconnect');
  await p.click('#settings-close');
  console.log('after disconnect gcal items:', await p.locator('#today-events li.gcal').count(), 'gbar hidden:', await p.$eval('#gsync', e => e.hidden));
  console.log('CALLS:\n' + calls.join('\n'));
  console.log('errors', errs);
  await b.close();
})();
