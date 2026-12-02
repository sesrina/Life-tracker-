const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 30, 15, 10) }); // Monday 3:10pm
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({
    events: [
      { id: 'w', title: 'Work', date: '2026-11-30', time: '08:00', color: 'sky', repeat: 'weekdays' },
      { id: 'c', title: 'Nail client: Priya', date: '2026-11-30', time: '16:00', color: 'pink' },
      { id: 'd', title: 'Dinner', date: '2026-11-30', time: '19:00', color: 'peach' },
      { id: 's', title: 'Study', date: '2026-11-30', time: '20:00', color: 'lavender' } ],
    todos: [{ id: 'big', title: 'Do my tax return', due: '', time: '', done: false, created: 1 }],
    journal: { '2026-11-28': { mood: 4, text: 'x' }, '2026-11-27': { mood: 3, text: 'y' } },
    routine: { done: { '2026-11-29': { morningAll: true, nightAll: true }, '2026-11-28': { nightAll: true } } } })));
  await p.reload();
  console.log('timeline:', (await p.$$eval('#today-events > li', els => els.map(e => (e.className.includes('past') ? '[past] ' : '') + e.innerText.replace(/\s+/g, ' ').trim()))).join(' | '));
  console.log('plant chip:', (await p.textContent('#plant-chip')).replace(/\s+/g, ' ').trim());
  console.log('weekly nudge visible (Mon, not done):', await p.isVisible('#today-weekly'));
  console.log('snack:', (await p.textContent('#snack-card')).replace(/\s+/g, ' ').slice(0, 120));
  await p.click('#snack-next'); console.log('snack 2:', (await p.textContent('.snack-fact')).slice(0, 60));
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/life-today.png', fullPage: false });
  // why button
  await p.click('#view-today [data-why="timeline"]');
  console.log('why:', await p.textContent('#why-title'), '|', await p.textContent('#why-source'));
  await p.screenshot({ path: out + '/why.png' });
  await p.click('#why-close');
  // break it down
  await p.click('#today-todos li[data-id="big"] .item-main');
  console.log('steps field visible:', await p.isVisible('#f-steps'));
  await p.fill('#f-steps', 'Find last year\'s login\nDownload my income summary\nFill in page 1');
  await p.click('#sheet-form button[type=submit]');
  console.log('todo meta:', (await p.textContent('#today-todos li[data-id="big"]')).replace(/\s+/g, ' ').trim());
  await p.click('#focus-start');
  console.log('focus shows step:', await p.textContent('#focus-title'), '|', await p.textContent('#focus-meta'), '|', await p.textContent('#focus-count'));
  await p.click('#focus-done'); await p.click('#focus-done');
  console.log('after 2 steps:', (await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).todos[0].steps.filter(s => s.done).length)));
  await p.click('#focus-done');
  console.log('all steps -> todo done:', await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).todos[0].done), '| finished:', await p.isVisible('#focus-finished'));
  await p.click('#focus-finish-close');
  // goals
  await p.click('.tab[data-view="goals"]');
  console.log('goals empty ideas:', await p.locator('[data-goal-idea]').count());
  await p.click('[data-goal-idea="0"]');
  console.log('idea prefilled:', await p.inputValue('#goal-title'), '|', (await p.inputValue('#goal-steps')).split('\n').length, 'steps');
  await p.click('#goal-form button[type=submit]');
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/goals.png' });
  await p.click('.goal-step >> nth=0');
  console.log('goal count:', await p.textContent('.goal-count'));
  await p.click('[data-goal-todo] >> nth=0');
  console.log('on list btn:', await p.textContent('[data-goal-todo] >> nth=0'));
  // weekly reset
  await p.click('#weekly-start');
  console.log('weekly stats:', (await p.textContent('#weekly-stats')).replace(/\s+/g, ' ').trim());
  await p.fill('#weekly-win', 'Did my night routine twice');
  await p.click('[data-pick] >> nth=0'); await p.click('[data-pick] >> nth=1');
  await p.fill('#weekly-own1', 'Book car WOF');
  await p.fill('#weekly-own2', 'Too many');
  console.log('count:', await p.textContent('#weekly-count'));
  await p.screenshot({ path: out + '/weekly.png' });
  await p.click('#weekly-form button[type=submit]');
  console.log('weekly card:', (await p.textContent('#weekly-card')).replace(/\s+/g, ' ').trim().slice(0, 200));
  // tick a weekly to-do -> goal step done
  const before = await p.textContent('.goal-count');
  await p.click('#weekly-card li .check >> nth=0');
  console.log('goal count before/after weekly tick:', before, '->', await p.textContent('.goal-count'));
  const plant = await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).plant);
  console.log('plant:', JSON.stringify(plant));
  await p.click('.tab[data-view="today"]');
  console.log('weekly nudge after reset:', await p.isVisible('#today-weekly'));
  await p.click('#plant-chip'); await p.waitForTimeout(300);
  console.log('plant sheet:', await p.textContent('#plant-status'));
  await p.fill('#plant-name', 'Basil'); await p.click('#plant-form button[type=submit]');
  console.log('renamed:', (await p.textContent('#plant-chip')).replace(/\s+/g, ' ').trim().slice(0, 40));
  console.log('tab count:', await p.locator('.tab').count());
  await p.screenshot({ path: out + '/tabs.png' });
  console.log('errors', errs); await b.close();
})();
