const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  // add event via Today
  await p.click('[data-add="event"]');
  await p.fill('#f-title', 'Coffee with Mia');
  await p.fill('#f-time', '10:30');
  await p.click('.swatch.c-mint');
  await p.click('#sheet-form button[type=submit]');
  // add todo
  await p.click('[data-add="todo"]');
  await p.fill('#f-title', 'Buy flowers');
  await p.fill('#f-time', '17:00');
  await p.click('#sheet-form button[type=submit]');
  await p.click('.tab[data-view="todos"]');
  await p.fill('#quick-title', 'Call grandma'); await p.press('#quick-title', 'Enter');
  await p.fill('#quick-title', 'Water plants'); await p.press('#quick-title', 'Enter');
  await p.click('#todo-list li:last-child .check');
  await p.click('.tab[data-view="today"]');
  await p.click('#today-todos li:first-child .check');
  await p.waitForTimeout(2200);
  await p.screenshot({ path: out+'/today.png' });
  // reload persistence
  await p.reload();
  const n = await p.locator('#today-events li.item').count();
  console.log('events after reload', n);
  await p.click('.tab[data-view="week"]');
  await p.screenshot({ path: out+'/week.png' });
  // edit + delete + undo
  await p.click('#week-days li.event .item-main');
  await p.screenshot({ path: out+'/sheet.png' });
  await p.click('#btn-delete');
  console.log('events after delete', await p.locator('#week-days li.event').count());
  await p.click('#toast-undo');
  console.log('events after undo', await p.locator('#week-days li.event').count());
  await p.click('#week-next'); console.log('next week', await p.textContent('#week-range'));
  await p.click('.tab[data-view="todos"]');
  await p.click('.chip[data-filter="all"]');
  await p.waitForTimeout(2200);
  await p.screenshot({ path: out+'/todos.png' });
  console.log('errors', errs);
  await b.close();
})();
