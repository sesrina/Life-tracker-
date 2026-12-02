const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.clock.install({ time: new Date(2026, 10, 27, 20, 30) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { toured: true } })));
  await p.reload();
  const swipe = (sel) => p.evaluate(async (sel) => {
    const d = document.querySelector(sel);
    const top = d.getBoundingClientRect().top;
    const target = document.elementFromPoint(200, top + 15) || d;
    const mk = (y) => new Touch({ identifier: 1, target, clientX: 200, clientY: y });
    target.dispatchEvent(new TouchEvent('touchstart', { touches: [mk(top + 15)], bubbles: true, cancelable: true }));
    for (let i = 1; i <= 8; i++) { await new Promise(r => setTimeout(r, 30)); target.dispatchEvent(new TouchEvent('touchmove', { touches: [mk(top + 15 + i * 25)], bubbles: true, cancelable: true })); }
    target.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [mk(top + 215)], bubbles: true, cancelable: true }));
    await new Promise(r => setTimeout(r, 600));
    return d.open;
  }, sel);
  const stored = () => p.evaluate(() => JSON.parse(localStorage.getItem('cute-planner-v1') || '{}'));

  // 1. type a to-do, swipe away -> saved
  await p.click('#add-fab'); await p.click('[data-addwhat="todo"]');
  await p.fill('#f-title', 'Book eyebrow appointment');
  console.log('todo swiped, still open:', await swipe('#sheet'), '| saved:', ((await stored()).todos || []).map(t => t.title).join(', '), '| toast:', await p.textContent('#toast-msg'));
  // 2. empty new to-do, swipe -> closes, nothing added
  await p.click('#add-fab'); await p.click('[data-addwhat="todo"]');
  console.log('empty todo swiped, still open:', await swipe('#sheet'), '| count:', ((await stored()).todos || []).length);
  // 3. Cancel button does NOT save
  await p.click('#add-fab'); await p.click('[data-addwhat="todo"]');
  await p.fill('#f-title', 'Should not save'); await p.click('#btn-cancel');
  console.log('cancel discards:', !((await stored()).todos || []).some(t => t.title === 'Should not save'));
  // 4. missing title but changed date -> stays open with an error
  await p.click('#add-fab'); await p.click('[data-addwhat="todo"]');
  await p.fill('#f-date', '2026-11-30');
  console.log('no-title swipe stays open:', await swipe('#sheet'), '| error:', await p.textContent('#f-error'));
  await p.click('#btn-cancel');
  // 5. journal: tap outside saves
  await p.click('#today-journal');
  await p.click('.mood-pick label:nth-child(4)'); await p.fill('#journal-text', 'Lovely day');
  await p.mouse.click(200, 20); await p.waitForTimeout(300);
  const j = (await stored()).journal || {};
  console.log('journal tap-outside saved:', JSON.stringify(j['2026-11-27'] && { mood: j['2026-11-27'].mood, text: j['2026-11-27'].text }), '| open:', await p.$eval('#journal-sheet', e => e.open));
  // 6. edit existing to-do via swipe
  await p.click('.tab[data-view="todos"]');
  await p.click('#todo-list li .item-main');
  await p.fill('#f-title', 'Book eyebrow appointment (Sat)');
  await swipe('#sheet');
  console.log('edit saved:', ((await stored()).todos || [])[0].title);
  // 7. swipe a sheet with nothing changed -> no "Saved" toast spam
  await p.click('#todo-list li .item-main'); await p.waitForTimeout(2100);
  const before = await p.textContent('#toast-msg');
  await swipe('#sheet');
  console.log('unchanged edit just closes (no new toast):', (await p.$eval('#toast', e => e.classList.contains('show'))) === false);
  // 8. meal quick pick + swipe saves
  await p.click('#emblems [data-go="meals"]').catch(async () => { await p.click('.tab[data-view="today"]'); await p.click('#emblems [data-go="meals"]'); });
  await p.click('.meal-row >> nth=4'); await p.fill('#meal-text', 'Nachos'); await swipe('#meal-sheet');
  console.log('meal saved:', JSON.stringify((await stored()).meals));
  console.log('errors', errs); await b.close();
})();
