const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.evaluate(() => localStorage.setItem('cute-planner-v1', JSON.stringify({ profile: { toured: true } })));
  await p.reload();
  // simulate a finger: start at (x, y0), move by steps to y1, lift
  const swipe = (sel, fromTopOffset, distance, ms) => p.evaluate(async ({ sel, fromTopOffset, distance, ms }) => {
    const d = document.querySelector(sel);
    const top = d.getBoundingClientRect().top;
    const target = document.elementFromPoint(200, top + fromTopOffset) || d;
    const mk = (y) => new Touch({ identifier: 1, target, clientX: 200, clientY: y });
    const y0 = top + fromTopOffset;
    target.dispatchEvent(new TouchEvent('touchstart', { touches: [mk(y0)], bubbles: true, cancelable: true }));
    const steps = 8;
    for (let i = 1; i <= steps; i++) {
      await new Promise(r => setTimeout(r, ms / steps));
      target.dispatchEvent(new TouchEvent('touchmove', { touches: [mk(y0 + distance * i / steps)], bubbles: true, cancelable: true }));
    }
    target.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [mk(y0 + distance)], bubbles: true, cancelable: true }));
    await new Promise(r => setTimeout(r, 300));
    return d.open;
  }, { sel, fromTopOffset, distance, ms });

  await p.click('#add-fab');
  console.log('add sheet: short drag (40px slow) stays open:', await swipe('#add-sheet', 20, 40, 400));
  console.log('add sheet: long swipe down closes:', !(await swipe('#add-sheet', 20, 200, 300)));
  await p.click('#add-fab'); await p.click('[data-addwhat="todo"]');
  console.log('to-do sheet: quick flick closes:', !(await swipe('#sheet', 15, 70, 60)));
  await p.click('#add-fab'); await p.click('[data-addwhat="todo"]');
  console.log('swipe UP keeps open:', await swipe('#sheet', 15, -150, 200));
  await p.click('#btn-cancel');
  // scrolled-down sheet: dragging from the middle should scroll, not close
  await p.click('#open-settings');
  await p.evaluate(() => { document.getElementById('settings-sheet').scrollTop = 400; });
  console.log('scrolled settings, drag in middle stays open:', await swipe('#settings-sheet', 400, 200, 300));
  console.log('scrolled settings, drag from handle closes:', !(await swipe('#settings-sheet', 15, 200, 300)));
  // reopen works and isn't stuck off-screen
  await p.click('#add-fab');
  await p.waitForTimeout(500);
  console.log('reopened in place:', await p.evaluate(() => getComputedStyle(document.getElementById('add-sheet')).transform), await p.isVisible('[data-addwhat="todo"]'));
  console.log('errors', errs); await b.close();
})();
