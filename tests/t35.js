const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 27, 8, 0) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { toured: true },
    habits: [{ id: 'h1', title: '💧 Drink water' }, { id: 'h2', title: '💊 Vitamins' }],
    plants: [{ id: 'p1', name: 'Mateo', type: 'tomato', every: 2, last: '2026-11-24' }, { id: 'p2', name: 'Beza', type: 'basil', every: 2, last: '2026-11-25' }] })));
  await p.reload();
  const chips = async () => (await p.$$eval('#habit-card .habit-chip', e => e.map(x => x.textContent.replace(/\s+/g, ' ').trim()))).join(' | ');
  console.log('habits start:', await chips());
  await p.click('#habit-card .habit-chip >> nth=0');
  console.log('fading:', await p.locator('#habit-card .habit-chip.leaving').count());
  await p.waitForTimeout(800);
  console.log('after:', await chips(), '|', await p.textContent('#habit-card .habit-sub'), '|', await p.textContent('[data-habit-showdone]'));
  await p.click('[data-habit-showdone]');
  console.log('show done:', await chips());
  await p.click('#habit-card .habit-chip.on'); // untick a mistake
  console.log('after untick:', await p.textContent('#habit-card .habit-sub'));
  await p.click('[data-habit-showdone]').catch(() => {});
  await p.click('#habit-card .habit-chip >> nth=0'); await p.waitForTimeout(800);
  await p.click('#habit-card .habit-chip >> nth=0'); await p.waitForTimeout(800);
  console.log('all done:', await p.textContent('#habit-card .habit-sub'), '| chips left:', await p.locator('#habit-card .habit-chip').count());
  const rows = async () => (await p.$$eval('#garden-card .garden-row b', e => e.map(x => x.textContent))).join(' | ');
  console.log('plants due:', await rows());
  await p.click('#garden-card [data-water] >> nth=0');
  console.log('plant fading:', await p.locator('#garden-card .garden-row.leaving').count());
  await p.waitForTimeout(800);
  console.log('after watering:', await rows());
  await p.click('#garden-card [data-water] >> nth=0'); await p.waitForTimeout(800);
  console.log('plants card:', (await p.textContent('#garden-card')).replace(/\s+/g, ' ').trim());
  console.log('errors', errs); await b.close();
})();
