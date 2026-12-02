const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 30, 7, 10) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { name: 'Sam', toured: true },
    events: [{ id: 'w', title: 'Leave for work', date: '2026-11-30', time: '07:40', repeat: 'weekdays', color: 'sky' }],
    todos: [{ id: 'a', title: 'Order gel polish', due: '', time: '', done: false, created: 1 }, { id: 'b', title: 'Text Mum back', due: '', time: '', done: true, doneOn: '2026-11-30', created: 2 }] })));
  await p.reload();
  await p.screenshot({ path: out + '/read-standard.png' });
  await p.click('#open-settings');
  console.log('defaults active:', await p.$eval('#reading-size .is-active', e => e.textContent), '/', await p.$eval('#reading-font .is-active', e => e.textContent));
  await p.click('[data-size="l"]'); await p.click('[data-font="verdana"]'); await p.check('#reading-spacing');
  console.log('html classes:', await p.evaluate(() => document.documentElement.className));
  await p.click('#settings-close');
  await p.reload();
  console.log('after reload:', await p.evaluate(() => document.documentElement.className), '| body font:', await p.evaluate(() => getComputedStyle(document.body).fontFamily.slice(0, 20)), '| spacing:', await p.evaluate(() => getComputedStyle(document.body).letterSpacing));
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/read-large.png' });
  // cheers tone
  await p.click('#today-todos li[data-id="a"] .check');
  console.log('cheer:', await p.textContent('#toast-msg'));
  // why + read aloud exists
  await p.click('#open-settings'); await p.click('[data-why="reading"]');
  console.log('why reading:', await p.textContent('#why-title'), '| source:', (await p.textContent('#why-source')).slice(0, 60));
  await p.click('#why-speak');
  await p.click('#why-close'); await p.click('#settings-close');
  // tour copy
  await p.click('#open-settings'); await p.click('#tour-again');
  console.log('tour 1:', await p.textContent('#tour-title'), '|', await p.textContent('#tour-next'));
  for (let i = 0; i < 4; i++) await p.click('#tour-next');
  console.log('tour last:', await p.textContent('#tour-title'), '|', await p.textContent('#tour-next'));
  await p.click('#tour-next');
  console.log('done toast:', await p.textContent('#toast-msg'));
  // XL check: no horizontal scroll
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('cute-planner-v1')); d.reading.size = 'xl'; localStorage.setItem('cute-planner-v1', JSON.stringify(d)); });
  await p.reload();
  console.log('xl horizontal overflow:', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
  await p.screenshot({ path: out + '/read-xl.png' });
  console.log('errors', errs); await b.close();
})();
