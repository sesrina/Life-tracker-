const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const look of ['cherry', 'soft', 'clean', 'matcha', 'y2k', 'midnight']) {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await ctx.clock.install({ time: new Date(2026, 10, 30, 7, 10) });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(look + ': ' + e.message));
    await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
    await p.evaluate((look) => localStorage.setItem('cute-planner-v1', JSON.stringify({ look, profile: { name: 'Sam', toured: true },
      events: [{ id: 'w', title: 'Leave for work', date: '2026-11-30', time: '07:40', repeat: 'weekdays', color: 'pink' }, { id: 'c', title: 'Nail client: Priya', date: '2026-11-30', time: '16:00', color: 'peach' }],
      todos: [{ id: 'a', title: 'Order gel polish', due: '2026-11-30', time: '15:00', done: false, created: 1, steps: [{ id: 's1', title: 'x', done: true }, { id: 's2', title: 'y', done: false }] }, { id: 'b', title: 'Text Mum back', due: '', time: '', done: true, doneOn: '2026-11-30', created: 2 }],
      plant: { name: 'Pip', xp: 34, last: '2026-11-30' }, routine: { done: { '2026-11-29': { morningAll: true } } } })), look);
    await p.reload(); await p.waitForTimeout(700);
    await p.screenshot({ path: `${out}/look-${look}.png` });
    const info = await p.evaluate(() => ({ look: document.documentElement.dataset.look, themed: document.documentElement.classList.contains('themed'), icons: [...document.querySelectorAll('.tab-icon')].map(e => e.textContent).join(''), overflow: document.documentElement.scrollWidth > innerWidth }));
    console.log(look, JSON.stringify(info));
    if (look === 'cherry') {
      await p.click('#open-settings'); await p.waitForTimeout(400);
      await p.evaluate(() => document.getElementById('look-pick').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
      await p.screenshot({ path: `${out}/look-picker.png` });
      await p.click('[data-look="matcha"]');
      console.log('picked matcha ->', await p.evaluate(() => document.documentElement.dataset.look + ' ' + JSON.parse(localStorage.getItem('cute-planner-v1')).look));
      await p.click('#settings-close');
      await p.evaluate(() => window.scrollTo(0, 700)); await p.waitForTimeout(300);
      await p.screenshot({ path: `${out}/lines-matcha.png` });
    }
    await ctx.close();
  }
  console.log('errors', errs); await b.close();
})();
