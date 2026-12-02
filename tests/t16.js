const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 30, 8, 0) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  // pretend to be a real person so the tour shows
  await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  console.log('tour open on first visit:', await p.$eval('#tour', e => e.open), '|', await p.textContent('#tour-title'));
  await p.fill('#tour-name', 'Sam');
  await p.waitForTimeout(300); await p.screenshot({ path: out + '/tour1.png' });
  for (let i = 0; i < 4; i++) await p.click('#tour-next');
  console.log('last step btn:', await p.textContent('#tour-next'));
  await p.click('#tour-next');
  console.log('tour closed:', !(await p.$eval('#tour', e => e.open)), '| greeting:', await p.textContent('#today-greeting'));
  await p.reload();
  console.log('tour not shown again:', !(await p.$eval('#tour', e => e.open)));
  console.log('tabs:', (await p.$$eval('.tab', t => t.map(x => x.innerText.replace(/\s+/g, ' ').trim()))).join(' | '));
  console.log('empty events:', await p.textContent('#today-events'));
  // add menu
  await p.click('#add-fab'); await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/addmenu.png' });
  await p.click('[data-addwhat="todo"]');
  await p.fill('#f-title', 'Text Mum'); await p.click('#sheet-form button[type=submit]');
  await p.click('#add-fab'); await p.click('[data-addwhat="period"]');
  console.log('period toast:', await p.textContent('#toast-msg'));
  await p.click('#add-fab'); await p.click('[data-addwhat="journal"]');
  console.log('journal sheet:', await p.$eval('#journal-sheet', e => e.open)); await p.click('#journal-cancel');
  await p.click('#add-fab'); await p.click('[data-addwhat="goal"]');
  console.log('goal sheet + goals view:', await p.$eval('#goal-sheet', e => e.open), await p.isVisible('#view-goals')); await p.click('#goal-cancel');
  await p.click('#add-fab'); await p.click('[data-addwhat="event"]');
  console.log('event sheet date:', await p.inputValue('#f-date')); await p.click('#btn-cancel');
  // Me tab
  await p.click('.tab[data-view="me"]');
  console.log('me -> journal:', await p.isVisible('#view-journal'), '| seg visible:', await p.isVisible('#me-seg'), '| me tab active:', await p.$eval('.tab[data-view="me"]', e => e.classList.contains('is-active')));
  await p.click('[data-me="cycle"]');
  console.log('cycle shown:', await p.isVisible('#view-cycle'), '| title:', await p.textContent('#screen-title'));
  await p.waitForTimeout(300); await p.screenshot({ path: out + '/me.png' });
  await p.click('.tab[data-view="today"]');
  console.log('seg hidden on today:', !(await p.isVisible('#me-seg')));
  await p.click('.tab[data-view="me"]');
  console.log('me remembers cycle:', await p.isVisible('#view-cycle'));
  // settings
  await p.click('#open-settings');
  console.log('name in settings:', await p.inputValue('#profile-name'), '| google tucked away:', !(await p.$eval('#settings-more', e => e.open)));
  await p.waitForTimeout(300); await p.screenshot({ path: out + '/settings-friendly.png' });
  await p.click('#tour-again');
  console.log('tour replay:', await p.$eval('#tour', e => e.open));
  console.log('errors', errs); await b.close();
})();
