const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const look of ['clean', 'cherry']) {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await ctx.clock.install({ time: new Date(2026, 10, 27, 8, 0) });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(look + ': ' + e.message));
    await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
    await p.evaluate((look) => {
      const days = {}; for (const s of ['2026-10-01', '2026-10-29', '2026-11-26']) { const d0 = new Date(s + 'T12:00'); for (let i = 0; i < 5; i++) { const d = new Date(d0); d.setDate(d.getDate() + i); days[d.toISOString().slice(0, 10)] = { flow: 'medium', symptoms: [] }; } }
      localStorage.setItem('cute-planner-v1', JSON.stringify({ look, profile: { name: 'Sam', toured: true }, cycle: { days, showOnToday: true },
        habits: [{ id: 'h1', title: '💊 Vitamins' }], journal: { '2026-11-25': { mood: 4 }, '2026-11-26': { mood: 3 } },
        plants: [{ id: 'p1', name: 'Mateo', type: 'tomato', every: 2, last: '2026-11-24' }] }));
    }, look);
    await p.reload(); await p.waitForTimeout(800);
    await p.screenshot({ path: `${out}/vic-${look}-top.png` });
    await p.evaluate(() => document.getElementById('verse-card').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/vic-${look}-verse.png` });
    await p.click('.tab[data-view="me"]'); await p.click('[data-me="journal"]'); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/vic-${look}-journal.png` });
    await p.evaluate(() => document.getElementById('mood-chart').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/vic-${look}-chart.png` });
    await p.click('[data-me="cycle"]'); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/vic-${look}-cycle.png` });
    await p.click('.tab[data-view="goals"]'); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/vic-${look}-goals.png` });
    console.log(look, 'overflow:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
    await ctx.close();
  }
  console.log('errors', errs); await b.close();
})();
