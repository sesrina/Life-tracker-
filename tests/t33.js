const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 27, 7, 30) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { toured: true } })));
  await p.reload();
  // every verse (and the night verse) has a meaning
  let missing = [];
  for (let i = 0; i < 90; i++) {
    const ref = await p.textContent('.verse-ref');
    if (!(await p.locator('[data-verse="meaning"]').count())) missing.push(ref);
    await p.click('[data-verse="next"]');
  }
  await ctx.clock.setFixedTime(new Date(2026, 10, 27, 22, 0)); await p.reload();
  if (!(await p.locator('[data-verse="meaning"]').count())) missing.push('night');
  console.log('verses missing a meaning:', missing.length ? missing.join(', ') : 'none');
  await ctx.clock.setFixedTime(new Date(2026, 10, 27, 7, 30)); await p.reload();
  console.log('meaning hidden at first:', await p.locator('.verse-card .verse-meaning').count() === 0);
  await p.click('[data-verse="meaning"]');
  console.log('shown:', (await p.textContent('.verse-card .verse-meaning')).slice(0, 80), '| button:', await p.textContent('[data-verse="meaning"]'));
  await p.evaluate(() => document.getElementById('verse-card').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/verse-meaning.png' });
  await p.click('[data-verse="next"]');
  console.log('closes on Another:', await p.locator('.verse-card .verse-meaning').count() === 0);
  await p.click('[data-verse="save"]'); await p.click('[data-verse="list"]');
  console.log('saved list shows meaning:', await p.locator('#verse-list .verse-meaning').count());
  console.log('errors', errs); await b.close();
})();
