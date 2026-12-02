const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 27, 17, 0) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  // existing planned meals from before this feature
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { toured: true },
    meals: { '2026-11-25': { d: 'Spag bol' }, '2026-11-26': { d: 'Tacos' } }, mealFavs: ['Tacos'] })));
  await p.reload();
  await p.click('#emblems [data-go="meals"]'); await p.waitForTimeout(300);
  console.log('imported:', (await p.$$eval('#lib-list .lib-item', e => e.map(x => x.textContent.replace(/\s+/g, ' ').trim()))).join(' | '));
  // plan a new meal with a time
  await p.click('.meal-row >> nth=4');
  await p.fill('#meal-text', 'Stir fry'); await p.fill('#meal-mins', '20'); await p.fill('#meal-ingredients', 'Noodles\nVeggies');
  await p.click('#meal-form button[type=submit]');
  // give tacos a time via the library
  await p.locator('#lib-list .lib-item', { hasText: 'Tacos' }).click();
  await p.fill('#lib-mins', '30'); await p.fill('#lib-ingredients', 'Tortillas\nMince\nSalsa');
  await p.click('#lib-form button[type=submit]');
  await p.locator('#lib-list .lib-item', { hasText: 'Spag bol' }).click();
  await p.fill('#lib-mins', '50'); await p.click('#lib-form button[type=submit]');
  console.log('list:', (await p.$$eval('#lib-list .lib-item', e => e.map(x => x.textContent.replace(/\s+/g, ' ').trim()))).join(' | '));
  for (const f of ['15', '30', '45', '60']) {
    await p.click(`[data-lfilter="${f}"]`);
    console.log(`  ${f} min ->`, (await p.$$eval('#lib-list li', e => e.map(x => x.textContent.replace(/\s+/g, ' ').trim()))).join(' | '));
  }
  await p.click('[data-lfilter="30"]');
  await p.evaluate(() => document.getElementById('meal-lib').scrollIntoView({ block: 'start' })); await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/mymeals.png' });
  // have tacos tonight
  await p.locator('#lib-list .lib-item', { hasText: 'Tacos' }).click();
  await p.click('#lib-shop');
  console.log('shop toast:', await p.textContent('#toast-msg'));
  await p.click('#lib-tonight');
  console.log('tonight toast:', await p.textContent('#toast-msg'));
  await p.click('.tab[data-view="today"]');
  console.log('today:', (await p.textContent('#today-summary')).replace(/\s+/g, ' '));
  // quick pick shows time and fills it
  await p.click('#emblems [data-go="meals"]');
  await p.click('.meal-row >> nth=5');
  console.log('quick picks:', (await p.$$eval('#meal-favs .chip', e => e.map(x => x.textContent))).join(' | '));
  await p.locator('#meal-favs .chip', { hasText: 'Stir fry' }).click();
  console.log('mins filled:', await p.inputValue('#meal-mins'));
  await p.click('#meal-cancel');
  // rename spreads to planned days
  await p.click('[data-lfilter="0"]');
  await p.locator('#lib-list .lib-item', { hasText: 'Spag bol' }).click();
  await p.fill('#lib-name', 'Spaghetti bolognese'); await p.click('#lib-form button[type=submit]');
  console.log('renamed in plan:', await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).meals['2026-11-25'].d));
  console.log('errors', errs); await b.close();
})();
