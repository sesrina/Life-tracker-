const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [label, hour, scheme] of [['day', 7, 'light'], ['night', 21, 'light'], ['dark', 7, 'dark']]) {
    const ctx = await b.newContext({ ...devices['iPhone 13'], colorScheme: scheme });
    await ctx.clock.install({ time: new Date(2026, 10, 30, hour, 10) });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
    await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { name: 'Sam', toured: true },
      events: [{ id: 'w', title: 'Leave for work', date: '2026-11-30', time: '07:40', repeat: 'weekdays', color: 'pink' }, { id: 'c', title: 'Nail client: Priya', date: '2026-11-30', time: '16:00', color: 'peach' }, { id: 's', title: 'Study', date: '2026-11-30', time: '20:00', color: 'lavender' }],
      todos: [{ id: 'a', title: 'Order gel polish', due: '', time: '', done: false, created: 1 }, { id: 'b', title: 'Text Mum back', due: '', time: '', done: true, doneOn: '2026-11-30', created: 2 }],
      plant: { name: 'Pip', xp: 34, last: '2026-11-30' } })));
    await p.reload(); await p.waitForTimeout(600);
    await p.screenshot({ path: `${out}/cherry-${label}.png` });
    if (label === 'day') {
      await p.evaluate(() => window.scrollTo(0, 900)); await p.waitForTimeout(300);
      await p.screenshot({ path: `${out}/cherry-day2.png` });
      await p.click('.tab[data-view="goals"]'); await p.waitForTimeout(400);
      await p.screenshot({ path: `${out}/cherry-goals.png` });
      await p.click('#open-settings');
      await p.click('[data-look="soft"]');
      console.log('soft look class removed:', !(await p.evaluate(() => document.documentElement.classList.contains('theme-cherry'))));
      await p.click('[data-look="cherry"]');
      console.log('cherry back:', await p.evaluate(() => document.documentElement.classList.contains('theme-cherry')));
    }
    await ctx.close();
  }
  console.log('errors', errs); await b.close();
})();
