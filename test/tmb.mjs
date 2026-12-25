// PW=... node test/tmb.mjs /private/fixture.tmb expectedTitles expectedProgress expectedEvents
import { serve, chromium, fresh, eq } from './harness.mjs';
const server = await serve('test-dist/pwa', 4145), browser = await chromium.launch();
try {
  const p = await fresh(browser, 'http://localhost:4145/');
  await p.evaluate(async () => navigator.serviceWorker.ready);
  await p.reload(); await p.waitForSelector('body.ready'); await p.context().setOffline(true);
  const load = async file => {
    await p.evaluate(() => { document.querySelector('#file').value = ''; });
    await p.setInputFiles('#file', file);
    await p.waitForSelector('.sheet:not([aria-label="Reading Tachimanga"])', {timeout:30000});
    console.log(await p.textContent('.sheet[open] h2'),p.errs);
  };
  await load({ name:'broken.tmb', mimeType:'application/octet-stream',buffer: Buffer.from('bad') });
  await p.click('.sheet [aria-label=Close]');
  const snapshot = () => p.evaluate(async () => {
    const { titles,events } = (await __t.buildBackup()).data;
    return [titles.length, titles.filter(t => t.progress.chapter !== null).length,events.length,events.filter(e=>e.mode==='live').length,titles.filter(t=>t.mergedIds.includes(t.id)).length];
  });
  eq(await snapshot(), [0,0,0,0,0]);
  for (let i=0;i<2;i++) {
    await load(process.argv[2]);
    await p.waitForSelector('[data-apply]');
    console.log(await p.textContent('.sheet[open] p'));
    await p.click('[data-apply]');
    await p.waitForSelector('#toast >> text=Import finished',{timeout:20000});
    await p.reload(); await p.waitForSelector('body.ready');
    const snap = await snapshot();console.log(snap);
    eq(await p.evaluate(() => __t.ledger().xp), 0);
    eq(snap,process.argv.slice(3).map(Number).concat(0,0));
  }
  await load(process.argv[2]);
  await p.uncheck('[data-all]');
  eq(await p.isDisabled('[data-apply]'), true);
  await p.click('.sheet [aria-label=Close]');
  eq(await snapshot(),process.argv.slice(3).map(Number).concat(0,0));
  eq(p.ext,[]);eq(p.errs,[]);
} finally { await browser.close();server.close(); }
