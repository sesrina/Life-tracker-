const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 30, 9, 0) }); // Monday 30 Nov 2026
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { toured: true },
    journal: { '2026-01-05': { mood: 2 }, '2026-03-10': { mood: 5 }, '2026-11-20': { mood: 4 }, '2026-11-21': { mood: 1 } } })));
  await p.reload();
  await p.click('.tab[data-view="todos"]');
  const phrases = ['Call Mum Friday 3pm', 'Bins every Thursday', 'Dentist tomorrow at 9:30am', 'Pay rent every month', 'Order gel polish on 15 Dec',
    'Sun cream', "Do today's dishes", 'Vitamins every day 8am', 'Text Sarah tonight', 'Book WOF 28/12', 'Clean nail station in 3 days', 'Gym on mon', 'Lunch at noon', 'Study 20:00'];
  for (const ph of phrases) {
    await p.fill('#quick-title', ph);
    if (ph === 'Call Mum Friday 3pm') console.log('live preview:', JSON.stringify(await p.textContent('#quick-tip')));
    await p.press('#quick-title', 'Enter');
  }
  const todos = await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).todos.map(t => `${t.title} | ${t.due || '-'} | ${t.time || '-'} | ${t.repeat || '-'}`));
  todos.forEach((t, i) => console.log(phrases[i].padEnd(28), '=>', t));
  await p.waitForTimeout(300); await p.screenshot({ path: out + '/smart-todos.png' });
  // repeating: tick "Bins" -> next Thursday appears; untick -> removed
  const binsRow = p.locator('#todo-list li', { hasText: 'Bins' }).first();
  await binsRow.locator('.check').click();
  console.log('repeat toast:', await p.textContent('#toast-msg'));
  console.log('bins copies:', await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).todos.filter(t => t.title === 'Bins').map(t => t.due + (t.done ? ' done' : ' open')).join(', ')));
  await p.click('.chip[data-filter="done"]');
  await p.locator('#todo-list li', { hasText: 'Bins' }).first().locator('.check').click();
  console.log('after untick:', await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).todos.filter(t => t.title === 'Bins').map(t => t.due + (t.done ? ' done' : ' open')).join(', ')));
  // habits
  await p.click('.tab[data-view="today"]');
  await p.click('#add-fab'); await p.click('[data-addwhat="habits"]');
  console.log('habit editor open:', await p.isVisible('#habit-edit'), '| ideas:', await p.locator('[data-habit-idea]').count());
  await p.click('[data-habit-idea] >> nth=0'); await p.click('[data-habit-idea] >> nth=0'); await p.click('[data-habit-idea] >> nth=2');
  await p.click('#habit-save');
  await p.click('#habit-done');
  console.log('habit card:', (await p.textContent('#habit-card')).replace(/\s+/g, ' ').trim());
  await p.click('#habit-card [data-habit] >> nth=0'); await p.click('#habit-card [data-habit] >> nth=1');
  await p.click('#habit-card [data-habit] >> nth=2');
  console.log('all-done toast:', await p.textContent('#toast-msg'), '| sub:', await p.textContent('.habit-card .habit-sub'));
  await p.evaluate(() => document.getElementById('habit-card').scrollIntoView({ block: 'center' })); await p.waitForTimeout(1600);
  await p.screenshot({ path: out + '/habits-today.png' });
  await p.click('[data-habit-open]'); await p.waitForTimeout(300);
  console.log('month grids:', await p.locator('.habit-month').count(), '| done cells:', await p.locator('.hm-day.on').count());
  await p.screenshot({ path: out + '/habits-month.png' });
  await p.click('#habit-done');
  // month view
  await p.click('.tab[data-view="week"]');
  await p.click('[data-wmode="month"]');
  console.log('month label:', await p.textContent('#mv-label'), '| cells:', await p.locator('.mv-day').count(), '| title:', await p.textContent('#screen-title'));
  await p.waitForTimeout(300); await p.screenshot({ path: out + '/month-view.png' });
  await p.click('.mv-day[data-mday="2026-12-04"]');
  console.log('tap day -> week mode:', await p.isVisible('#week-mode'), '| range:', await p.textContent('#week-range'));
  // pixels
  await p.click('.tab[data-view="me"]');
  console.log('pixels cells:', await p.locator('#pixels .px').count(), '| coloured:', await p.locator('#pixels .px.m1, #pixels .px.m2, #pixels .px.m4, #pixels .px.m5').count());
  await p.evaluate(() => document.getElementById('pixels').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/pixels.png' });
  console.log('errors', errs); await b.close();
})();
