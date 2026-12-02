const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 30, 21, 45) }); // Monday 9:45pm
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  // routine history: done 26,27, missed 28, done 29, missed 30(today in progress) -> streak should be 3 with grace
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ routine: { done: {
    '2026-11-25': {}, '2026-11-24': { nightAll: true },
    '2026-11-26': { nightAll: true }, '2026-11-27': { nightAll: true }, '2026-11-28': {}, '2026-11-29': { nightAll: true } } } })));
  await p.reload();
  console.log('night sub:', await p.textContent('#routine-sub'));
  console.log('night meta:', (await p.$$eval('#routine-meta span', s => s.map(x => x.textContent))).join(' | '));
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/research-night.png' });
  // edit routine: change bedtime + trigger
  await p.click('#routine-edit');
  await p.fill('#routine-anchor-n', 'After I brush my teeth');
  await p.fill('#routine-bed', '22:15');
  await p.click('#routine-form button[type=submit]');
  console.log('after edit meta:', (await p.$$eval('#routine-meta span', s => s.map(x => x.textContent))).join(' | '));
  // repeating event: weekdays leave for work 7:40, starting Mon Nov 30
  await p.click('[data-add="event"][data-date="today"]');
  await p.fill('#f-title', 'Leave for work'); await p.fill('#f-date', '2026-11-30'); await p.fill('#f-time', '07:40');
  await p.selectOption('#f-repeat', 'weekdays');
  await p.screenshot({ path: out + '/repeat-sheet.png' });
  await p.click('#sheet-form button[type=submit]');
  await p.click('.tab[data-view="week"]');
  const days = await p.$$eval('#week-days .day-card', cards => cards.map(c => c.querySelector('.dow').textContent + ':' + c.querySelectorAll('li.event').length));
  console.log('week (this week):', days.join(' '));
  await p.click('#week-next');
  console.log('next week:', (await p.$$eval('#week-days .day-card', cards => cards.map(c => c.querySelector('.dow').textContent + ':' + c.querySelectorAll('li.event').length))).join(' '));
  await p.click('#week-prev'); await p.click('#week-prev');
  console.log('last week (before start):', (await p.$$eval('#week-days .day-card', cards => cards.map(c => c.querySelectorAll('li.event').length))).join(''));
  await p.click('#week-today');
  console.log('repeat badge:', await p.locator('#week-days .repeat-badge').count());
  // edit shows hint
  await p.click('#week-days li.event .item-main');
  console.log('edit hint:', await p.textContent('#f-hint'), '| repeat value:', await p.inputValue('#f-repeat'));
  await p.click('#btn-cancel');
  // Up next tomorrow morning
  await p.click('.tab[data-view="today"]');
  console.log('up next:', (await p.textContent('#upnext')).replace(/\s+/g, ' '));
  console.log('errors', errs); await b.close();
})();
