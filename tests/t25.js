const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 27, 8, 0) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { name: 'Sam', toured: true },
    todos: [{ id: 'a', title: 'Order gel polish', due: '', time: '', done: false, created: 1 }, { id: 'b', title: 'Text Mum', due: '', time: '', done: false, created: 2 }],
    habits: [{ id: 'h1', title: '💧 Drink water' }, { id: 'h2', title: '💊 Vitamins' }], habitLog: { '2026-11-27': ['h1'] },
    plants: [{ id: 'p1', name: 'Mateo', type: 'tomato', every: 2, last: '2026-11-24' }],
    meals: { '2026-11-27': { d: 'Tacos' } }, goals: [{ id: 'g', title: 'Nails full-time', steps: [] }] })));
  await p.reload(); await p.waitForTimeout(400);
  console.log('emblems:', (await p.$$eval('#emblems .emblem', els => els.map(e => e.getAttribute('aria-label').replace(/\s+/g, ' ')))).join(' | '));
  console.log('page overflow:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  await p.screenshot({ path: out + '/emblems.png' });
  const checks = [['month', '#month-mode'], ['meals', '#meals-mode'], ['week', '#week-mode'], ['todos', '#view-todos'], ['goals', '#view-goals'], ['journal', '#view-journal'], ['cycle', '#view-cycle']];
  for (const [go, sel] of checks) {
    await p.click('.tab[data-view="today"]');
    await p.click(`#emblems [data-go="${go}"]`); await p.waitForTimeout(250);
    console.log(go, '->', await p.isVisible(sel));
  }
  for (const [go, sel, close] of [['habits', '#habit-sheet', '#habit-done'], ['plants', '#garden-sheet', '#garden-done'], ['dump', '#dump-sheet', '#dump-cancel'], ['weekly', '#weekly-sheet', '#weekly-cancel'], ['settings', '#settings-sheet', '#settings-close'], ['focus', '#focus-sheet', '#focus-close']]) {
    await p.click('.tab[data-view="today"]');
    await p.click(`#emblems [data-go="${go}"]`); await p.waitForTimeout(250);
    console.log(go, '->', await p.$eval(sel, e => e.open));
    await p.click(close);
  }
  console.log('errors', errs); await b.close();
})();
