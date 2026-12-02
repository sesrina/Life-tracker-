const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 27, 7, 5) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({
    events: [{ id: 'e1', title: 'Leave for work', date: '2026-11-27', time: '07:40', color: 'sky' }, { id: 'e2', title: 'Nail client', date: '2026-11-27', time: '16:00', color: 'pink' }],
    todos: ['Book car WOF', 'Order gel polish', 'Text Mum back', 'Clean nail station', 'Pay power bill'].map((t, i) => ({ id: 't' + i, title: t, due: '', time: '', done: false, created: i })) })));
  await p.reload();
  console.log('up next:', (await p.textContent('#upnext')).replace(/\s+/g, ' '), '| soon class:', await p.$eval('#upnext', e => e.classList.contains('is-soon')));
  console.log('todos shown:', await p.locator('#today-todos li').count(), '| more btn:', await p.textContent('#today-more'));
  console.log('focus btn:', await p.textContent('#focus-start'));
  await p.waitForTimeout(400);
  await p.screenshot({ path: out + '/adhd-today.png' });
  await p.click('#today-more');
  console.log('after show more:', await p.locator('#today-todos li').count(), '|', await p.textContent('#today-more'));
  await p.click('#today-more');
  // tick one -> confetti + cheer
  await p.click('#today-todos li:first-child .check');
  await p.waitForTimeout(800);
  console.log('confetti layer:', await p.locator('.confetti').count(), '| cheer:', await p.textContent('#toast-msg'));
  // focus mode
  await p.click('#focus-start');
  console.log('focus title:', await p.textContent('#focus-title'), '|', await p.textContent('#focus-count'));
  await p.click('#timer-pick .chip[data-min="5"]');
  await p.click('#timer-toggle');
  await ctx.clock.runFor(61000);
  console.log('timer after 1 min:', await p.textContent('#timer-text'), '|', await p.textContent('#timer-toggle'));
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/focus.png' });
  await ctx.clock.runFor(4 * 60000 + 2000);
  console.log('timer end:', await p.textContent('#timer-text'), '|', await p.textContent('#focus-kicker'));
  await p.click('#focus-skip');
  console.log('after skip:', await p.textContent('#focus-title'));
  for (let i = 0; i < 4; i++) await p.click('#focus-done');
  console.log('finished visible:', await p.isVisible('#focus-finished'));
  await p.screenshot({ path: out + '/focus-done.png' });
  await p.click('#focus-finish-close');
  console.log('focus btn after all done hidden:', await p.$eval('#focus-start', e => e.hidden));
  // routine start
  await p.click('#routine-start');
  console.log('routine focus:', await p.textContent('#focus-meta'), '|', await p.textContent('#focus-count'));
  for (let i = 0; i < 4; i++) await p.click('#focus-done');
  console.log('routine finished:', await p.isVisible('#focus-finished'), await p.textContent('#focus-finished-msg'));
  await p.click('#focus-finish-close');
  console.log('routine card sub:', await p.textContent('#routine-sub'));
  // brain dump
  await p.click('.tab[data-view="week"]');
  await p.click('#add-fab').then(() => p.click('[data-addwhat="dump"]'));
  await p.fill('#dump-text', '- Buy cotton pads\nText Sarah\n\n• Renew rego');
  await p.screenshot({ path: out + '/dump.png' });
  await p.click('#dump-form button[type=submit]');
  console.log('dump toast:', await p.textContent('#toast-msg'));
  console.log('todos now:', await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).todos.filter(t => !t.done).map(t => t.title).join(', ')));
  console.log('errors', errs); await b.close();
})();
