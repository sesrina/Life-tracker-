const { chromium, devices } = require('playwright');
const out = process.argv[2];
async function seed(p, starts){
  await p.evaluate((starts) => {
    const days = {};
    for (const s of starts) { const d0 = new Date(s+'T12:00');
      for (let i=0;i<5;i++){ const d=new Date(d0); d.setDate(d.getDate()+i); days[d.toISOString().slice(0,10)]={flow:'medium',symptoms:[],note:''}; } }
    localStorage.setItem('cute-planner-v1', JSON.stringify({events:[],todos:[],cycle:{days,showOnToday:true}}));
  }, starts);
  await p.reload();
}
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  for (const [label, starts] of [['luteal',['2026-09-10','2026-10-08','2026-11-05']],['follicular',['2026-09-25','2026-10-23','2026-11-20']],['ovulation',['2026-09-17','2026-10-15','2026-11-12']],['menstrual',['2026-10-01','2026-10-29','2026-11-24']]]) {
    await seed(p, starts);
    const mini = (await p.textContent('#today-cycle')).replace(/\s+/g,' ');
    await p.click('.tab[data-view="me"]').then(() => p.click('[data-me="cycle"]'));
    console.log(label, '=>', await p.textContent('#phase-name'), '| mini:', mini, '| list:', (await p.textContent('#phase-list')).replace(/\s+/g,' '));
    if (label==='luteal') {
      await p.waitForTimeout(300);
      const card = await p.$('#phase-card'); await card.scrollIntoViewIfNeeded();
      await p.evaluate(() => window.scrollBy(0, -60));
      await p.screenshot({ path: out+'/phase1.png' });
      await p.evaluate(() => document.getElementById('cal').scrollIntoView());
      await p.screenshot({ path: out+'/phase2.png' });
      await p.click('.cal-day[data-day="2026-12-05"]');
      console.log('day sheet:', await p.textContent('#day-phase'));
      await p.click('#day-cancel');
    }
    await p.click('.tab[data-view="today"]');
  }
  // empty state: no phase card
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.click('.tab[data-view="me"]').then(() => p.click('[data-me="cycle"]'));
  console.log('empty card hidden:', await p.$eval('#phase-card', e => e.hidden));
  console.log('errors', errs);
  await b.close();
})();
