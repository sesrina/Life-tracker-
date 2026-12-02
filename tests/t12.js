const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 26, 9, 0) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  // data shaped exactly like the earlier versions saved it
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({
    events: [{ id: 'e1', title: 'Coffee with Mia', date: '2026-11-26', time: '10:30', color: 'mint', created: 1 }],
    todos: [{ id: 't1', title: 'Call grandma', due: '', time: '', done: false, created: 1 }],
    cycle: { days: { '2026-11-26': { flow: 'medium', symptoms: ['cramps'], note: '' } }, showOnToday: true },
    google: { clientId: 'x.apps.googleusercontent.com', connected: true, autoPush: true, events: [{ id: 'c|g', gid: 'g', title: 'Dads b-day', allDay: true, start: '2026-11-26', end: '2026-11-27', color: '#9fe1e7', calName: 'Google Calendar' }], range: null, lastSync: Date.now(), pendingDeletes: [] } })));
  await p.reload();
  console.log('today shows:', (await p.$$eval('#today-events li, #today-todos li', els => els.map(e => e.innerText.replace(/\s+/g, ' ')))).join(' | '));
  console.log('cycle line:', await p.textContent('#today-cycle'));
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')));
  console.log('still saved -> events:', saved.events.length, 'todos:', saved.todos.length, 'cycle days:', Object.keys(saved.cycle.days).length, 'google connected:', saved.google.connected);
  // corrupted data is kept as a rescue copy, not overwritten
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', '{broken'));
  await p.reload();
  console.log('rescue copies:', await p.evaluate(() => Object.keys(localStorage).filter(k => k.includes('rescue')).length));
  console.log('errors', errs); await b.close();
})();
