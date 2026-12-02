const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 26, 21, 0) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ cycle: { days: { '2026-11-26': { flow: 'medium', symptoms: [] } }, showOnToday: true } })));
  await p.reload();
  await p.click('#open-settings'); await p.fill('#lock-new', '1234'); await p.fill('#lock-new2', '1234'); await p.click('#lock-set'); await p.waitForTimeout(500); await p.click('#settings-close');
  await p.reload(); // fresh open, like the alarm automation
  console.log('locked:', await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).lock.on), '| cycle line:', await p.textContent('#today-cycle'), 'hidden:', await p.$eval('#today-cycle', e => e.hidden));
  await p.click('#today-journal');
  console.log('journal sheet opens without PIN:', await p.$eval('#journal-sheet', e => e.open));
  await p.click('.mood-pick label:nth-child(5)'); await p.fill('#journal-text', 'Lovely evening'); await p.click('#journal-form button[type=submit]');
  console.log('button hidden after writing:', await p.$eval('#today-journal', e => e.hidden));
  await p.click('.tab[data-view="me"]').then(() => p.click('[data-me="journal"]'));
  console.log('journal tab still locked:', await p.isVisible('#view-lock'));
  console.log('errors', errs); await b.close();
})();
