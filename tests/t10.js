const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'], acceptDownloads: true });
  await ctx.clock.install({ time: new Date(2026, 10, 26, 20, 30) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ events: [{ id: 'e', title: 'Keep me', date: '2026-11-27', time: '10:00' }], todos: [],
    journal: { '2026-11-25': { mood: 4, energy: 2, text: 'Secret diary text', good: 'x' }, '2026-11-24': { mood: 3, text: 'a' }, '2026-11-23': { mood: 5, text: 'b' } },
    cycle: { days: { '2026-11-26': { flow: 'medium', symptoms: [], note: '' } }, showOnToday: true } })));
  await p.reload();
  // set PIN
  await p.click('#open-settings');
  await p.fill('#lock-new', '1234'); await p.fill('#lock-new2', '4321'); await p.click('#lock-set');
  console.log('mismatch toast:', await p.textContent('#toast-msg'));
  await p.fill('#lock-new', '1234'); await p.fill('#lock-new2', '1234'); await p.click('#lock-set');
  await p.waitForTimeout(500);
  console.log('lock status:', await p.textContent('#lock-status'));
  await p.screenshot({ path: out + '/settings-privacy.png' });
  await p.click('#settings-close');
  // still unlocked this session
  await p.click('.tab[data-view="me"]').then(() => p.click('[data-me="journal"]'));
  console.log('journal visible right after setting:', await p.isVisible('#view-journal'));
  // simulate leaving app
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  console.log('after leaving: lock shown:', await p.isVisible('#view-lock'), 'journal visible:', await p.isVisible('#view-journal'), 'secret in DOM visible:', await p.locator('text=Secret diary text').isVisible().catch(() => false));
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/lock.png' });
  await p.click('.tab[data-view="today"]');
  console.log('cycle line shown while locked (by design now):', await p.$eval('#today-cycle', e => e.hidden));
  await p.click('#today-journal');
  console.log('journal prompt -> lock view:', await p.isVisible('#view-lock'), 'sheet open:', await p.$eval('#journal-sheet', e => e.open));
  await p.click('#journal-cancel');
  await p.click('.tab[data-view="me"]').then(() => p.click('[data-me="cycle"]'));
  console.log('cycle locked title:', await p.textContent('#lock-title'));
  await p.fill('#lock-pin', '0000'); await p.waitForTimeout(600);
  console.log('wrong pin error:', await p.textContent('#lock-error'));
  await p.fill('#lock-pin', '1234'); await p.waitForTimeout(500);
  console.log('unlocked cycle visible:', await p.isVisible('#view-cycle'));
  await p.click('.tab[data-view="me"]').then(() => p.click('[data-me="journal"]'));
  console.log('journal visible after unlock (same visit):', await p.isVisible('#view-journal'));
  // backup while unlocked
  await p.click('#open-settings');
  await p.fill('#backup-pass', 'abc'); await p.click('#backup-save');
  console.log('short pass toast:', await p.textContent('#toast-msg'));
  await p.fill('#backup-pass', 'sunflower7'); await p.click('#backup-save'); await p.waitForTimeout(1500);
  console.log('share btn visible:', await p.isVisible('#backup-share'));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#backup-share')]);
  const path = out + '/test.planner'; await dl.saveAs(path);
  const txt = require('fs').readFileSync(path, 'utf8');
  console.log('file name:', dl.suggestedFilename(), '| contains secret in plain text:', txt.includes('Secret diary'), '| header:', txt.slice(0, 60));
  console.log('backup status:', await p.textContent('#backup-status'));
  // wipe and restore
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.click('#open-settings');
  await p.fill('#backup-pass', 'wrongpass');
  await p.setInputFiles('#backup-file', path);
  await p.waitForTimeout(1500);
  console.log('wrong pass toast:', await p.textContent('#toast-msg'));
  await p.fill('#backup-pass', 'sunflower7');
  await p.setInputFiles('#backup-file', path);
  await p.waitForTimeout(2000);
  console.log('restore toast:', await p.textContent('#toast-msg'));
  await p.click('#settings-close');
  console.log('restored event count:', await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).events.length), 'lock on after restore:', await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).lock.on));
  await p.click('.tab[data-view="me"]').then(() => p.click('[data-me="journal"]'));
  console.log('restored journal locked:', await p.isVisible('#view-lock'));
  await p.fill('#lock-pin', '1234'); await p.waitForTimeout(500);
  console.log('restored entries:', await p.locator('#journal-list li.item').count());
  // turn off lock
  await p.click('#open-settings'); await p.fill('#lock-current', '9999'); await p.click('#lock-off'); await p.waitForTimeout(600);
  console.log('wrong current toast:', await p.textContent('#toast-msg'), '| still on:', await p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1')).lock.on));
  await p.fill('#lock-current', '1234'); await p.click('#lock-off'); await p.waitForTimeout(300);
  console.log('lock off status:', await p.textContent('#lock-status'));
  console.log('errors', errs);
  await b.close();
})();
