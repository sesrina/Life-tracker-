const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { toured: true },
    todos: ['Order gel polish', 'Text Mum', 'Pay power bill', 'Clean station', 'Book WOF'].map((t, i) => ({ id: 't' + i, title: t, due: '', time: '', done: false, created: i })) })));
  await p.reload();
  const rows = async () => (await p.$$eval('#today-todos li', e => e.map(x => x.textContent.replace(/\s+/g, ' ').trim()))).join(' | ');
  console.log('start:', await rows(), '| more:', await p.textContent('#today-more'));
  await p.click('#today-todos li >> nth=0 >> .check');
  console.log('right after tap, still there fading:', await p.locator('#today-todos li.leaving').count());
  await p.waitForTimeout(800);
  console.log('after fade:', await rows(), '| summary:', (await p.textContent('#today-summary')).replace(/\s+/g, ' '));
  for (let i = 0; i < 4; i++) { await p.click('#today-todos li >> nth=0 >> .check'); await p.waitForTimeout(700); }
  console.log('all done:', await rows());
  await p.click('.tab[data-view="todos"]'); await p.click('.chip[data-filter="done"]');
  console.log('still in To-do > Done:', await p.locator('#todo-list li.item').count());
  console.log('errors', errs); await b.close();
})();
