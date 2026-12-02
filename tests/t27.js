const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [label, starts] of [['luteal', ['2026-09-10', '2026-10-08', '2026-11-05']], ['menstrual', ['2026-10-01', '2026-10-29', '2026-11-26']], ['none', []]]) {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await ctx.clock.install({ time: new Date(2026, 10, 27, 21, 0) });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
    await p.evaluate((starts) => {
      const days = {};
      for (const s of starts) { const d0 = new Date(s + 'T12:00'); for (let i = 0; i < 5; i++) { const d = new Date(d0); d.setDate(d.getDate() + i); days[d.toISOString().slice(0, 10)] = { flow: 'medium', symptoms: [] }; } }
      localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { toured: true }, cycle: { days, showOnToday: true } }));
    }, starts);
    await p.reload();
    await p.click('#today-journal');
    const prompts = await p.$$eval('#prompt-list .prompt-btn', e => e.map(x => x.textContent));
    console.log(label, '=>', prompts.join(' || '));
    await p.click('#prompt-list .prompt-btn >> nth=1');
    console.log('  inserted (no tag in text):', JSON.stringify(await p.inputValue('#journal-text')));
    await p.click('#prompt-shuffle');
    console.log('  shuffled:', (await p.$$eval('#prompt-list .prompt-btn', e => e.map(x => x.textContent)))[1]);
    if (label === 'luteal') { await p.waitForTimeout(300); await p.screenshot({ path: out + '/phase-prompts.png' }); }
    await ctx.close();
  }
  console.log('errors', errs); await b.close();
})();
