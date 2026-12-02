const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 27, 21, 0) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { toured: true } })));
  await p.reload();
  await p.click('.tab[data-view="me"]'); await p.click('[data-me="journal"]');
  console.log('card prompt:', await p.textContent('.today-prompt'));
  await p.click('#journal-today .btn');
  const first = await p.$$eval('#prompt-list .prompt-btn', e => e.map(x => x.textContent));
  console.log('prompts:', first.join(' | '));
  await p.click('#prompt-list .prompt-btn >> nth=0');
  await p.keyboard.type('Finished a gel set!');
  await p.click('#prompt-list .prompt-btn >> nth=1');
  console.log('text:', JSON.stringify(await p.inputValue('#journal-text')));
  console.log('used marked:', await p.locator('.prompt-btn.used').count());
  await p.click('#prompt-shuffle');
  const second = await p.$$eval('#prompt-list .prompt-btn', e => e.map(x => x.textContent));
  console.log('shuffled differ:', second[0] !== first[0] && second[1] !== first[1], '|', second.join(' | '));
  await p.waitForTimeout(300); await p.screenshot({ path: out + '/prompts.png' });
  await p.click('#journal-cancel');
  // different day -> different prompts
  const other = await p.evaluate(() => 1);
  console.log('errors', errs); await b.close();
})();
