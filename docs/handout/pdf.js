const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + __dirname + '/handout.html'); await p.evaluate(() => document.fonts.ready);
  // Report anything that spills out of its page
  console.log(await p.evaluate(() => [...document.querySelectorAll('.page')].map((s, i) => { const r = s.getBoundingClientRect(), f = s.querySelector('footer'), m = s.querySelector('main');
    return [i + 1, s.scrollHeight - s.clientHeight, m ? m.scrollHeight - m.clientHeight : 0, f ? Math.round(r.bottom - f.getBoundingClientRect().bottom) : 0].join(' ') }).join('\n')));
  await p.pdf({ path: __dirname + '/Aprodac-Homework-process.pdf', preferCSSPageSize: true, printBackground: true });
  await p.goto('file://' + __dirname + '/questions.html'); await p.evaluate(() => document.fonts.ready);
  console.log('questions', await p.evaluate(() => { const s = document.querySelector('.page'); return s.scrollHeight - s.clientHeight }));
  await p.pdf({ path: __dirname + '/My-questions-private.pdf', preferCSSPageSize: true, printBackground: true });
  await b.close();
})();
