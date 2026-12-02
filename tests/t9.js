const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 26, 20, 30) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  console.log('empty-state today prompt visible:', await p.isVisible('#today-journal'));
  await p.click('.tab[data-view="me"]').then(() => p.click('[data-me="journal"]'));
  console.log('empty patterns:', (await p.textContent('#journal-patterns')).replace(/\s+/g,' ').slice(0, 80));
  // seed
  await p.evaluate(() => {
    const pad = (n) => String(n).padStart(2, '0');
    const key = (d) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
    const journal = {}, done = {}, days = {};
    const texts = ['Long day at work but the nail set came out lovely', 'Tired, cramps all afternoon', 'Great study session, felt focused', 'Dinner with my partner, so nice', 'Stressed about money stuff', 'Client loved her chrome set!'];
    for (let i = 1; i <= 34; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      if (i % 4 === 3) continue;
      const dow = (d.getDay() + 6) % 7;
      const r = i % 3 === 0;
      journal[key(d)] = { mood: Math.max(1, Math.min(5, (dow === 2 ? 5 : dow === 0 ? 2 : 3) + (r ? 1 : 0) - (i > 20 && i < 26 ? 1 : 0))), energy: 1 + (i % 3), text: texts[i % texts.length], good: 'Coffee in the sun', updated: 1 };
      if (r) done[key(d)] = { morningAll: true, nightAll: true };
    }
    for (const s of [-54, -26]) for (let j = 0; j < 5; j++) { const d = new Date(); d.setDate(d.getDate() + s + j); days[key(d)] = { flow: 'medium', symptoms: [], note: '' }; }
    localStorage.setItem('cute-planner-v1', JSON.stringify({ events: [], todos: [], journal, routine: { done }, cycle: { days, showOnToday: true } }));
  });
  await p.reload();
  console.log('today prompt (7pm+, no entry):', await p.isVisible('#today-journal'));
  await p.click('.tab[data-view="me"]').then(() => p.click('[data-me="journal"]'));
  await p.waitForTimeout(300);
  console.log('lookback:', (await p.textContent('#journal-lookback')).replace(/\s+/g,' ').slice(0, 200));
  console.log('patterns:', (await p.textContent('#journal-patterns')).replace(/\s+/g,' ').slice(0, 700));
  console.log('bars:', await p.locator('#mood-chart .bar').count(), 'phase strips:', await p.locator('#mood-chart .ph[class*="ph-"]').count());
  await p.screenshot({ path: out + '/journal1.png' });
  await p.evaluate(() => document.getElementById('mood-chart').scrollIntoView({ block: 'start' }));
  await p.evaluate(() => window.scrollBy(0, -80));
  await p.waitForTimeout(200);
  await p.screenshot({ path: out + '/journal2.png' });
  await p.evaluate(() => document.getElementById('journal-patterns').scrollIntoView({ block: 'start' }));
  await p.waitForTimeout(200);
  await p.screenshot({ path: out + '/journal3.png' });
  // write today's entry
  await p.click('#journal-today .btn');
  console.log('context:', await p.textContent('#journal-context'));
  await p.click('.mood-pick label:nth-child(4)');
  await p.click('label.pill:has(input[name="jenergy"][value="2"])');
  await p.fill('#journal-text', 'Started my period, took it easy. Built my planner!');
  await p.fill('#journal-good', 'Planner looks so cute');
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/journal-sheet.png' });
  await p.click('#journal-form button[type=submit]');
  console.log('today card:', (await p.textContent('#journal-today')).replace(/\s+/g,' ').trim());
  await p.fill('#journal-search', 'chrome');
  console.log('search results:', await p.locator('#journal-list li.item').count());
  await p.click('.tab[data-view="today"]');
  console.log('today prompt after writing:', await p.isVisible('#today-journal'));
  console.log('errors', errs);
  await b.close();
})();
