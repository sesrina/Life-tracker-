const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  for (const hour of [21, 10]) {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await ctx.clock.install({ time: new Date(2026, 10, 26, hour, 0, 0) });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
    await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ events: [
      { id: 'e1', title: 'Hobsonville RSA', date: '2026-11-27', time: '18:30', color: 'lavender' },
      { id: 'e2', title: 'Today thing', date: '2026-11-26', time: '09:00', color: 'pink' } ],
      todos: [{ id: 't1', title: 'Buy card for Dad', due: '2026-11-27', time: '', done: false, created: 1 }] })));
    await p.reload();
    console.log(hour, 'tomorrow hidden:', await p.$eval('#tomorrow-block', e => e.hidden), '|', (await p.textContent('#tomorrow-block')).replace(/\s+/g, ' ').trim().slice(0, 160));
    if (hour === 21) {
      await p.click('[data-date="tomorrow"]');
      console.log('add defaults date:', await p.inputValue('#f-date'));
      await p.click('#btn-cancel');
      await p.evaluate(() => document.getElementById('tomorrow-block').scrollIntoView());
      await p.waitForTimeout(400);
      await p.screenshot({ path: out + '/evening.png' });
    }
    console.log('errors', errs);
    await ctx.close();
  }
  await b.close();
})();
