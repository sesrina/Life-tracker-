const { chromium, devices } = require('playwright');
const out = process.argv[2];
const BASE = 'http://localhost:8123/';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const calls = []; let tasksAllowed = false; let authUrl;
  await ctx.route('https://accounts.google.com/**', async (route) => {
    const u = new URL(route.request().url()); authUrl = u; tasksAllowed = true;
    await route.fulfill({ status: 302, headers: { Location: `${u.searchParams.get('redirect_uri')}#access_token=TOKEN2&expires_in=3599&state=${u.searchParams.get('state')}&scope=${encodeURIComponent(u.searchParams.get('scope'))}` } });
  });
  const plus = (n) => { const d = new Date(); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10)+'T00:00:00.000Z'; };
  const json = (route, o, s=200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
  await ctx.route('https://www.googleapis.com/**', async (route) => {
    const u = new URL(route.request().url());
    if (u.pathname.endsWith('/calendarList')) return json(route, { items: [{ id: 'me@gmail.com', primary: true, summary: 'me', backgroundColor: '#9fe1e7', selected: true }] });
    return json(route, { items: [] });
  });
  await ctx.route('https://tasks.googleapis.com/**', async (route) => {
    const r = route.request(); const u = new URL(r.url());
    calls.push(`${r.method()} ${decodeURIComponent(u.pathname)} ${r.postData() || ''}`);
    if (!tasksAllowed) return json(route, { error: { code: 403, message: 'Request had insufficient authentication scopes.' } }, 403);
    if (u.pathname.endsWith('/users/@me/lists')) return json(route, { items: [{ id: 'L1', title: 'My Tasks' }, { id: 'L2', title: 'Shopping' }] });
    if (r.method() === 'GET' && u.pathname.includes('/lists/L1/tasks')) return json(route, { items: [
      { id: 't1', title: 'Saturday thing', status: 'needsAction', due: plus(2), webViewLink: 'https://tasks.google.com/task/t1' },
      { id: 't2', title: 'Pay bills', status: 'needsAction', due: plus(-1) },
      { id: 't3', title: 'Old done', status: 'completed', completed: '2020-01-01T00:00:00Z' },
      { id: 't4', title: 'Recently done', status: 'completed', completed: new Date().toISOString() },
      { id: 't5', title: 'Deleted', status: 'needsAction', deleted: true } ] });
    if (r.method() === 'GET') return json(route, { items: [{ id: 's1', title: 'Milk', status: 'needsAction' }] });
    if (r.method() === 'PATCH') return json(route, {});
    return json(route, {}, 404);
  });
  await p.goto(BASE);
  // already connected (like the user) with an old token lacking tasks scope
  await p.evaluate(() => {
    localStorage.setItem('cute-planner-v1', JSON.stringify({ events: [], todos: [{ id: 'a', title: 'Local todo', due: '', time: '', done: false, created: 1 }], google: { clientId: 'x.apps.googleusercontent.com', connected: true } }));
    localStorage.setItem('cute-planner-gtoken', JSON.stringify({ token: 'OLD', exp: Date.now() + 3e6 }));
  });
  await p.reload(); await p.waitForTimeout(1200);
  console.log('needs reauth bar:', await p.textContent('#gsync'), '| toast:', await p.textContent('#toast-msg'));
  await Promise.all([p.waitForURL(BASE), p.click('#gsync')]);
  console.log('prompt param:', authUrl.searchParams.get('prompt'), 'scope has tasks:', authUrl.searchParams.get('scope').includes('auth/tasks'));
  await p.waitForTimeout(1500);
  console.log('bar after:', await p.textContent('#gsync'));
  console.log('today todos:', (await p.$$eval('#today-todos li', els => els.map(e => e.innerText.replace(/\s+/g, ' ')))).join(' | '));
  await p.click('.tab[data-view="todos"]');
  console.log('todo active:', (await p.$$eval('#todo-list li', els => els.map(e => e.innerText.replace(/\s+/g, ' ')))).join(' | '));
  console.log('counts', await p.textContent('#count-active'), await p.textContent('#count-done'));
  await p.screenshot({ path: out + '/tasks.png' });
  await p.click('#todo-list li[data-id="L2|s1"] .check');
  await p.waitForTimeout(800);
  await p.click('.chip[data-filter="done"]');
  console.log('done list:', (await p.$$eval('#todo-list li', els => els.map(e => e.innerText.replace(/\s+/g, ' ')))).join(' | '));
  console.log('clear-done hidden (no local done):', await p.$eval('#clear-done', e => e.hidden));
  await p.click('#todo-list li[data-id="L2|s1"] .check'); await p.waitForTimeout(800);
  await p.click('.tab[data-view="week"]');
  console.log('week saturday-thing:', await p.locator('#week-days li.gtask', { hasText: 'Saturday thing' }).count());
  // popup on tap
  const [popup] = await Promise.all([ctx.waitForEvent('page'), p.click('#week-days li.gtask:has-text("Saturday thing") .item-main')]).catch(() => [null]);
  console.log('opened:', popup && popup.url());
  console.log('CALLS:\n' + calls.join('\n'));
  console.log('errors', errs);
  await b.close();
})();
