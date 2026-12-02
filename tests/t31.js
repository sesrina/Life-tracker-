const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 27, 7, 30) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { name: 'Sam', toured: true } })));
  await p.reload();
  console.log('verse:', (await p.textContent('#verse-card')).replace(/\s+/g, ' ').trim());
  await p.evaluate(() => document.getElementById('verse-card').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/verse.png' });
  await p.click('[data-verse="save"]');
  console.log('saved toast:', await p.textContent('#toast-msg'));
  const seen = new Set();
  for (let i = 0; i < 5; i++) { await p.click('[data-verse="next"]'); seen.add(await p.textContent('.verse-ref')); }
  console.log('another x5 gives different refs:', seen.size);
  await p.click('[data-verse="save"]');
  await p.click('[data-verse="list"]');
  console.log('saved list:', (await p.$$eval('#verse-list .verse-ref', e => e.map(x => x.textContent))).join(' | '));
  await p.click('#verse-list [data-unsave] >> nth=0');
  console.log('after remove:', await p.locator('#verse-list .verse-ref').count());
  await p.click('#verses-close');
  // LORD small caps
  console.log('lord spans exist somewhere in pool (checked via night verse):');
  await ctx.clock.setFixedTime(new Date(2026, 10, 27, 22, 0)); await p.reload();
  console.log('night verse:', (await p.textContent('.verse-ref')), '| lord span:', await p.locator('#verse-card .lord').count());
  // toggle off in settings
  await p.click('#open-settings'); await p.uncheck('#verse-show'); await p.click('#settings-close');
  console.log('hidden after toggle:', await p.$eval('#verse-card', e => e.hidden));
  console.log('errors', errs); await b.close();
})();
