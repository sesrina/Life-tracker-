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
  // seed: periods starting Sep 3, Oct 1, Oct 29 2026 (28-day cycles), 5 days each
  await p.evaluate(() => {
    const days = {};
    for (const s of ['2026-09-03','2026-10-01','2026-10-29']) {
      const d0 = new Date(s+'T00:00');
      for (let i=0;i<5;i++){ const d=new Date(d0); d.setDate(d.getDate()+i);
        const k=d.toISOString().slice(0,10); days[k]={flow:i<2?'heavy':'light',symptoms:i==0?['cramps']:[],note:''}; }
    }
    localStorage.setItem('cute-planner-v1', JSON.stringify({events:[],todos:[],cycle:{days,showOnToday:true}}));
  });
  await p.reload();
  console.log('today mini:', await p.textContent('#today-cycle'));
  await p.click('.tab[data-view="me"]').then(() => p.click('[data-me="cycle"]'));
  await p.waitForTimeout(400);
  console.log('status:', await p.textContent('#cycle-status'), '|', await p.textContent('#cycle-sub'));
  console.log('ring:', await p.textContent('#cycle-ring-num'));
  console.log('stats:', await p.textContent('#stat-cycle'), await p.textContent('#stat-period'), await p.textContent('#stat-count'));
  console.log('predicted:', await p.$$eval('.cal-day.predicted', els => els.map(e=>e.dataset.day).join(',')));
  console.log('fertile:', await p.$$eval('.cal-day.fertile', els => els.map(e=>e.dataset.day).join(',')));
  await p.screenshot({ path: out+'/cycle1.png' });
  await p.evaluate(() => window.scrollTo(0, 700));
  await p.waitForTimeout(200);
  await p.screenshot({ path: out+'/cycle2.png' });
  // quick log today
  await p.click('#cycle-quick');
  console.log('after quick:', await p.textContent('#cycle-status'), '|', await p.textContent('#cycle-quick'));
  // open a day sheet & add symptom
  await p.click('.cal-day[data-day="2026-11-20"]');
  await p.click('#symptom-group label:nth-child(4)');
  await p.waitForTimeout(400);
  await p.screenshot({ path: out+'/daysheet.png' });
  await p.click('#day-form button[type=submit]');
  console.log('has-log 20:', await p.$eval('.cal-day[data-day="2026-11-20"]', e=>e.className));
  await p.click('#month-next'); console.log('month:', await p.textContent('#month-label'));
  console.log('dec predicted:', await p.$$eval('.cal-day.predicted', els => els.map(e=>e.dataset.day).join(',')));
  // toggle off Today display
  await p.click('#month-today');
  await p.uncheck('#cycle-show-today');
  await p.click('.tab[data-view="today"]');
  console.log('mini hidden:', await p.$eval('#today-cycle', e=>e.hidden));
  // empty state
  await p.evaluate(() => localStorage.clear()); await p.reload();
  await p.click('.tab[data-view="me"]').then(() => p.click('[data-me="cycle"]'));
  console.log('empty:', await p.textContent('#cycle-status'));
  console.log('errors', errs);
  await b.close();
})();
