const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const errs = [];
  // Morning: tick everything, check streak with yesterday done
  let ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 27, 6, 50) });
  let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  console.log('morning card:', await p.textContent('#routine-title'), '|', await p.textContent('#routine-sub'));
  // pretend yesterday + day before were complete
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('cute-planner-v1') || '{}'); d.routine = d.routine || {}; d.routine.done = d.routine.done || {}; d.routine.done['2026-11-26'] = { morningAll: true }; d.routine.done['2026-11-25'] = { morningAll: true }; localStorage.setItem('cute-planner-v1', JSON.stringify(d)); });
  await p.reload();
  console.log('streak before:', await p.textContent('#routine-sub'));
  const n = await p.locator('.routine-step').count();
  for (let i = 0; i < n; i++) await p.locator('.routine-step').nth(i).click();
  console.log('after all:', await p.textContent('#routine-sub'), '| toast:', await p.textContent('#toast-msg'));
  await p.locator('.routine-step').nth(0).click();
  console.log('untick one:', await p.textContent('#routine-sub'));
  await p.locator('.routine-step').nth(0).click();
  await p.waitForTimeout(2000);
  await p.screenshot({ path: out + '/routine-morning.png' });
  // Edit
  await p.click('#routine-edit');
  await p.fill('#routine-morning', '💧 Glass of water\n🛏️ Make the bed\n🧴 Skincare');
  await p.click('#routine-form button[type=submit]');
  console.log('after edit:', await p.textContent('#routine-sub'), (await p.textContent('#routine-list')).replace(/\s+/g, ' '));
  await ctx.close();
  // Afternoon: hidden; Night: shows night
  for (const [h, label] of [[15, 'afternoon'], [21, 'night']]) {
    ctx = await b.newContext({ ...devices['iPhone 13'] });
    await ctx.clock.install({ time: new Date(2026, 10, 27, h, 0) });
    p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
    console.log(label, 'hidden:', await p.$eval('#routine-card', e => e.hidden), await p.textContent('#routine-title'));
    if (h === 21) { await p.waitForTimeout(500); await p.screenshot({ path: out + '/routine-night.png' }); }
    await ctx.close();
  }
  // Print
  ctx = await b.newContext();
  await ctx.clock.install({ time: new Date(2026, 10, 26, 10, 0) });
  p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ events: [
    { id: 'a', title: 'Work', date: '2026-11-24', time: '06:15', color: 'sky' },
    { id: 'b', title: 'Nail client: Priya', date: '2026-11-25', time: '16:00', color: 'pink' },
    { id: 'c', title: 'Study', date: '2026-11-26', time: '20:00', color: 'lavender' },
    { id: 'd', title: 'Hobsonville RSA', date: '2026-11-28', time: '18:30', color: 'peach' } ],
    todos: [{ id: 't', title: 'Buy card for Dad', due: '2026-11-27', time: '', done: false, created: 1 }] })));
  await p.reload();
  await p.click('.tab[data-view="week"]');
  await p.emulateMedia({ media: 'print' });
  await p.screenshot({ path: out + '/print.png', fullPage: true });
  await p.emulateMedia({ media: 'screen' });
  await p.pdf({ path: out + '/week.pdf', landscape: true, format: 'A4' });
  console.log('errors', errs);
  await b.close();
})();
