const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const look of ['cherry', 'matcha', 'midnight']) {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await ctx.clock.install({ time: new Date(2026, 10, 27, 8, 0) });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(look + ': ' + e.message));
    await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
    await p.evaluate((look) => localStorage.setItem('cute-planner-v1', JSON.stringify({ look, profile: { name: 'Sam', toured: true },
      events: [{ id: 'w', title: 'Leave for work', date: '2026-11-27', time: '08:40', color: 'pink' }],
      todos: [{ id: 'a', title: 'Order gel polish', due: '', time: '', done: false, created: 1 }],
      habits: [{ id: 'h1', title: '💊 Vitamins' }] })), look);
    await p.reload(); await p.waitForTimeout(800);
    if (look === 'cherry') {
      console.log('note:', await p.textContent('#note-text'));
      await p.click('#note-card'); console.log('tap note ->', await p.textContent('#note-text'));
      await p.click('[data-glass="3"]'); console.log('water:', await p.textContent('#water-card .habit-sub'));
      await p.click('[data-glass="3"]'); console.log('undo last:', await p.textContent('#water-card .habit-sub'));
      await p.click('[data-glass="8"]'); console.log('all:', await p.textContent('#water-card .habit-sub'), '| toast:', await p.textContent('#toast-msg'));
      console.log('overflow:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
    }
    await p.evaluate(() => window.scrollTo(0, 560)); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/paper-${look}-1.png` });
    await p.evaluate(() => document.getElementById('habit-card').scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -40)); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/paper-${look}-2.png` });
    await ctx.close();
  }
  console.log('errors', errs); await b.close();
})();
