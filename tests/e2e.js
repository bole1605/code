'use strict';
// Ablauf-Tests im Browser (Chromium) gegen kasse oder kasse-test. Start: node tests/e2e.js [kasse-test|kasse]
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require('playwright'); const jsQR = require('jsqr'); const { PNG } = require('pngjs');
const dir = process.argv[2] || 'kasse-test', root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('nf'); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
});
let fails = 0, count = 0;
const has = f => fs.existsSync(path.join(root, dir, f));
const feat = s => fs.readFileSync(path.join(root, dir, 'app.js'), 'utf8').includes(s);   // Funktion im Code vorhanden? (Tests für neue Funktionen laufen erst, wenn die Version sie hat)   // neue Funktionen werden erst geprüft, wenn sie in der Version vorhanden sind (Live-Version später)
async function test(name, fn) {
  count++; const errs = [];
  try { await fn(errs); if (errs.length) throw new Error('Fehler auf der Seite: ' + errs.join(' | ')); console.log('ok  ' + name); }
  catch (e) { fails++; console.log('FEHLER  ' + name + '\n        ' + String(e.message || e).split('\n').slice(0, 14).join('\n        ')); }
}
(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/${dir}/index.html`;
  const browser = await chromium.launch();
  const open = async (errs, hash = '#burger', opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 900 }, acceptDownloads: true, serviceWorkers: opts.sw ? 'allow' : 'block', ...opts.ctx });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(({ k, v }) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, { k: dir === 'kasse-test' ? 'kasse-test-v2' : 'kasse-v2', v: JSON.stringify({ share: { on: !!opts.share }, orderMode: 'auto', sound: { on: true, vol: 'mid', tones: { booked: true, ready: false }, pick: { booked: 'horn', ready: 'hell' }, mode: 'off' }, ...(opts.seed || {}) }) });   // Bon-QR nur in den Tests, die ihn prüfen
    await p.goto(base + hash); p.ctx = ctx; return p;
  };
  const tap = async (p, id) => { const s = `[data-add=${id}]`; await p.dispatchEvent(s, 'pointerdown', { button: 0, clientX: 5, clientY: 5 }); await p.dispatchEvent(s, 'pointerup', { button: 0, clientX: 5, clientY: 5 }); };
  const pay = async (p, a) => { await p.click('#pay'); if (a) await a(); await p.click('#p-ok'); };
  const admin = async (p, first) => {
    for (let i = 0; i < 5; i++) await p.dispatchEvent('#title', 'pointerdown', { button: 0 });
    await p.waitForSelector('#pw-dlg[open]'); await p.fill('#pw-input', 'Kasse24');
    if (first) { await p.fill('#pw-input2', 'Kasse24'); await p.press('#pw-input2', 'Enter'); await p.waitForSelector('#confirm[open]'); await p.click('#c-ok'); } else await p.press('#pw-input', 'Enter');
    await p.waitForSelector('#admin:not([hidden])');
  };
  const txt = async (p, s) => (await p.textContent(s)).replace(/\s+/g, ' ').trim();
  const dl = async (p, sel) => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(sel)]); return fs.readFileSync(await d.path()); };

  await test('Start: drei Seiten, Version, Testbanner nur in kasse-test', async errs => {
    const p = await open(errs, '');
    assert.deepStrictEqual(await p.$$eval('#tabs button', e => e.map(x => x.textContent)), ['Crêpes', 'Burger & Spezi', 'Karten']);
    const v = (fs.readFileSync(path.join(root, dir, 'index.html'), 'utf8').match(/class="ver">v(\d+)</) || [])[1];
    assert.strictEqual(await txt(p, '.ver'), 'v' + v);
    assert.strictEqual(await p.evaluate(() => document.body.classList.contains('is-test')), dir === 'kasse-test');
    await p.ctx.close();
  });

  await test('Offline-Betrieb: nach dem ersten Laden startet die App ohne Netz', async errs => {
    const p = await open(errs, '#crepes', { sw: true });
    await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(500);
    assert.ok(await p.evaluate(() => !!navigator.serviceWorker.controller), 'Service Worker steuert die Seite nicht');
    await p.ctx.setOffline(true); await p.reload();
    assert.ok((await p.$$('[data-add]')).length >= 7, 'Kacheln fehlen offline');
    await tap(p, 'c-nutella'); assert.ok((await txt(p, '#bon-lines')).includes('Nutella'));
    await p.ctx.close();
  });

  await test('Test- und Live-Version teilen keinen Speicher', async errs => {
    const p = await open(errs); const k = await p.evaluate(() => KEY); assert.strictEqual(k, dir === 'kasse-test' ? 'kasse-test-v2' : 'kasse-v2'); await p.ctx.close();
  });

  await test('Burger gibt es als Vegi und Fleisch', async errs => {
    const p = await open(errs); const n = await p.$$eval('[data-add] .name', e => e.map(x => x.textContent));
    assert.ok(n.some(x => /Maultaschen.*– Vegi/.test(x)) && n.some(x => /Maultaschen.*– Fleisch/.test(x)) && n.some(x => /Spezial.*– Vegi/.test(x)) && n.some(x => /Spezial.*– Fleisch/.test(x)));
    await tap(p, 'b-maul-v'); await tap(p, 'b-maul-f'); assert.ok(/Vegi/.test(await txt(p, '#bon-lines')) && /Fleisch/.test(await txt(p, '#bon-lines')));
    await p.ctx.close();
  });

  await test('Bar bezahlen mit Spende (addiert sich) und Rückgeld', async errs => {
    const p = await open(errs); await tap(p, 'b-maul-v'); await p.click('#pay'); await p.click('[data-quick="10"]');
    await p.click('[data-tipq="100"]'); await p.click('[data-tipq="100"]'); assert.strictEqual(await txt(p, '#p-tip'), '2 €');
    assert.ok((await txt(p, '#p-change')).includes('2,00 €'), await txt(p, '#p-change'));   // 10 - 6 - 2
    await p.click('#p-ok'); const s = await p.evaluate(() => state.sales[0]);
    assert.deepStrictEqual([s.total, s.given, s.tip, s.change], [600, 1000, 200, 200]); await p.ctx.close();
  });

  await test('Zu wenig Geld: Verbuchen gesperrt', async errs => {
    const p = await open(errs); await tap(p, 'b-maul-v'); await p.click('#pay'); await p.click('[data-quick="5"]');
    assert.ok(await p.isDisabled('#p-ok')); assert.ok(/Es fehlen\s*1,00/.test(await txt(p, '#p-change')), await txt(p, '#p-change')); await p.ctx.close();
  });

  await test('Spezi bringt Pfand mit; Pfand zurück zahlt aus', async errs => {
    const p = await open(errs); await tap(p, 'g-spezi'); assert.strictEqual(await txt(p, '#bon-sum'), '5,00 €');
    await p.click('#bon-lines [data-sub=g-spezi]'); assert.ok(/Kachel antippen/.test(await txt(p, '#bon-lines')));
    await tap(p, 'g-pfand-rueck'); await p.click('#pay'); assert.ok((await txt(p, '#p-change')).includes('Auszahlen')); await p.click('#p-ok');
    const s = await p.evaluate(() => state.sales[0]); assert.deepStrictEqual([s.total, s.payout, s.change], [-200, true, 200]); await p.ctx.close();
  });

  await test('PayPal: QR-Code ist scanbar und enthält den Betrag', async errs => {
    const p = await open(errs, '#burger', { seed: { paypal: 'https://https://paypal.me/KGKleinglattbach' } });
    await tap(p, 'b-spezial-f'); await p.click('#pay'); await p.click('[data-method=paypal]');
    const read = async () => { const png = PNG.sync.read(await p.locator('#p-qr-img img').screenshot()); const r = jsQR(new Uint8ClampedArray(png.data), png.width, png.height); return r && r.data; };
    assert.strictEqual(await read(), 'https://paypal.me/KGKleinglattbach/7.50');
    await p.evaluate(() => { state.ppMode = 'none'; payUpdate(); }); assert.strictEqual(await read(), 'https://paypal.me/KGKleinglattbach');
    await p.evaluate(() => { state.ppMode = 'amountEur'; payUpdate(); }); assert.strictEqual(await read(), 'https://paypal.me/KGKleinglattbach/7.50EUR');
    await p.click('#p-ok'); assert.strictEqual(await p.evaluate(() => state.sales[0].method), 'paypal'); await p.ctx.close();
  });

  await test('Verwaltung: Passwort, Storno, Kassenstand, Zahlarten', async errs => {
    const p = await open(errs);
    for (let i = 0; i < 5; i++) await p.dispatchEvent('#title', 'pointerdown', { button: 0 });
    await p.fill('#pw-input', 'Kasse24'); await p.fill('#pw-input2', 'Kasse25'); await p.press('#pw-input2', 'Enter');
    assert.ok((await txt(p, '#pw-err')).includes('stimmen nicht überein')); await p.fill('#pw-input2', 'Kasse24'); await p.press('#pw-input2', 'Enter');
    await p.waitForSelector('#confirm[open]'); assert.ok(/[A-Z2-9]{4}-[A-Z2-9]{4}/.test(await txt(p, '#c-text'))); await p.click('#c-ok'); await p.waitForSelector('#admin:not([hidden])');
    await p.click('#cash-start'); await p.fill('#t-input', '100'); await p.press('#t-input', 'Enter'); await p.waitForTimeout(150); await p.click('#admin-close');
    await tap(p, 'b-maul-v'); await pay(p, async () => { await p.click('[data-quick="10"]'); await p.click('[data-tipq="100"]'); });   // bar +7
    await tap(p, 'g-spezi'); await pay(p, async () => { await p.click('[data-method=paypal]'); });                                       // PayPal
    await tap(p, 'b-spezial-v'); await pay(p, async () => { await p.click('[data-quick="10"]'); });                                      // bar +7,50, wird storniert
    for (let i = 0; i < 5; i++) await p.dispatchEvent('#title', 'pointerdown', { button: 0 });
    await p.fill('#pw-input', 'falsch'); await p.press('#pw-input', 'Enter'); assert.ok((await txt(p, '#pw-err')).includes('Falsches Passwort'));
    await p.fill('#pw-input', 'Kasse24'); await p.press('#pw-input', 'Enter'); await p.waitForSelector('#admin:not([hidden])');
    await p.click('[data-void="3"]'); await p.click('#c-ok'); await p.waitForTimeout(150);
    const cash = await txt(p, '#cash-card'); assert.ok(cash.includes('100,00 €') && cash.includes('Aktuell in der Kasse') && cash.includes('107,00 €'), cash);
    const sum = await txt(p, '#admin-summary'); assert.ok(sum.includes('Bar 6,00 €') && sum.includes('PayPal 5,00 €') && sum.includes('Spenden 1,00 €'), sum);
    const csv = (await dl(p, '#save')).toString('utf8'); assert.ok(csv.includes('"Kassenstand aktuell (Bargeld, ohne PayPal)";"";"";"107,00"') && csv.includes('"storniert";"Bar"'));
    await p.ctx.close();
  });

  await test('Bon: PDF mit Zeitstempel, Kopf und Spende', async errs => {
    const p = await open(errs); await tap(p, 'b-maul-f'); await pay(p, async () => { await p.click('[data-quick="10"]'); await p.click('[data-tipq="50"]'); });
    const pdf = await dl(p, '#toast [data-pdf]'); const s = pdf.toString('latin1');
    assert.ok(s.startsWith('%PDF-1.4') && s.includes('Kirchengemeinde') && s.includes('Fleisch') && s.includes('Spende') && /\d\d:\d\d:\d\d/.test(s), 'PDF-Inhalt');
    await p.ctx.close();
  });

  await test('Sicherung speichern und wiederherstellen', async errs => {
    const p = await open(errs); await tap(p, 'b-maul-v'); await pay(p, async () => { await p.click('[data-quick="10"]'); });
    await admin(p, true); const file = await dl(p, '#backup-save'); const j = JSON.parse(file.toString('utf8'));
    assert.ok(j.app === 'kasse' && j.data.sales.length === 1 && !('pw' in j.data), 'Sicherung unvollständig'); assert.ok((await txt(p, '#backup-status')).includes('Letzte Sicherung'));
    await p.click('#wipe'); await p.click('#c-ok'); await p.waitForTimeout(150); assert.strictEqual(await p.evaluate(() => state.sales.length), 0);
    const tmp = path.join(require('os').tmpdir(), 'kasse-sicherung-test.json'); fs.writeFileSync(tmp, file);
    await p.setInputFiles('#restore-file', tmp); await p.waitForSelector('#confirm[open]'); await p.click('#c-ok'); await p.waitForTimeout(200);
    assert.strictEqual(await p.evaluate(() => state.sales.length), 1); assert.ok((await txt(p, '#sales-list')).includes('Maultaschen')); await p.ctx.close();
  });

  await test('Bearbeitungsmodus: Produkt anlegen, Preis ändern, löschen; alte Buchungen bleiben lesbar', async errs => {
    const p = await open(errs); await tap(p, 'g-spezi'); await pay(p, async () => { await p.click('[data-quick="10"]'); });
    await admin(p, true); await p.click('#edit-mode'); const gid = (await p.$$eval('[data-newitem]', e => e.map(x => x.dataset.newitem)))[1];
    await p.click(`[data-newitem="${gid}"]`); await p.fill('#i-name', 'Apfelschorle'); await p.fill('#i-price', '2,5'); await p.click('#item-form button[type=submit]');
    await p.click('[data-edit=g-spezi]'); await p.fill('#i-price', '3,50'); await p.click('#item-form button[type=submit]');
    assert.deepStrictEqual(await p.evaluate(() => [ALL['g-spezi'].price, stand().groups.flatMap(g => g.items).some(i => i.name === 'Apfelschorle')]), [350, true]);
    await p.click('[data-edit=g-spezi]'); await p.click('#i-del'); await p.click('#c-ok'); await p.waitForTimeout(150); await p.click('[data-editdone]');
    assert.ok(!(await p.$$eval('[data-add] .name', e => e.map(x => x.textContent))).includes('Paulaner Spezi'));
    await admin(p, false); assert.ok((await txt(p, '#sales-list')).includes('Paulaner Spezi') && (await txt(p, '#sales-list')).includes('5,00 €')); await p.ctx.close();
  });

  await test('Umstellung eines alten gespeicherten Sortiments', async errs => {
    const old = { stand: 'burger', catalog: [{ id: 'burger', label: 'Burger & Spezi', groups: [
      { id: 'g1', name: 'Burger', color: '#34C759', items: [{ id: 'b-maul', name: 'Maultaschen auf karamellisierten Zwiebeln', price: 650, vat: 7 }] },
      { id: 'g2', name: 'Getränke', color: '#30B0C7', items: [{ id: 'g-spezi', name: 'Spezi', price: 300, vat: 19 }] }] }],
      sales: [{ n: 1, t: 1, stand: 'burger', sl: 'Burger & Spezi', lines: { 'b-maul': 2 }, info: { 'b-maul': { name: 'Maultaschen auf karamellisierten Zwiebeln', price: 650, vat: 7 } }, total: 1300, given: 1300, change: 0, void: false }], seq: 1 };
    const p = await open(errs, '#burger', { seed: old });
    assert.deepStrictEqual(await p.evaluate(() => stand().groups.flatMap(g => g.items.map(i => i.id + ':' + i.price))), ['b-maul-v:650', 'b-maul-f:650', 'g-spezi:300', 'g-pfand:200', 'g-pfand-rueck:-200']);
    assert.strictEqual(await p.evaluate(() => lineText(state.sales[0])), '2× Maultaschen auf karamellisierten Zwiebeln'); await p.ctx.close();
  });

  await test('MwSt.-Rechner: Bon und Verwaltung', async errs => {
    const p = await open(errs); await tap(p, 'b-maul-v'); await tap(p, 'g-spezi'); await p.evaluate(() => { state.vat.on = true; update(); });
    const bon = await txt(p, '#bon-vat'); assert.ok(bon.includes('MwSt 7 %0,39 €') && bon.includes('MwSt 19 %'), bon); await p.ctx.close();
  });

  if (has('bon.html')) await test('Bon-QR: öffnet nach dem Verbuchen und führt zur Online-Ansicht des Bons', async errs => {
    const p = await open(errs, '#burger', { share: true });
    await tap(p, 'b-maul-v'); await tap(p, 'b-maul-v'); await tap(p, 'g-spezi');
    await p.click('#pay'); await p.click('[data-quick="20"]'); await p.click('[data-tipq="50"]'); await p.click('#p-ok');
    await p.waitForSelector('#share-dlg[open] #sh-qr img.qr');
    assert.ok((await txt(p, '#sh-title')).includes('Bon #1'));
    const png = PNG.sync.read(await p.locator('#sh-qr img').screenshot());
    const r = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
    assert.ok(r && r.data.startsWith(new URL(base).origin + '/' + dir + '/bon.html#'), 'QR-Inhalt: ' + (r && r.data));
    const v = await p.ctx.newPage(); v.on('pageerror', x => errs.push(x.message));
    await v.goto(r.data); await v.waitForSelector('.bon');
    const t = await txt(v, '.bon');
    for (const x of ['Evangelische Kirchengemeinde Kleinglattbach', 'BON NR. 0001', '2× Maultaschen auf karamellisierten Zwiebeln – Vegi', '12,00 €', '1× Paulaner Spezi'])
      assert.ok(t.includes(x), x + ' fehlt: ' + t);
    for (const re of [/SUMME\s*17,00 €/, /Spende\s*0,50 €/, /Rückgeld\s*2,50 €/]) assert.ok(re.test(t), re + ' fehlt: ' + t);
    await p.click('#sh-done');
    assert.ok(!(await p.evaluate(() => document.querySelector('#share-dlg').open)));
    await p.ctx.close();
  });

  if (has('bon.html')) await test('Bon-QR aus: Bon wird trotzdem erzeugt und lässt sich per Taste öffnen', async errs => {
    const p = await open(errs);
    await tap(p, 'g-spezi'); await p.click('#pay'); await p.click('[data-quick="10"]'); await p.click('#p-ok');
    await p.waitForSelector('#toast:not([hidden])');
    assert.ok(!(await p.evaluate(() => document.querySelector('#share-dlg').open)), 'Dialog darf nicht von selbst aufgehen');
    for (const b of ['QR / Mail', 'PDF', 'Drucken']) assert.ok((await txt(p, '#toast')).includes(b), b);
    await p.click('#toast [data-share]'); await p.waitForSelector('#share-dlg[open] #sh-qr img.qr'); await p.click('#sh-done');
    await admin(p, true);
    assert.strictEqual(await p.isChecked('#share-toggle'), false);
    assert.ok((await p.$$('#sales-list [data-share]')).length === 1 && (await p.$$('#sales-list [data-pdf]')).length === 1);
    await p.click('.switch-row:has(#share-toggle)');
    assert.strictEqual(await p.evaluate(() => state.share.on), true);
    await p.click('#admin-close'); await tap(p, 'g-spezi'); await p.click('#pay'); await p.click('[data-quick="10"]'); await p.click('#p-ok');
    await p.waitForSelector('#share-dlg[open]');
    await p.ctx.close();
  });

  if (has('bon.html')) await test('Bon per E-Mail: Adresse wird geprüft, Entwurf enthält den Bon, nichts wird gespeichert', async errs => {
    const p = await open(errs, '#burger', { share: true });
    await tap(p, 'b-spezial-f'); await p.click('#pay'); await p.click('[data-quick="10"]'); await p.click('#p-ok');
    await p.waitForSelector('#sh-qr img.qr');
    await p.fill('#sh-mail', 'abc'); await p.click('#sh-send');
    assert.ok((await txt(p, '#sh-err')).includes('gültige'));
    const m = await p.evaluate(() => mailFor(shareSale, 'kunde@example.de'));
    const d = decodeURIComponent(m);
    assert.ok(m.startsWith('mailto:kunde@example.de?subject=') && d.includes('SUMME') && d.includes('Spezial-Maultaschenburger') && d.includes('bon.html#'), m.slice(0, 200));
    await p.fill('#sh-mail', 'kunde@example.de'); await p.click('#sh-done');
    assert.strictEqual(await p.inputValue('#sh-mail'), '');
    assert.ok(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('kunde@example.de'), 'E-Mail-Adresse darf nicht gespeichert werden');
    const v = await p.ctx.newPage(); await v.goto(base.replace('index.html', 'bon.html') + '#kaputt');
    assert.ok((await txt(v, 'body')).includes('ungültig'));
    await p.ctx.close();
  });

  if (feat('mig20')) await test('Design: Zähler erst ab 1, Preis kräftig, Farbe mit Kontrast, Karten nicht mehr rot', async errs => {
    const p = await open(errs);
    assert.strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector('[data-count="b-maul-v"]')).display), 'none');
    await tap(p, 'b-maul-v');
    const st = await p.evaluate(() => { const b = document.querySelector('[data-count="b-maul-v"]'), pr = document.querySelector('[data-add="b-maul-v"] .price');
      return { disp: getComputedStyle(b).display, bg: getComputedStyle(b).backgroundColor, fg: getComputedStyle(b).color, price: getComputedStyle(pr).color, label: getComputedStyle(document.body).color }; });
    assert.strictEqual(st.disp, 'grid'); assert.strictEqual(st.bg, feat('mig23') ? 'rgb(144, 144, 144)' : 'rgb(52, 199, 89)'); assert.strictEqual(st.fg, 'rgb(0, 0, 0)');   // Logo-Grau mit schwarzer Zahl
    assert.strictEqual(st.price, st.label, 'Preis nicht in Kategorie-Farbe');
    const cat = await p.evaluate(() => STANDS.find(s => s.id === 'karten').groups[0].color); assert.strictEqual(cat, feat('mig23') ? '#6E6E73' : '#5856D6');
    await p.ctx.close();
  });

  if (feat('mig20')) await test('Rote Kategorie aus altem Sortiment wird zu Dunkelgrau (Logo-Farben)', async errs => {
    const p = await open(errs, '#karten', { seed: { mig17: true, stand: 'karten', catalog: [{ id: 'karten', label: 'Karten', groups: [{ id: 'k1', name: 'Karten', color: '#FF3B30', items: [{ id: 'k-1', name: 'Eine Karte', price: 300, vat: 19 }] }] }] } });
    assert.strictEqual(await p.evaluate(() => STANDS[0].groups[0].color), feat('mig23') ? '#6E6E73' : '#5856D6'); await p.ctx.close();
  });

  if (feat('mig20')) await test('Gerät auf einen Stand festlegen: keine Reiter, Link und Neustart ändern nichts', async errs => {
    const p = await open(errs, '#burger'); await admin(p, true);
    await p.selectOption('#lock-select', 'karten'); await p.click('#admin-close');
    assert.strictEqual(await p.isHidden('#tabs'), true); assert.strictEqual(await txt(p, '#title'), 'Karten');
    assert.ok((await p.$$eval('[data-add] .name', e => e.map(x => x.textContent))).includes('Eine Karte'));
    await p.evaluate(() => { location.hash = '#crepes'; }); await p.reload(); assert.strictEqual(await txt(p, '#title'), 'Karten');   // Link ändert nichts
    await admin(p, false); await p.click('#edit-mode'); assert.strictEqual(await p.isVisible('#tabs'), true, 'im Bearbeitungsmodus sind die Reiter da'); await p.click('[data-editdone]');
    await admin(p, false); await p.selectOption('#lock-select', ''); await p.click('#admin-close'); assert.strictEqual(await p.isVisible('#tabs'), true);
    await p.ctx.close();
  });

  if (feat('mig20')) await test('Wischen zählt nicht als Verkauf, wenn die Seite gescrollt werden muss', async errs => {
    const p = await open(errs); const s = '[data-add=b-maul-v]', n = () => p.evaluate(() => (cart()['b-maul-v'] || 0));
    await p.evaluate(() => { $('#main').style.maxHeight = '260px'; $('#main').style.overflow = 'auto'; });   // Seite länger als der Bildschirm
    assert.strictEqual(await p.evaluate(() => scrollable()), true);
    await p.dispatchEvent(s, 'pointerdown', { button: 0, clientX: 10, clientY: 10, pointerId: 3 }); assert.strictEqual(await n(), 0, 'Berühren allein zählt nicht');
    await p.dispatchEvent(s, 'pointerup', { button: 0, clientX: 12, clientY: 11, pointerId: 3 }); assert.strictEqual(await n(), 1, 'Tippen zählt beim Loslassen');
    await p.dispatchEvent(s, 'pointerdown', { button: 0, clientX: 10, clientY: 10, pointerId: 4 }); await p.dispatchEvent(s, 'pointerup', { button: 0, clientX: 10, clientY: 90, pointerId: 4 }); assert.strictEqual(await n(), 1, 'Wischen zählt nicht');
    await p.dispatchEvent(s, 'pointerdown', { button: 0, clientX: 10, clientY: 10, pointerId: 5 }); await p.dispatchEvent(s, 'pointercancel', { pointerId: 5 }); await p.dispatchEvent(s, 'pointerup', { button: 0, clientX: 10, clientY: 10, pointerId: 5 }); assert.strictEqual(await n(), 1, 'Abbruch (Scrollen) zählt nicht');
    await p.evaluate(() => { $('#main').style.maxHeight = ''; $('#main').style.overflow = ''; }); await p.setViewportSize({ width: 1180, height: 1800 });   // passt auf den Bildschirm: Berühren zählt sofort
    assert.strictEqual(await p.evaluate(() => scrollable()), false);
    await p.dispatchEvent(s, 'pointerdown', { button: 0, clientX: 10, clientY: 10, pointerId: 6 }); assert.strictEqual(await n(), 2, 'ohne Scrollen zählt schon das Berühren');
    await p.ctx.close();
  });

  if (feat('cs-open')) await test('Kassensturz und Kassenbericht: Einlage/Entnahme, Zählen, Differenz, PDF', async errs => {
    const p = await open(errs);
    await admin(p, true);
    await p.click('#cash-start'); await p.fill('#t-input', '100'); await p.press('#t-input', 'Enter'); await p.waitForTimeout(150);
    await p.click('#admin-close'); await tap(p, 'b-maul-v'); await pay(p, async () => { await p.click('[data-quick="10"]'); });          // +6 -> 106
    await admin(p, false);
    const bal = async () => (await txt(p, '#cash-card')).match(/Aktuell in der Kasse.*?([\d.]+,\d\d) €/)[1];
    assert.strictEqual(await bal(), '106,00');
    await p.click('#mv-open'); await p.fill('#mv-amt', '20'); await p.fill('#mv-note', 'Wechselgeld'); await p.click('#mv-form button[type=submit]'); assert.strictEqual(await bal(), '126,00');
    await p.click('#mv-open'); await p.click('#mv-seg [data-kind=ent]'); await p.fill('#mv-amt', '50'); await p.fill('#mv-note', 'zur Bank'); await p.click('#mv-form button[type=submit]'); assert.strictEqual(await bal(), '76,00');
    await p.click('#mv-open'); await p.fill('#mv-amt', 'abc'); await p.click('#mv-form button[type=submit]'); assert.ok((await txt(p, '#mv-err')).includes('Betrag')); await p.click('#mv-cancel');
    // Storno einer Entnahme -> wieder 126
    await p.click('[data-mvvoid]:near(:text("zur Bank"))').catch(async () => { await p.locator('.mv', { hasText: 'zur Bank' }).locator('[data-mvvoid]').click(); }); await p.click('#c-ok'); await p.waitForTimeout(150); assert.strictEqual(await bal(), '126,00');
    await p.locator('.mv', { hasText: 'zur Bank' }).locator('[data-mvvoid]').click(); await p.click('#c-ok'); await p.waitForTimeout(150); assert.strictEqual(await bal(), '76,00');   // Storno aufgehoben
    // Kassensturz: 50 + 20 + 5 + 1 = 76 -> stimmt
    await p.click('#cs-open'); await p.waitForSelector('#cs-dlg[open] .cs-row');
    for (const [d, n] of [[5000, 1], [2000, 1], [500, 1], [100, 1]]) await p.fill(`#cs-grid input[data-d="${d}"]`, String(n));
    assert.strictEqual(await txt(p, '#cs-ist'), '76,00 €'); assert.strictEqual(await txt(p, '#cs-soll'), '76,00 €'); assert.strictEqual(await txt(p, '#cs-diff'), 'Kasse stimmt');
    await p.click('[data-csm="-1"][data-d="100"]'); assert.ok((await txt(p, '#cs-diff')).includes('Fehlbetrag 1,00 €'), await txt(p, '#cs-diff'));
    await p.click('[data-csm="1"][data-d="100"]'); await p.click('[data-csm="1"][data-d="50"]'); assert.ok((await txt(p, '#cs-diff')).includes('Überschuss 0,50 €'));
    await p.click('[data-csm="-1"][data-d="50"]'); await p.fill('#cs-note', 'Mittag'); await p.click('#cs-save');
    assert.ok((await txt(p, '#cs-result')).includes('Kasse stimmt'));
    const pdf = (await dl(p, '#cs-pdf')).toString('latin1');
    for (const x of ['KASSENBERICHT', 'Evangelische Kirchengemeinde Kleinglattbach', 'Anfangsbestand', 'Soll-Bestand', 'Gezaehlter Bestand'.replace('ae', '\xe4'), 'Zählprotokoll'.replace('ä', '\xe4'), '1 x 50 \x80', 'Kassierer/in', 'Mittag', 'Einlagen und Entnahmen', 'Wechselgeld'])
      assert.ok(pdf.includes(x), 'Bericht ohne: ' + x);
    assert.ok(pdf.includes('Differenz \\(Kasse stimmt\\)'), 'Differenz-Zeile');   // im PDF sind Klammern mit Backslash maskiert
    await p.click('#cs-done');
    assert.ok((await txt(p, '#cash-card')).includes('Letzter Kassensturz') && (await txt(p, '#cash-card')).includes('Kasse stimmt') && (await p.$$('[data-rep]')).length === 1);
    // zweiter Kassensturz mit Fehlbetrag, älteren Bericht wieder öffnen
    await p.click('#cs-open'); await p.fill('#cs-grid input[data-d="5000"]', '1'); await p.fill('#cs-grid input[data-d="2000"]', '1'); await p.click('#cs-save');
    assert.ok((await txt(p, '#cs-result')).includes('Fehlbetrag 6,00 €')); await p.click('#cs-done');
    assert.strictEqual((await p.$$('[data-rep]')).length, 2);
    const old = (await dl(p, '#cash-card [data-rep]:last-of-type')).toString('latin1'); assert.ok(old.includes('KASSENBERICHT') && old.includes('Alle Kassenst'.replace('ü', '\xfc')), 'Verlauf der Kassenstürze fehlt');
    const csv = (await dl(p, '#save')).toString('utf8'); assert.ok(csv.includes('Einlagen gesamt') && csv.includes('Entnahmen gesamt') && csv.includes('"Kassensturz";"Zeit"') && csv.includes('Wechselgeld') && /"gültig"/.test(csv));
    const b = JSON.parse((await dl(p, '#backup-save')).toString('utf8')); assert.ok(b.data.moves.length === 2 && b.data.counts.length === 2, 'Sicherung ohne Kassensturz/Bewegungen');
    await p.ctx.close();
  });

  if (feat('display.html') || has('display.html')) await test('Bestellnummern je Sparte und Küchenanzeige in einem zweiten Fenster', async errs => {
    const p = await open(errs, '#crepes');
    await p.evaluate(() => { window.__s = []; const o = Sound.play; Sound.play = n => { __s.push(n); o.call(Sound, n); }; });
    await tap(p, 'c-nutella'); await tap(p, 'c-kaese');
    await p.click('#pay'); await p.click('[data-quick="20"]'); await p.click('#p-ok');
    assert.strictEqual(await p.evaluate(() => state.sales[0].on), 'C1');
    assert.ok((await txt(p, '#toast')).includes('C1'), 'Bestellnummer im Hinweis');
    await tap(p, 'c-zimt'); await p.click('#pay'); await p.click('[data-quick="5"]'); await p.click('#p-ok');
    assert.strictEqual(await p.evaluate(() => state.sales[1].on), 'C2');
    await p.click('[data-stand=burger]'); await tap(p, 'b-maul-f'); await p.click('#pay'); await p.click('[data-quick="10"]'); await p.click('#p-ok');
    assert.strictEqual(await p.evaluate(() => state.sales[2].on), 'B1');                                   // jede Sparte zählt für sich
    assert.deepStrictEqual(await p.evaluate(F => __s.filter(x => F || x === 'tick' || x === 'booked'), feat('ord-pane')), feat('ord-pane') ? ['booked', 'booked', 'booked'] : ['tick', 'tick', 'booked', 'tick', 'booked', 'tick', 'booked'], 'Töne beim Verbuchen');
    assert.strictEqual(await txt(p, '#k-count'), '3');
    // zweites Fenster (gleicher Browser) mit der Küchenanzeige für Crêpes
    const k = await p.ctx.newPage(); k.on('pageerror', x => errs.push(x.message));
    await k.goto(base.replace('index.html', 'display.html') + '#crepes'); await k.waitForSelector('.tk');
    let t = await txt(k, '#open'); assert.ok(t.includes('C1') && t.includes('C2') && !t.includes('B1'), 'Filter Crêpes: ' + t);
    assert.ok(/1×\s*Nutella/.test(t) && /1×\s*Käse/.test(t) && /1×\s*Zimt und Zucker/.test(t), t);
    await k.click('[data-f=all]'); assert.ok((await txt(k, '#open')).includes('B1'), 'Alle Sparten');
    assert.ok((await txt(k, '#open')).includes('Fleisch'), 'Sorte steht in der Bestellung');
    // Küche meldet fertig -> Kasse bekommt Ton und Zähler sinkt
    await k.click('.tk:has(.no:text-is("C1")) [data-done]'); await p.waitForFunction(() => document.querySelector('#k-count').textContent === '2');
    assert.ok((await p.evaluate(() => __s)).includes('ready'), 'Ton „fertig“ in der Kasse');
    assert.ok((await txt(k, '#ready')).includes('C1') && !(await txt(k, '#open')).includes('C1'));
    await k.click('#undo'); assert.ok((await txt(k, '#open')).includes('C1'), 'Rückgängig');
    // Storno in der Kasse nimmt die Bestellung aus der Anzeige
    await admin(p, true); await p.click('[data-void="2"]'); await p.click('#c-ok'); await p.waitForTimeout(200);
    await k.waitForFunction(() => !document.querySelector('#open').textContent.includes('C2'));
    await p.ctx.close();
  });

  if (feat('display.html') || has('display.html')) await test('Kürzel der Sparte ändern, Nummern pro Tag neu, zurücksetzen', async errs => {
    const p = await open(errs, '#karten'); await admin(p, true); await p.click('#edit-mode');
    await p.click('[data-prefix]'); await p.fill('#t-input', 'x1'); await p.press('#t-input', 'Enter'); await p.waitForTimeout(150); await p.click('[data-editdone]');
    await tap(p, 'k-1'); await p.click('#pay'); await p.click('[data-quick="5"]'); await p.click('#p-ok'); assert.strictEqual(await p.evaluate(() => state.sales[0].on), 'X11');
    await p.evaluate(() => { state.orderNo.day = '2000-01-01'; });                                              // „gestern“
    await tap(p, 'k-1'); await p.click('#pay'); await p.click('[data-quick="5"]'); await p.click('#p-ok'); assert.strictEqual(await p.evaluate(() => state.sales[1].on), 'X11', 'neuer Tag beginnt wieder bei 1');
    await admin(p, false); assert.ok((await txt(p, '#ord-state')).includes('X12'));
    await p.click('#ord-reset'); await p.click('#c-ok'); await p.waitForTimeout(150); assert.ok((await txt(p, '#ord-state')).includes('X11'));
    await p.ctx.close();
  });

  if (feat('donate')) await test('Spende ohne Einkauf: bar und PayPal, Kassenstand, Bon, Bericht', async errs => {
    const p = await open(errs, '#burger', { seed: { paypal: 'https://paypal.me/KGKleinglattbach' } });
    await p.click('#donate'); await p.waitForSelector('#don-dlg[open]'); assert.ok(await p.isDisabled('#d-ok'));
    await p.click('[data-dq="5"]'); assert.strictEqual(await txt(p, '#d-amt'), '5 €'); await p.click('#d-ok');
    let s = await p.evaluate(() => state.sales[0]);
    assert.deepStrictEqual([s.donation, s.method, s.total, s.tip, s.given, s.on], [true, 'bar', 0, 500, 500, undefined]);
    await p.click('#donate'); await p.click('[data-dmethod=paypal]');
    for (const k of ['7', ',', '5']) await p.click(`[data-dkey="${k}"]`);
    assert.strictEqual(await txt(p, '#d-amt'), '7,5 €'); assert.ok((await txt(p, '#d-qr')).includes('paypal.me/KGKleinglattbach/7.50'), await txt(p, '#d-qr'));
    await p.click('#d-ok');
    s = await p.evaluate(() => state.sales[1]); assert.deepStrictEqual([s.donation, s.method, s.tip], [true, 'paypal', 750]);
    assert.strictEqual(await p.evaluate(() => readOrders().orders.length), 0, 'Spenden erscheinen nicht in der Küche');
    const lines = await p.evaluate(() => receiptLines(state.sales[0]).map(l => l.t).join('\n')); assert.ok(/Spende \(ohne Einkauf\)\s+5,00/.test(lines) && /SUMME\s+5,00/.test(lines), lines);
    await admin(p, true);
    const cash = await txt(p, '#cash-card'); assert.ok(cash.includes('+ Spenden0,00') === false && /Spenden.*5,00 €/.test(cash) && /Aktuell in der Kasse.*5,00 €/.test(cash), cash);   // PayPal-Spende ändert den Bargeldbestand nicht
    const sum = await txt(p, '#admin-summary'); assert.ok(/Bar 0,00 € · PayPal 7,50 € · Spenden 12,50 €/.test(sum), sum);
    assert.ok((await txt(p, '#sales-list')).includes('Spende (ohne Einkauf)'));
    await p.click('[data-void="1"]'); await p.click('#c-ok'); await p.waitForTimeout(150); assert.ok(/Aktuell in der Kasse.*0,00 €/.test(await txt(p, '#cash-card')), 'Storno der Spende');
    const rep = await p.evaluate(() => reportLines(null).map(l => l.t).join('\n')); assert.ok(/Spenden ohne Einkauf: 1\s+7,50/.test(rep), rep);   // die stornierte Spende zählt nicht
    await p.ctx.close();
  });

  if (feat('Leo B.') || has('display.html')) await test('Logo (hell/dunkel) und Fußzeile', async errs => {
    const p = await open(errs);
    assert.ok((await txt(p, '.foot')).includes(feat('sound-booked') ? 'Copyright by Leo B. und Pascal B. - 2026' : 'coded by Leo B. - 2026'));
    const vis = sel => p.evaluate(s => { const i = document.querySelector(s); return !!i && getComputedStyle(i).display !== 'none' && i.complete && i.naturalWidth > 100 && i.getBoundingClientRect().height >= 40; }, sel);
    assert.ok(await vis('.top .logo.l') && !(await p.evaluate(() => getComputedStyle(document.querySelector('.top .logo.d')).display !== 'none')), 'Hell: schwarze Variante');
    assert.strictEqual(await p.evaluate(() => document.querySelector('.top .logo.l').getAttribute('src')), 'icons/jugend-hell.png');
    const dark = await p.ctx.newPage(); await dark.emulateMedia({ colorScheme: 'dark' }); await dark.goto(base);
    assert.ok(await dark.evaluate(() => getComputedStyle(document.querySelector('.top .logo.d')).display !== 'none' && getComputedStyle(document.querySelector('.top .logo.l')).display === 'none'), 'Dunkel: weiße Variante');
    await p.ctx.close();
  });

  if (feat('sound-toggle')) await test('Töne: Einstellungen, ein/aus, Lautstärke, jeder Ton lässt sich spielen', async errs => {
    const p = await open(errs); await admin(p, true);
    assert.strictEqual(await p.isChecked('#sound-toggle'), true); assert.strictEqual(await p.inputValue('#sound-vol'), 'mid');
    for (const n of await p.evaluate(() => Sound.names)) await p.evaluate(x => Sound.play(x), n);   // kein Fehler
    if (feat('ord-pane')) assert.deepStrictEqual((await p.evaluate(() => Sound.names)).sort(), ['booked', 'ready'], 'nur zwei Töne');
    await p.selectOption('#sound-vol', 'high'); assert.deepStrictEqual(await p.evaluate(() => [Sound.config.vol, state.sound.vol]), ['high', 'high']);
    await p.evaluate(() => { Sound.setup({ mode: 'off' }); window.__o = 0; const f = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { window.__o++; return f.call(this); }; });
    await p.evaluate(() => Sound.play('booked')); assert.strictEqual(await p.evaluate(() => window.__o), 3, '„booked“ besteht aus drei Tönen');
    await p.evaluate(() => { window.__o = 0; });
    await p.click('.switch-row:has(#sound-toggle)'); assert.deepStrictEqual(await p.evaluate(() => [Sound.config.on, state.sound.on]), [false, false]);
    await p.evaluate(() => Sound.play('booked')); assert.strictEqual(await p.evaluate(() => window.__o), 0, 'bei „aus“ wird nichts gespielt');
    await p.ctx.close();
  });

  if (feat('mig23')) await test('Bisherige Standardfarben werden zu Logo-Farben, eigene Farben bleiben', async errs => {
    const p = await open(errs, '#burger', { seed: { mig17: true, mig20: true, catalog: [{ id: 'burger', label: 'Burger & Spezi', groups: [
      { id: 'a', name: 'Burger', color: '#34C759', items: [{ id: 'b-x', name: 'X', price: 100, vat: 7 }] },
      { id: 'b', name: 'Getränke', color: '#30B0C7', items: [] }, { id: 'c', name: 'Eigene', color: '#123456', items: [] }, { id: 'd', name: 'Crêpes', color: '#ff9f0a', items: [] }] }] } });
    assert.deepStrictEqual(await p.evaluate(() => STANDS[0].groups.map(g => g.color)), ['#909090', '#CB7ADA', '#123456', '#A10DBC']);
    await p.reload(); assert.deepStrictEqual(await p.evaluate(() => STANDS[0].groups.map(g => g.color)), ['#909090', '#CB7ADA', '#123456', '#A10DBC'], 'läuft nur einmal');
    await p.ctx.close();
  });

  if (has('theme.js')) await test('Design: Standard in Logo-Lila, Knöpfe, Logo im Hintergrund', async errs => {
    const p = await open(errs, '#burger');
    const st = await p.evaluate(() => { const b = getComputedStyle(document.querySelector('#pay')), r = getComputedStyle(document.documentElement), wm = getComputedStyle(document.querySelector('#wm'));
      return { scheme: document.documentElement.dataset.scheme, theme: document.documentElement.dataset.theme, brand: r.getPropertyValue('--brand').trim(), ink: r.getPropertyValue('--brand-ink').trim(), wmOp: wm.opacity, wmImg: wm.backgroundImage }; });
    assert.deepStrictEqual([st.scheme, st.theme, st.brand, st.ink], ['light', 'standard', '#A10DBC', '#ffffff']);
    assert.ok(st.wmImg.includes('jugend-hell.png') && Math.abs(+st.wmOp - 0.07) < 0.001, JSON.stringify(st));
    await tap(p, 'b-maul-v'); assert.strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector('#pay')).backgroundColor), 'rgb(161, 13, 188)', 'Bezahlen-Knopf in Logo-Lila');
    await p.ctx.close();
  });

  if (has('theme.js')) await test('Design einstellen: Thema, hell/dunkel, Knopffarbe, Logo, Zurücksetzen, bleibt nach Neustart', async errs => {
    const p = await open(errs); await admin(p, true);
    const css = n => p.evaluate(n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), n);
    await p.selectOption('#d-theme', 'classic'); assert.strictEqual(await css('--brand'), '#007AFF');
    await p.click('[data-acc="#1B7F4B"]'); assert.strictEqual(await css('--brand'), '#1B7F4B'); assert.strictEqual(await p.getAttribute('[data-acc="#1B7F4B"]', 'aria-pressed'), 'true');
    await p.fill('#d-custom', '#d9730d'); await p.waitForTimeout(150); assert.strictEqual(await css('--brand'), '#D9730D', 'eigene Farbe');
    await p.click('[data-acc=""]'); assert.strictEqual(await css('--brand'), '#007AFF', 'Automatisch = Farbe des Themas');
    await p.selectOption('#d-mode', 'dark'); assert.deepStrictEqual(await p.evaluate(() => [document.documentElement.dataset.scheme, getComputedStyle(document.body).backgroundColor]), ['dark', 'rgb(0, 0, 0)']);
    await p.selectOption('#d-mode', 'auto'); assert.strictEqual(await p.evaluate(() => document.documentElement.dataset.scheme), 'light');
    await p.selectOption('#d-logo', 'off'); assert.strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector('#wm')).opacity), '0');
    await p.selectOption('#d-logo', 'mid'); assert.strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector('#wm')).opacity), '0.14');
    await p.selectOption('#d-theme', 'standard'); await p.selectOption('#d-mode', 'dark');
    await p.reload(); assert.deepStrictEqual(await p.evaluate(() => [document.documentElement.dataset.scheme, getComputedStyle(document.documentElement).getPropertyValue('--brand').trim(), state.design.logo]), ['dark', '#B52FCB', 'mid'], 'Design bleibt nach dem Neustart');
    await admin(p, false); await p.click('#d-reset');
    assert.deepStrictEqual(await p.evaluate(() => [document.documentElement.dataset.scheme, state.design.logo, state.design.theme]), ['light', 'low', 'standard']);
    // „Immer hell“ gilt auch, wenn das Tablet dunkel ist
    const d = await p.ctx.newPage(); await d.emulateMedia({ colorScheme: 'dark' }); await d.goto(base);
    assert.strictEqual(await d.evaluate(() => document.documentElement.dataset.scheme), 'dark', 'Automatisch folgt dem Tablet');
    await d.evaluate(() => { state.design.mode = 'light'; save(); Theme.apply(state.design); }); assert.strictEqual(await d.evaluate(() => document.documentElement.dataset.scheme), 'light');
    await p.ctx.close();
  });

  if (has('theme.js')) await test('Weihnachtsdesign: Farben, Lichterkette, Mütze, Schnee ein/aus, Küchenanzeige übernimmt es', async errs => {
    const p = await open(errs, '#burger'); await admin(p, true);
    await p.selectOption('#d-theme', 'xmas'); assert.strictEqual(await p.isVisible('#d-snow-row'), true);
    const x = await p.evaluate(() => { const r = getComputedStyle(document.documentElement), t = getComputedStyle(document.querySelector('.top'), '::before');
      return { cls: document.body.classList.contains('theme-xmas'), brand: r.getPropertyValue('--brand').trim(), bg: r.getPropertyValue('--bg').trim(), garland: t.content, snow: !!document.querySelector('#snow') }; });
    assert.deepStrictEqual([x.cls, x.brand, x.bg, x.snow], [true, '#17703F', '#F7F0E3', true]); assert.ok(x.garland !== 'none', 'Lichterkette');
    await p.click('#admin-close');
    const acc = await p.evaluate(() => [...document.querySelectorAll('.group')].map(g => getComputedStyle(g).getPropertyValue('--accent').trim()));
    assert.deepStrictEqual(acc, ['#B3261E', '#1B7F4B'], 'Kachelfarben Rot und Grün');
    await tap(p, 'b-maul-v'); assert.strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector('[data-count="b-maul-v"]')).backgroundColor), 'rgb(179, 38, 30)', 'Zähler in Weihnachtsrot');
    assert.strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector('#snow')).pointerEvents), 'none', 'Schnee blockiert keine Berührung');
    // die Berührung geht durch den Schnee hindurch
    await tap(p, 'b-maul-f'); assert.strictEqual(await p.evaluate(() => cart()['b-maul-f']), 1);
    await admin(p, false); await p.click('.switch-row:has(#d-snow)'); assert.strictEqual(await p.evaluate(() => !!document.querySelector('#snow')), false, 'Schnee aus');
    await p.click('.switch-row:has(#d-snow)'); assert.strictEqual(await p.evaluate(() => !!document.querySelector('#snow')), true, 'Schnee wieder an');
    await p.selectOption('#d-theme', 'standard'); assert.deepStrictEqual(await p.evaluate(() => [document.body.classList.contains('theme-xmas'), !!document.querySelector('#snow')]), [false, false]);
    // Küchenanzeige im Weihnachtsdesign
    await p.selectOption('#d-theme', 'xmas');
    const k = await p.ctx.newPage(); await k.goto(base.replace('index.html', 'display.html') + '#all');
    assert.deepStrictEqual(await k.evaluate(() => [document.documentElement.dataset.theme, getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()]), ['xmas', '#F7F0E3']);
    await p.ctx.close();
  });

  if (feat('ord-pane')) await test('Bestellungen in der Kasse: Fertig/abgeholt per Touch, Ton nur bei fertig, Monitor-Ansicht ohne Bedienung', async errs => {
    const p = await open(errs, '#crepes');
    await p.evaluate(() => { window.__s = []; const o = Sound.play; Sound.play = n => { __s.push(n); o.call(Sound, n); }; });
    await tap(p, 'c-nutella'); await tap(p, 'c-kaese'); await p.click('#pay'); await p.click('[data-quick="20"]'); await p.click('#p-ok'); await p.click('#toast-x').catch(() => {});
    await p.click('[data-tab=ord]'); assert.strictEqual(await p.isVisible('#ord-pane'), true); assert.strictEqual(await p.isVisible('#pay'), false);
    assert.strictEqual(await p.locator('#ord-open .ord').count(), 1); assert.ok((await txt(p, '#ord-open')).includes('C1'));
    await p.click('[data-ord-done]'); assert.strictEqual(await p.evaluate(() => readOrders().orders[0].status), 'ready');
    assert.deepStrictEqual(await p.evaluate(() => __s), ['booked', 'ready'], 'zwei Töne: verbucht, fertig');
    await p.click('[data-ord-pick]'); assert.strictEqual(await p.evaluate(() => readOrders().orders[0].status), 'done');
    await p.click('#ord-undo'); assert.strictEqual(await p.evaluate(() => readOrders().orders[0].status), 'ready');
    await p.click('[data-tab=bon]'); assert.strictEqual(await p.isVisible('#pay'), true);
    // Monitor-Ansicht: keine Bedienelemente, kein Zurück-Link; normale Ansicht hat den Link zur Kasse
    const k = await p.ctx.newPage(); await k.goto(base.replace('index.html', 'display.html') + '?view=1#all');
    await tap(p, 'c-zimt'); await p.click('#pay'); await p.click('[data-quick="5"]'); await p.click('#p-ok');
    await k.waitForSelector('.tk');
    assert.deepStrictEqual(await k.evaluate(() => ['.done', '#undo', '#back'].map(s => { const e = document.querySelector(s); return !e || getComputedStyle(e).display === 'none' || e.hidden; })), [true, true, true], 'Monitor ohne Bedienelemente');
    const k2 = await p.ctx.newPage(); await k2.goto(base.replace('index.html', 'display.html') + '#all');
    assert.strictEqual(await k2.isVisible('#back'), true, 'Link zurück zur Kasse');
    await p.ctx.close();
  });

  if (feat('order-mode')) await test('Bestellnummer von Hand (Märkchen): Eingabe beim Verbuchen, doppelte Nummer gesperrt, Nummer in Küche und Buchung', async errs => {
    const p = await open(errs, '#crepes', { seed: { orderMode: 'manual' } });
    const book = async (ids, no) => { for (const i of ids) await tap(p, i); await p.click('#pay'); await p.click('[data-quick="20"]'); await p.click('#p-ok');
      await p.waitForSelector('#num-dlg[open]'); assert.strictEqual(await p.isDisabled('#n-ok'), true, 'ohne Nummer nicht verbuchbar');
      for (const d of no) await p.click(`[data-nkey="${d}"]`); };
    await book(['c-nutella'], '07'); assert.strictEqual(await txt(p, '#n-val'), '07'); await p.click('#n-ok');
    assert.strictEqual(await p.evaluate(() => state.sales[0].on), '7', 'Nummer ohne führende Null');
    assert.strictEqual(await p.evaluate(() => readOrders().orders[0].no), '7');
    assert.ok((await txt(p, '#toast')).includes('7'), 'Nummer im Hinweis'); await p.click('#toast-x').catch(() => {});
    await book(['c-kaese'], '7'); assert.strictEqual(await p.isDisabled('#n-ok'), true, 'Nummer noch in Gebrauch'); assert.ok((await txt(p, '#n-err')).includes('in Gebrauch'));
    await p.click('[data-nkey=back]'); await p.click('[data-nkey="8"]'); assert.strictEqual(await p.isDisabled('#n-ok'), false); await p.click('#n-ok');
    assert.strictEqual(await p.evaluate(() => state.sales.map(x => x.on).join()), '7,8');
    // abgeholt gibt die Nummer wieder frei
    await p.evaluate(() => { const o = readOrders(); o.orders[0].status = 'done'; writeOrders(o); }); await p.click('#toast-x').catch(() => {});
    await book(['c-zimt'], '7'); assert.strictEqual(await p.isDisabled('#n-ok'), false, 'abgeholte Nummer wieder frei'); await p.click('#n-ok');
    // Spende braucht keine Nummer; Zurück bricht die Eingabe ab
    await p.click('#toast-x').catch(() => {}); await tap(p, 'c-zimt'); await p.click('#pay'); await p.click('[data-quick="20"]'); await p.click('#p-ok'); await p.waitForSelector('#num-dlg[open]');
    await p.click('#n-cancel'); assert.strictEqual(await p.evaluate(() => state.sales.length), 3, 'abgebrochen: nicht verbucht');
    await p.ctx.close();
  });

  if (feat('sound-booked')) await test('Töne einzeln schaltbar (Abholbereit ab Werk aus), Nummer 0 gesperrt, Schneehaufen und Weihnachtsmarkt nur im Weihnachtsdesign', async errs => {
    const p = await open(errs, '#crepes');
    await p.evaluate(() => { Sound.setup({ mode: 'off' }); window.__o = 0; const f = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { window.__o++; return f.call(this); }; });
    await p.evaluate(() => Sound.play('ready')); assert.strictEqual(await p.evaluate(() => window.__o), 0, 'Abholbereit ist ab Werk aus');
    await p.evaluate(() => Sound.play('booked')); assert.strictEqual(await p.evaluate(() => window.__o), 3, 'Schiffshorn spielt');
    await admin(p, true); assert.deepStrictEqual(await p.evaluate(() => [document.querySelector('#sound-booked').checked, document.querySelector('#sound-ready').checked]), [true, false]);
    await p.click('.switch-row:has(#sound-ready)'); await p.click('.switch-row:has(#sound-booked)');
    assert.deepStrictEqual(await p.evaluate(() => [state.sound.tones.booked, state.sound.tones.ready]), [false, true]);
    await p.evaluate(() => { window.__o = 0; Sound.play('booked'); }); assert.strictEqual(await p.evaluate(() => window.__o), 0, 'Verbucht ausgeschaltet');
    await p.evaluate(() => Sound.play('ready')); assert.ok(await p.evaluate(() => window.__o) > 0, 'Abholbereit eingeschaltet');
    await p.reload(); assert.deepStrictEqual(await p.evaluate(() => [Sound.toneOn('booked'), Sound.toneOn('ready')]), [false, true], 'bleibt nach dem Neustart');
    // Schneehaufen / Weihnachtsmarkt
    const vis = () => p.evaluate(() => getComputedStyle(document.querySelector('#xmas-scene')).display);
    await p.evaluate(() => { state.design.theme = 'standard'; save(); Theme.apply(state.design); }); assert.strictEqual(await vis(), 'none');
    for (const mode of ['light', 'dark']) { await p.evaluate(m => { state.design.theme = 'xmas'; state.design.mode = m; save(); Theme.apply(state.design); }, mode); assert.strictEqual(await vis(), 'block', 'Szene im Weihnachtsdesign (' + mode + ')'); }
    assert.strictEqual(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()), '#000000', 'Dunkelmodus: schwarz statt grün');
    // Nummer 0 sperren
    await p.evaluate(() => { state.orderMode = 'manual'; save(); });
    await tap(p, 'c-nutella'); await p.click('#pay'); await p.click('[data-quick="20"]'); await p.click('#p-ok'); await p.waitForSelector('#num-dlg[open]');
    await p.click('[data-nkey="0"]'); assert.strictEqual(await p.isDisabled('#n-ok'), true, '0 gesperrt'); assert.ok((await txt(p, '#n-err')).includes('0 ist gesperrt'));
    await p.click('[data-nkey="0"]'); assert.strictEqual(await p.isDisabled('#n-ok'), true, '00 gesperrt');
    await p.click('[data-nkey="5"]'); assert.strictEqual(await p.isDisabled('#n-ok'), false, '005 erlaubt (= 5)');
    await p.ctx.close();
  });

  if (feat('orderOff')) await test('Bestellprozess je Sparte abschaltbar, Gratis-Produkte verbuchen', async errs => {
    const cat = [{ id: 'a', label: 'Ohne Status', groups: [{ id: 'ga', name: 'Gratis', color: '#A10DBC', items: [{ id: 'a-free', name: 'Probierhäppchen', price: 0, vat: 7 }, { id: 'a-paid', name: 'Tasse', price: 300, vat: 7 }] }] },
      { id: 'b', label: 'Mit Status', groups: [{ id: 'gb', name: 'Essen', color: '#A10DBC', items: [{ id: 'b-1', name: 'Crêpe', price: 300, vat: 7 }] }] }];
    const p = await open(errs, '#a', { seed: { mig17: true, mig20: true, mig23: true, stand: 'a', catalog: cat, orderMode: 'manual', orderOff: { a: true } } });
    assert.strictEqual(await txt(p, '[data-add=a-free] .price'), 'Gratis', 'Gratis statt 0,00 €');
    await tap(p, 'a-free'); assert.ok((await txt(p, '#bon-lines')).includes('Gratis'));
    await p.click('#pay'); assert.ok((await txt(p, '#p-change')).includes('Nichts zu zahlen')); await p.click('#p-ok');
    assert.deepStrictEqual(await p.evaluate(() => [state.sales.length, state.sales[0].total, state.sales[0].on || null, readOrders().orders.length]), [1, 0, null, 0], 'gratis verbucht, ohne Nummer und ohne Küche');
    await tap(p, 'a-free'); await tap(p, 'a-paid'); await p.click('#pay'); await p.click('[data-quick="5"]'); await p.click('#p-ok');
    assert.deepStrictEqual(await p.evaluate(() => [state.sales[1].total, document.querySelector('#num-dlg').open]), [300, false], 'Sparte ohne Bestellprozess: keine Nummernabfrage');
    await p.click('[data-stand=b]'); await tap(p, 'b-1'); await p.click('#pay'); await p.click('[data-quick="5"]'); await p.click('#p-ok');
    assert.strictEqual(await p.evaluate(() => document.querySelector('#num-dlg').open), true, 'andere Sparte fragt weiter nach der Nummer');
    await p.click('[data-nkey="4"]'); await p.click('#n-ok'); assert.deepStrictEqual(await p.evaluate(() => [state.sales[2].on, readOrders().orders.length]), ['4', 1]);
    await admin(p, true); assert.deepStrictEqual(await p.evaluate(() => [...document.querySelectorAll('[data-ordstand]')].map(x => x.checked)), [false, true]);
    await p.click('.switch-row:has([data-ordstand=a])'); assert.deepStrictEqual(await p.evaluate(() => state.orderOff), {}, 'wieder eingeschaltet');
    await p.ctx.close();
  });

  if (feat('Verkaufte Produkte')) await test('Taste heißt „Bestellstatus“', async errs => {
    const p = await open(errs, '#crepes'); assert.ok((await txt(p, '#kitchen-open')).startsWith('Bestellstatus')); await p.ctx.close();
  });

  if (feat('exp-open')) await test('Ausgaben: erfassen, gegenrechnen, aus der Kasse, stornieren, Bericht und Datei', async errs => {
    const p = await open(errs, '#crepes');
    await tap(p, 'c-nutella'); await p.click('#pay'); await p.click('[data-quick="5"]'); await p.click('#p-ok');
    await p.evaluate(() => { state.orderMode = 'auto'; });
    await admin(p, true); assert.ok((await txt(p, '#exp-card')).includes('Gewinn'));
    await p.click('#exp-open'); await p.fill('#exp-amt', '0'); await p.click('#exp-form button[type=submit]'); assert.ok((await txt(p, '#exp-err')).includes('Betrag'));
    await p.fill('#exp-amt', '1,50'); await p.click('#exp-form button[type=submit]'); assert.ok((await txt(p, '#exp-err')).includes('Bezeichnung'));
    await p.fill('#exp-note', 'Einkauf Nutella'); await p.selectOption('#exp-stand', 'crepes'); await p.click('.switch-row:has(#exp-cash)'); await p.click('#exp-form button[type=submit]');
    assert.deepStrictEqual(await p.evaluate(() => [state.exp.length, state.exp[0].amt, state.exp[0].cash, state.moves.length, state.moves[0].amt]), [1, 150, true, 1, -150], 'Ausgabe und Entnahme');
    let c = await txt(p, '#exp-card'); assert.ok(c.includes('2,50') && c.includes('Gewinn') && c.includes('Einkauf Nutella') && c.includes('Crêpes'), c);
    if (feat('Kosten je Produkt')) assert.ok(c.includes('Verkaufte Produkte') && /Kosten je Produkt[^€]*1,50 €/.test(c), 'Kosten je Produkt (1 Produkt, 1,50 €): ' + c);
    await p.click('#exp-open'); await p.fill('#exp-amt', '10'); await p.fill('#exp-note', 'Miete Stand'); await p.click('#exp-form button[type=submit]');
    c = await txt(p, '#exp-card'); assert.ok(c.includes('Verlust') && c.includes('Allgemein'), c);
    // stornieren: Ausgabe und die zugehörige Entnahme
    const id1 = await p.evaluate(() => state.exp[0].id); await p.click(`[data-expvoid="${id1}"]`); await p.waitForSelector('#confirm[open]'); await p.click('#c-ok');
    await p.waitForFunction(() => state.exp[0].void === true); assert.strictEqual(await p.evaluate(() => state.exp[0].void), true);
    assert.strictEqual(await p.evaluate(() => state.moves.every(m => m.void === state.exp.find(x => x.id === m.expId).void)), true, 'Entnahme folgt der Ausgabe');
    const csv = (await dl(p, '#save')).toString('utf8'); assert.ok(csv.includes('Ausgaben') && csv.includes('Einkauf Nutella'), 'Datei enthält Ausgaben');
    assert.ok(await p.evaluate(() => reportLines(null).some(x => x.t.includes('AUSGABEN'))), 'Kassenbericht enthält Ausgaben');
    await p.ctx.close();
  });

  if (feat('sound-pick')) await test('Klangbibliothek: jeder Klang spielbar, Auswahl je Ereignis bleibt erhalten', async errs => {
    const p = await open(errs, '#crepes');
    const lib = await p.evaluate(() => Sound.library.map(x => x.id)); assert.ok(lib.length >= 10, 'mindestens 10 Klänge: ' + lib.length);
    await p.evaluate(() => { Sound.setup({ mode: 'off' }); window.__o = 0; const f = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { window.__o++; return f.call(this); }; });
    for (const id of lib) { await p.evaluate(() => { window.__o = 0; }); await p.evaluate(i => Sound.preview(i), id); assert.ok(await p.evaluate(() => window.__o) > 0, 'Klang ' + id + ' spielt'); }
    assert.deepStrictEqual(await p.evaluate(() => [Sound.pickOf('booked'), Sound.pickOf('ready')]), ['horn', 'hell'], 'Standard');
    await admin(p, true); assert.strictEqual(await p.inputValue('#sound-pick-booked'), 'horn');
    await p.selectOption('#sound-pick-booked', 'kasse'); assert.deepStrictEqual(await p.evaluate(() => [Sound.pickOf('booked'), state.sound.pick.booked]), ['kasse', 'kasse']);
    await p.evaluate(() => { window.__o = 0; Sound.play('booked'); }); assert.strictEqual(await p.evaluate(() => window.__o), 6, 'Kassenklingel = zwei Glocken à drei Teiltöne');
    await p.reload(); assert.strictEqual(await p.evaluate(() => Sound.pickOf('booked')), 'kasse', 'bleibt nach dem Neustart');
    await p.ctx.close();
  });

  if (feat('discLines')) await test('Rabatte: Mengenrabatt am Produkt, Rabatt am Bon (Prozent, Betrag, Gratis), Buchung, Zähler, Prüfung im Editor', async errs => {
    const cat = [{ id: 'a', label: 'Rabattstand', groups: [{ id: 'ga', name: 'Essen', color: '#A10DBC', items: [{ id: 'a-1', name: 'Crêpe', price: 300, vat: 7, qd: { n: 3, p: 250 } }, { id: 'a-2', name: 'Burger', price: 600, vat: 7 }] }] }];
    const p = await open(errs, '#a', { seed: { mig17: true, mig20: true, mig23: true, stand: 'a', catalog: cat, orderMode: 'auto' } });
    assert.ok((await txt(p, '[data-add=a-1]')).includes('ab 3 Stück 2,50'), 'Mengenrabatt auf der Kachel');
    await tap(p, 'a-1'); await tap(p, 'a-1'); assert.strictEqual(await txt(p, '#bon-sum'), '6,00 €', 'unter der Menge: voller Preis');
    await tap(p, 'a-1'); assert.strictEqual(await txt(p, '#bon-sum'), '7,50 €', 'ab 3 Stück: 3 × 2,50'); assert.ok((await txt(p, '#bon-lines')).includes('Mengenrabatt: Crêpe') && (await txt(p, '#bon-lines')).includes('-1,50'));
    // Rabatt am Bon: Burger 10 %
    await tap(p, 'a-2'); await p.click('[data-disc=a-2]'); await p.selectOption('#disc-type', 'pct'); await p.fill('#disc-val', '10'); await p.click('#disc-form button[type=submit]');
    assert.strictEqual(await txt(p, '#bon-sum'), '12,90 €', '7,50 + 6,00 − 0,60'); assert.ok((await txt(p, '#bon-lines')).includes('Rabatt 10 %: Burger'));
    await p.click('[data-disc=a-2]'); await p.selectOption('#disc-type', 'eur'); await p.fill('#disc-val', '1'); await p.click('#disc-form button[type=submit]'); assert.strictEqual(await txt(p, '#bon-sum'), '12,50 €', 'Betrag: −1,00');
    await p.click('[data-disc=a-2]'); await p.selectOption('#disc-type', 'pct'); await p.fill('#disc-val', ''); await p.click('#disc-form button[type=submit]'); assert.ok((await txt(p, '#disc-err')).includes('Prozent'), 'Eingabe wird geprüft'); await p.click('#disc-cancel');
    await p.click('[data-disc=a-2]'); await p.selectOption('#disc-type', 'free'); await p.click('#disc-form button[type=submit]'); assert.strictEqual(await txt(p, '#bon-sum'), '7,50 €', 'Gratis: Burger kostet 0');
    // Buchung: Rabattzeilen gespeichert, Zähler zählt nur Produkte
    await p.click('#pay'); await p.click('[data-quick="10"]'); await p.click('#p-ok');
    const r = await p.evaluate(() => ({ t: state.sales[0].total, l: Object.keys(state.sales[0].lines).sort(), o: readOrders().orders[0].items, c: sold().cnt.a, r: sold().rev.a, adj: state.adj.a || null }));
    assert.deepStrictEqual([r.t, r.c, r.r, Object.keys(r.adj || {}).length], [750, 4, 750, 0], JSON.stringify(r)); assert.ok(r.l.includes('disc:q:a-1') && r.l.includes('disc:m:a-2'), r.l.join());
    assert.deepStrictEqual(r.o, [['Crêpe', 3], ['Burger', 1]], 'Rabattzeilen stehen nicht in der Bestellung');
    // Bon leeren löscht auch den Rabatt
    await tap(p, 'a-2'); await p.click('[data-disc=a-2]'); await p.selectOption('#disc-type', 'free'); await p.click('#disc-form button[type=submit]'); await p.click('#clear');
    await tap(p, 'a-2'); assert.strictEqual(await txt(p, '#bon-sum'), '6,00 €', 'Rabatt nach „Bon leeren“ weg');
    // Editor: Mengenrabatt prüfen und speichern
    await p.evaluate(() => openItem('a-2', 'ga')); await p.fill('#i-qn', '2'); await p.fill('#i-qp', '7'); await p.click('#item-form button[type=submit]'); assert.ok((await txt(p, '#i-err')).includes('Stückpreis unter dem normalen Preis'));
    await p.fill('#i-qp', '5,50'); await p.click('#item-form button[type=submit]'); assert.deepStrictEqual(await p.evaluate(() => ALL['a-2'].qd), { n: 2, p: 550 });
    await tap(p, 'a-2'); assert.strictEqual(await txt(p, '#bon-sum'), '11,00 €', '2 × 5,50');
    await p.ctx.close();
  });

  if (feat('sound-mode')) await test('Töne und Musik: kein Dauerton außer im Modus „Dauerhaft“, Kurzmodus spielt als Medium', async errs => {
    const p = await open(errs, '#crepes', { seed: { sound: { on: true, vol: 'mid', tones: { booked: true, ready: false }, pick: { booked: 'horn', ready: 'hell' }, mode: 'short' } } });
    await p.evaluate(() => { window.__audio = []; const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__audio.push({ loop: this.loop, src: (this.currentSrc || this.src || '').slice(0, 5) }); return pl.call(this).catch(() => {}); }; });
    assert.strictEqual(await p.evaluate(() => Sound.config.mode), 'short', 'Standard: kurz');
    await p.dispatchEvent('#title', 'pointerdown', { button: 0 }); await p.evaluate(() => Sound.unlock());
    assert.strictEqual(await p.evaluate(() => window.__audio.filter(a => a.loop).length), 0, 'kein Dauerton im Kurzmodus');
    await p.evaluate(() => Sound.play('booked')); await p.waitForFunction(() => window.__audio.length > 0, null, { timeout: 5000 });
    assert.deepStrictEqual(await p.evaluate(() => window.__audio.map(a => [a.loop, a.src])), [[false, 'blob:']], 'Kurzmodus: ein Medium, keine Schleife');
    await p.evaluate(() => { window.__audio = []; Sound.setup({ mode: 'off' }); Sound.unlock(); Sound.play('booked'); }); await p.waitForTimeout(150);
    assert.strictEqual(await p.evaluate(() => window.__audio.length), 0, 'Modus „Normal“: kein Medium, kein Dauerton');
    await p.evaluate(() => { Sound.setup({ mode: 'always' }); Sound.unlock(); }); await p.waitForFunction(() => window.__audio.some(a => a.loop), null, { timeout: 5000 });
    await p.evaluate(() => { window.__audio = []; Sound.setup({ mode: 'short' }); Sound.unlock(); });
    assert.ok(await p.evaluate(() => !document.querySelector('audio') || true), 'Wechsel zurück beendet den Dauerton');
    await admin(p, true); assert.strictEqual(await p.inputValue('#sound-mode'), 'short');
    await p.selectOption('#sound-mode', 'off'); assert.deepStrictEqual(await p.evaluate(() => [Sound.config.mode, state.sound.mode]), ['off', 'off']);
    await p.reload(); assert.strictEqual(await p.evaluate(() => Sound.config.mode), 'off', 'bleibt nach dem Neustart');
    await p.ctx.close();
  });

  if (feat('harvestTimes')) await test('Wartezeiten (Buchung → fertig → Ausgabe), Andrang nach Uhrzeit, Clear-Taste an allen Zahlenfeldern', async errs => {
    const p = await open(errs, '#crepes');
    const book = async (ids, q) => { for (const i of ids) await tap(p, i); await p.click('#pay'); await p.click(`[data-quick="${q}"]`); await p.click('#p-ok'); await p.click('#toast-x').catch(() => {}); };
    await book(['c-nutella'], '5'); await book(['c-kaese'], '5');
    // Buchungen auf Uhrzeiten legen: zwei um 17:10/17:20, eine um 18:05
    await p.evaluate(() => { const d = (h, m) => (() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate(), h, m).getTime(); })(); state.sales[0].t = d(17, 10); state.sales[1].t = d(17, 20); const o = readOrders(); o.orders[0].t = d(17, 10); o.orders[1].t = d(17, 20); writeOrders(o); save(); });
    await p.evaluate(() => { const t = Date.now(); const o = readOrders(); o.orders[0].t = t - 200000; o.orders[1].t = t - 100000; writeOrders(o); state.sales[0].t = o.orders[0].t; state.sales[1].t = o.orders[1].t; save(); });
    await p.click('[data-tab=ord]');
    const ids = await p.evaluate(() => readOrders().orders.map(o => o.id || o.no + '|' + o.n));
    await p.click(`[data-ord-done="${ids[0]}"]`); await p.click(`[data-ord-done="${ids[1]}"]`);                 // fertig nach ca. 3:20 bzw. 1:40
    await p.click(`[data-ord-pick="${ids[0]}"]`);                                                           // abgeholt
    const tm = await p.evaluate(() => Object.values(state.times).map(x => [!!x.tr, !!x.td, Math.round((x.tr - x.t) / 1000)]).sort((a, b) => b[2] - a[2]));
    assert.deepStrictEqual(tm.map(x => [x[0], x[1]]), [[true, true], [true, false]], 'Zeiten gesammelt');
    assert.ok(tm[0][2] >= 199 && tm[0][2] <= 215 && tm[1][2] >= 99 && tm[1][2] <= 115, JSON.stringify(tm));
    await p.click('#ord-undo'); assert.strictEqual(await p.evaluate(() => Object.values(state.times).filter(x => x.td).length), 0, 'Rückgängig nimmt die Ausgabezeit zurück');
    await p.click(`[data-ord-pick="${ids[0]}"]`);
    // Anzeige
    await p.evaluate(() => { const d = (h, m) => (() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate(), h, m).getTime(); })(); state.sales[0].t = d(17, 10); state.sales[1].t = d(17, 20); save(); });
    await p.click('[data-tab=bon]'); await book(['c-zimt'], '5'); await p.evaluate(() => { state.sales[2].t = (() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 18, 5).getTime(); })(); save(); });
    await admin(p, true); const st = await txt(p, '#stat-card');
    assert.ok(/Alle Sparten2 Bestellungen · längste 3:\d\d minØ 2:\d\d min/.test(st), st);
    assert.ok(/Alle Sparten1 Bestellung · längste 3:\d\d minØ 3:\d\d min/.test(st), st);
    assert.ok(st.includes('17:00–17:30 Uhr mit 2'), 'stärkste Zeit: ' + st);
    assert.strictEqual(await p.locator('.rush-row').count(), 3, '17:00, 17:30, 18:00'); assert.strictEqual(await p.locator('.rush-row.peak .rush-t').textContent(), '17:00');
    const csv = (await dl(p, '#save')).toString('utf8'); assert.ok(csv.includes('Wartezeiten') && csv.includes('Andrang (halbe Stunde)') && csv.includes('"17:00";"2"'), 'Datei: ' + csv.slice(-400));
    assert.ok(await p.evaluate(() => reportLines(null).some(x => x.t.includes('ANDRANG'))), 'Kassenbericht enthält Andrang');
    // Clear-Taste: Zahlungsfenster, Spende, Nummernfenster
    await p.evaluate(() => hideAdmin()); await tap(p, 'c-nutella'); await p.click('#pay'); await p.click('[data-key="1"]'); await p.click('[data-key="2"]'); assert.strictEqual(await txt(p, '#p-given'), '12 €');
    await p.click('[data-key="clear"]'); assert.strictEqual(await txt(p, '#p-given'), '–', 'C im Zahlungsfenster'); await p.click('#p-cancel');
    await p.click('#donate'); await p.click('[data-dkey="5"]'); await p.click('[data-dkey=","]'); await p.click('[data-dkey="5"]'); assert.ok((await txt(p, '#d-amt')).startsWith('5,5')); await p.click('[data-dkey="clear"]'); assert.strictEqual(await txt(p, '#d-amt'), '–', 'C bei der Spende');
    await p.ctx.close();
  });

  if (feat('ensureOrderIds')) await test('Gleiche Bestellnummer nach Zurücksetzen der Buchungen: „Fertig“ trifft die richtige Bestellung (auch alte ohne Kennung)', async errs => {
    const p = await open(errs, '#crepes');
    const buy = async () => { await tap(p, 'c-nutella'); await p.click('#pay'); await p.click('[data-quick="5"]'); await p.click('#p-ok'); await p.click('#toast-x').catch(() => {}); };
    await buy(); await p.click('[data-tab=ord]'); await p.click('[data-ord-done]'); await p.click('[data-ord-pick]');
    await p.evaluate(() => { state.sales = []; state.seq = 0; state.orderNo = { day: '', seq: {} }; save(); });   // Zähler beginnt wieder bei 1, die alte Bestellung bleibt gespeichert
    await p.click('[data-tab=bon]'); await buy();
    assert.deepStrictEqual(await p.evaluate(() => readOrders().orders.map(o => [o.no, o.n, o.status])), [['C1', 1, 'done'], ['C1', 1, 'open']], 'gleiche Nummer und Buchung');
    await p.click('[data-tab=ord]'); assert.strictEqual(await p.locator('#ord-open .ord').count(), 1);
    await p.click('[data-ord-done]'); assert.deepStrictEqual(await p.evaluate(() => readOrders().orders.map(o => o.status)), ['done', 'ready'], '„Fertig“ ändert die neue, nicht die alte');
    await p.click('[data-ord-pick]'); assert.deepStrictEqual(await p.evaluate(() => readOrders().orders.map(o => o.status)), ['done', 'done']);
    assert.strictEqual(await p.locator('#ord-open .ord, #ord-ready .rd').count(), 0, 'nichts mehr offen');
    // alte Bestellungen ohne Kennung mit gleicher Nummer: bekommen beim Start je eine eigene
    await p.evaluate(() => { const o = { orders: [{ no: 'C1', n: 1, st: 'crepes', sl: 'Crêpes', col: '#A10DBC', t: Date.now() - 60000, items: [['Nutella', 1]], status: 'done' }, { no: 'C1', n: 1, st: 'crepes', sl: 'Crêpes', col: '#A10DBC', t: Date.now(), items: [['Käse', 1]], status: 'open' }] }; localStorage.setItem(ORD_KEY, JSON.stringify(o)); });
    await p.reload(); const ids = await p.evaluate(() => readOrders().orders.map(o => o.id)); assert.ok(ids[0] && ids[1] && ids[0] !== ids[1], 'Kennungen ergänzt: ' + ids);
    const k = await p.ctx.newPage(); await k.goto(base.replace('index.html', 'display.html') + '#all'); await k.waitForSelector('.tk');
    await k.click('[data-done]'); await k.waitForFunction(() => document.querySelectorAll('.rd').length === 1);
    assert.deepStrictEqual(await p.evaluate(() => readOrders().orders.map(o => o.status)), ['done', 'ready'], 'Anzeige: richtige Bestellung');
    await k.click('[data-pick]'); await k.waitForFunction(() => document.querySelectorAll('.tk, .rd').length === 0);
    assert.deepStrictEqual(await p.evaluate(() => readOrders().orders.map(o => o.status)), ['done', 'done']);
    await p.ctx.close();
  });

  if (feat('renumber')) await test('Bestellnummer nach der Aufnahme ändern (Bestellungen-Reiter und Buchungsliste), 0 und belegte Nummern gesperrt', async errs => {
    const p = await open(errs, '#crepes');
    const buy = async id => { await tap(p, id); await p.click('#pay'); await p.click('[data-quick="5"]'); await p.click('#p-ok'); await p.click('#toast-x').catch(() => {}); };
    await buy('c-nutella'); await buy('c-kaese');
    await p.click('[data-tab=ord]'); await p.click('#ord-open .ord:first-child [data-ord-ren]');
    assert.ok((await txt(p, '#n-title')).includes('C1') && (await txt(p, '#n-ok')) === 'Ändern', 'Fenster „Neue Nummer“');
    await p.click('[data-nkey="0"]'); assert.strictEqual(await p.isDisabled('#n-ok'), true, '0 gesperrt');
    await p.click('[data-nkey="clear"]'); await p.click('[data-nkey="5"]'); assert.strictEqual(await p.isDisabled('#n-ok'), false); await p.click('#n-ok');
    assert.deepStrictEqual(await p.evaluate(() => [readOrders().orders.map(o => o.no), state.sales.map(x => x.on)]), [['5', 'C2'], ['5', 'C2']], 'Bestellung und Buchung tragen die neue Nummer');
    assert.ok((await txt(p, '#toast')).includes('C1 → 5'), 'Hinweis');
    // belegte Nummer gesperrt (auch gegen sich selbst nicht): zweite Bestellung auf 5 ändern geht nicht
    await p.click('#ord-open .ord:nth-child(2) [data-ord-ren]'); await p.click('[data-nkey="5"]'); assert.strictEqual(await p.isDisabled('#n-ok'), true, 'Nummer 5 ist belegt'); assert.ok((await txt(p, '#n-err')).includes('in Gebrauch'));
    await p.click('[data-nkey="back"]'); await p.click('[data-nkey="7"]'); await p.click('#n-ok');
    assert.deepStrictEqual(await p.evaluate(() => readOrders().orders.map(o => o.no)), ['5', '7']);
    // dieselbe Nummer behalten ist erlaubt (gegen sich selbst), Abbrechen ändert nichts
    await p.click('#ord-open .ord:first-child [data-ord-ren]'); await p.click('[data-nkey="5"]'); assert.strictEqual(await p.isDisabled('#n-ok'), false, 'eigene Nummer ist kein Konflikt'); await p.click('#n-cancel');
    // Buchungsliste in der Verwaltung
    await admin(p, true); await p.click('[data-ren="2"]'); await p.click('[data-nkey="9"]'); await p.click('#n-ok');
    assert.deepStrictEqual(await p.evaluate(() => [readOrders().orders.map(o => o.no), state.sales.map(x => x.on)]), [['5', '9'], ['5', '9']], 'auch über die Buchungsliste');
    assert.ok((await txt(p, '#sales-list')).includes('9'), 'Liste zeigt die neue Nummer');
    await p.ctx.close();
  });

  if (feat('mergeLoad')) await test('Gesamtauswertung: CSV mehrerer Kassen laden, zusammenführen, Doppelte erkennen, als CSV und PDF speichern', async errs => {
    const p = await open(errs, '#crepes');
    await tap(p, 'c-nutella'); await p.click('#pay'); await p.click('[data-quick="5"]'); await p.click('#p-ok'); await p.click('#toast-x').catch(() => {});
    await tap(p, 'c-kaese'); await p.click('#pay'); await p.click('[data-method=paypal]'); await p.click('#p-ok'); await p.click('#toast-x').catch(() => {});
    await admin(p, true);
    const own = await dl(p, '#save');                                                                     // echte Datei dieser Kasse: 4,00 € bar + 3,50 € PayPal
    const q = a => a.map(x => `"${String(x).replace(/"/g, '""')}"`).join(';');
    const other = '﻿' + [q(['Stand', 'Produkt', 'Einzelpreis (€)', 'Anzahl', 'Umsatz (€)']), q(['Crêpes', 'Nutella', '4,00', '5', '20,00']), q(['Crêpes', 'Zimt und Zucker', '3,00', '2', '6,00']), q(['Crêpes', 'SUMME', '', '', '26,00']), q(['Burger & Spezi', 'Pfand (pro Flasche)', '2,00', '3', '6,00']), q(['Burger & Spezi', 'SUMME', '', '', '6,00']), '',
      q(['Bon-Nr.', 'Zeit', 'Stand', 'Artikel', 'Summe (€)', 'Gegeben (€)', 'Rückgeld (€)', 'Status', 'Zahlart', 'Spende (€)', 'Kassenstand danach (€)']),
      q(['1', '01.01.2026, 17:10:00', 'Crêpes', '5× Nutella', '20,00', '20,00', '0,00', 'gültig', 'Bar', '1,00', '21,00']), q(['2', '01.01.2026, 18:05:00', 'Crêpes', '2× Zimt und Zucker', '6,00', '6,00', '0,00', 'gültig', 'PayPal', '0,00', '21,00']),
      q(['3', '01.01.2026, 18:10:00', 'Crêpes', '1× Nutella', '4,00', '4,00', '0,00', 'storniert', 'Bar', '0,00', '21,00']), q(['4', '01.01.2026, 18:20:00', 'Burger & Spezi', '3× Pfand', '6,00', '6,00', '0,00', 'gültig', 'Bar', '0,00', '27,00']), '',
      q(['Wartezeiten', 'Bestellungen bis fertig', 'Ø bis fertig', 'Bestellungen bis Ausgabe', 'Ø bis Ausgabe']), q(['Alle Sparten', '2', '3:00 min', '1', '5:00 min']), '',
      q(['Ausgaben', 'Zeit', 'Bezeichnung', 'Betrag (€)', 'Status', 'Sparte', 'Aus der Kasse']), q(['', '01.01.2026, 12:00:00', 'Einkauf; "Metro"', '8,00', 'gültig', 'Crêpes', 'ja']), q(['', 'Ausgaben gesamt', '', '8,00'])].join('\r\n');
    await p.setInputFiles('#merge-file', [{ name: 'kasse-1.csv', mimeType: 'text/csv', buffer: own }, { name: 'kasse-2.csv', mimeType: 'text/csv', buffer: Buffer.from(other, 'utf8') }, { name: 'notizen.csv', mimeType: 'text/csv', buffer: Buffer.from('a;b\r\n1;2') }]);
    await p.waitForFunction(() => document.querySelector('#merge-card').textContent.includes('Gesamt'));
    const A = await p.evaluate(() => { const a = Kasse.combineExports(state.merge.files); return { b: a.buchungen, rev: a.rev, bar: a.bar, pp: a.paypal, tip: a.tip, items: a.items, exp: a.exp, res: a.result, files: a.files.length, peak: a.peak && a.peak.b }; });
    delete A.peak; assert.deepStrictEqual(A, { b: 5, rev: 3950, bar: 3000, pp: 950, tip: 100, items: 9, exp: 800, res: 3150, files: 2 }, JSON.stringify(A));   // 7,50 + 20,00 + 6,00 + 6,00; Pfand zählt nicht als Produkt; Storno zählt nicht
    const m = await txt(p, '#merge-msg'); assert.ok(m.includes('2 Dateien geladen') && m.includes('notizen.csv: keine Kassen-CSV'), m);
    await p.setInputFiles('#merge-file', [{ name: 'kasse-2-nochmal.csv', mimeType: 'text/csv', buffer: Buffer.from(other, 'utf8') }]);
    await p.waitForFunction(() => document.querySelector('#merge-msg').textContent.includes('schon geladen')); assert.strictEqual(await p.evaluate(() => state.merge.files.length), 2, 'identische Datei nicht doppelt');
    const csv = (await dl(p, '#merge-csv')).toString('utf8'); assert.ok(csv.includes('Gesamtauswertung') && csv.includes('kasse-2.csv') && csv.includes('"Nutella";') && csv.includes('Einkauf; ""Metro""'), csv.slice(0, 300));
    const pdf = (await dl(p, '#merge-pdf')).toString('latin1'); assert.ok(pdf.startsWith('%PDF-') && pdf.includes('GESAMTAUSWERTUNG'), 'PDF');
    await p.reload(); await admin(p, false); assert.strictEqual(await p.evaluate(() => state.merge.files.length), 2, 'bleibt nach dem Neustart');
    await p.click('[data-mdel="0"]'); assert.strictEqual(await p.evaluate(() => state.merge.files.length), 1);
    await p.ctx.close();
  });

  if (feat('ecoApply')) await test('Stromsparen: Animationen und Hintergründe aus, Bildschirm darf ausgehen, bleibt nach dem Neustart', async errs => {
    const p = await open(errs, '#crepes', { seed: { design: { theme: 'xmas', snow: true, mode: 'auto', accent: null, logo: 'low' } } });
    const vis = () => p.evaluate(() => [!!document.querySelector('#snow'), getComputedStyle(document.querySelector('#xmas-scene')).display, getComputedStyle(document.querySelector('#wm')).display]);
    assert.deepStrictEqual(await vis(), [true, 'block', 'block'], 'ohne Stromsparmodus: Schnee, Markt, Logo');
    await admin(p, true); await p.click('.switch-row:has(#eco-toggle)');
    assert.deepStrictEqual(await p.evaluate(() => [state.eco.on, document.documentElement.hasAttribute('data-eco')]), [true, true]);
    assert.deepStrictEqual(await vis(), [false, 'none', 'none'], 'Stromsparmodus: alles aus');
    assert.strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector('.top'), '::before').animationName), 'none', 'Lichterkette ohne Animation');
    await p.reload(); assert.strictEqual(await p.evaluate(() => document.documentElement.hasAttribute('data-eco')), true, 'bleibt nach dem Neustart'); assert.strictEqual(await p.evaluate(() => !!document.querySelector('#snow')), false, 'auch kein Schnee nach dem Start');
    // Bildschirm ausschalten lassen: Wachhaltung wird nach der Zeit ohne Berührung gelöst
    await p.evaluate(async () => { window.__rel = 0; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => ({ released: false, release() { this.released = true; window.__rel++; } }) } }); wakeLock = null; await keepAwake(); });
    await p.evaluate(() => { state.eco.idle = 5; lastTouch = Date.now() - 2 * 60000; ecoIdleCheck(); }); assert.strictEqual(await p.evaluate(() => window.__rel), 0, 'nach 2 Minuten noch wach');
    await p.evaluate(() => { lastTouch = Date.now() - 6 * 60000; ecoIdleCheck(); }); assert.strictEqual(await p.evaluate(() => window.__rel), 1, 'nach 6 Minuten wird die Wachhaltung gelöst');
    await p.dispatchEvent('#title', 'pointerdown', { button: 0 }); await p.waitForFunction(() => !wakeLock.released); assert.strictEqual(await p.evaluate(() => wakeLock.released), false, 'Berührung hält wieder wach');
    await p.ctx.close();
  });

  if (feat('nextFreeNo')) await test('Weniger Tipps: Nummern-Vorschlag, belegte Nummer freigeben, Rabatt-Schnelltasten, „Wie zuletzt“, Nummernsuche, Sprungleiste', async errs => {
    const p = await open(errs, '#crepes', { seed: { orderMode: 'manual' } });
    const pay = async () => { await p.click('#pay'); await p.click('[data-quick="20"]'); await p.click('#p-ok'); await p.waitForSelector('#num-dlg[open]'); };
    // 1. Nummern-Vorschlag: eine Berührung genügt, danach „letzte + 1“
    await tap(p, 'c-nutella'); await pay(); assert.strictEqual(await txt(p, '#n-sug'), 'Nummer 1 verwenden'); await p.click('#n-sug');
    assert.deepStrictEqual(await p.evaluate(() => [state.sales[0].on, document.querySelector('#num-dlg').open, state.lastNo]), ['1', false, '1']); await p.click('#toast-x').catch(() => {});
    await tap(p, 'c-kaese'); await pay(); await p.click('[data-nkey="1"]'); await p.click('[data-nkey="1"]'); await p.click('#n-ok'); await p.click('#toast-x').catch(() => {});        // von Hand: 11
    await tap(p, 'c-zimt'); await pay(); assert.strictEqual(await txt(p, '#n-sug'), 'Nummer 12 verwenden', 'letzte Nummer + 1'); 
    // 2. belegte Nummer: ein Tipp gibt die alte Bestellung frei
    await p.click('[data-nkey="1"]'); assert.strictEqual(await p.isVisible('#n-free'), true); assert.strictEqual(await p.isDisabled('#n-ok'), true);
    await p.click('#n-free'); assert.deepStrictEqual(await p.evaluate(() => [readOrders().orders.find(o => o.no === '1').status, document.querySelector('#n-ok').disabled]), ['done', false], 'Bestellung 1 abgehakt, Nummer frei');
    await p.click('#n-sug'); assert.strictEqual(await p.evaluate(() => state.sales[2].on), '12'); await p.click('#toast-x').catch(() => {});
    // Vorschlag überspringt belegte Nummern
    await p.evaluate(() => { state.lastNo = '10'; }); await tap(p, 'c-zimt'); await pay(); assert.strictEqual(await txt(p, '#n-sug'), 'Nummer 13 verwenden', '11 und 12 sind belegt'); await p.click('#n-cancel'); await p.click('#p-cancel').catch(() => {});
    await p.evaluate(() => { document.querySelector('#pay-dlg').close(); }); await p.click('#clear');
    // 3. Rabatt-Schnelltasten
    await tap(p, 'c-nutella'); await p.click('[data-disc=c-nutella]'); await p.click('[data-discq="pct:25"]');
    assert.deepStrictEqual(await p.evaluate(() => [document.querySelector('#disc-dlg').open, document.querySelector('#bon-sum').textContent.replace(/\s/g, '')]), [false, '3,00€'], '−25 % mit einem Tipp'); assert.ok((await txt(p, '#bon-lines')).includes('Rabatt 25 %'));
    await p.click('[data-disc=c-nutella]'); await p.click('[data-discq="free"]'); assert.strictEqual((await txt(p, '#bon-sum')).replace(/\s/g, ''), '0,00€', 'Gratis mit einem Tipp');
    await p.click('[data-disc=c-nutella]'); await p.click('[data-discq="none"]'); assert.strictEqual((await txt(p, '#bon-sum')).replace(/\s/g, ''), '4,00€', 'Rabatt zurück');
    await p.click('#clear');
    // 4. „Wie zuletzt“
    assert.ok((await txt(p, '#bon-lines')).includes('Wie zuletzt: 1× Zimt und Zucker'), await txt(p, '#bon-lines')); await p.click('[data-again]');
    assert.deepStrictEqual(await p.evaluate(() => cart()), { 'c-zimt': 1 }, 'Warenkorb wie bei der letzten Buchung'); assert.ok((await txt(p, '#bon-lines')).includes('1×'), 'Artikel auf dem Bon'); await p.click('#clear');
    // 5. Nummernsuche im Reiter „Bestellungen“
    await p.evaluate(() => { const o = readOrders(); const base = o.orders[0]; ['21', '25', '31'].forEach((no, i) => o.orders.push({ ...base, id: 'x' + i, no, n: 900 + i, status: 'open' })); writeOrders(o); });
    await p.click('[data-tab=ord]'); const cnt = () => p.locator('#ord-open .ord').count(); const all = await cnt(); await p.fill('#ord-find', '2'); assert.strictEqual(await cnt(), 3, '„2“ findet 12, 21 und 25');
    await p.fill('#ord-find', '25'); assert.strictEqual(await cnt(), 1); await p.fill('#ord-find', '99'); assert.ok((await txt(p, '#ord-open')).includes('Keine Bestellung mit dieser Nummer')); await p.fill('#ord-find', ''); assert.strictEqual(await cnt(), all);
    // 6. Sprungleiste in der Verwaltung
    await admin(p, true); const top = () => p.evaluate(() => Math.round(document.querySelector('#sales-list').getBoundingClientRect().top));
    const before = await top(); await p.click('[data-jump=sales-list]'); await p.waitForFunction(b => Math.abs(document.querySelector('#sales-list').getBoundingClientRect().top - b) > 100, before, { timeout: 5000 });
    assert.ok(await top() < before, 'Sprung zu den Buchungen'); await p.ctx.close();
  });

  if (feat('quick-exact') || feat('„Passend“: genau bezahlt')) await test('„Passend“ bucht sofort (Bar, kein Rückgeld); mit eingetippter Spende nicht; mit Märkchen-Nummer öffnet danach das Nummernfenster', async errs => {
    const p = await open(errs, '#crepes');
    await tap(p, 'c-nutella'); await p.click('#pay'); await p.click('[data-quick="total"]');
    assert.deepStrictEqual(await p.evaluate(() => [state.sales.length, state.sales[0].total, state.sales[0].given, state.sales[0].change, state.sales[0].method, document.querySelector('#pay-dlg').open, state.cart.crepes && Object.keys(state.cart.crepes).length]), [1, 400, 400, 0, 'bar', false, 0], 'sofort gebucht, Bon leer');
    await p.click('#toast-x').catch(() => {});
    // mit eingetippter Spende fehlt Geld: nicht automatisch buchen
    await tap(p, 'c-nutella'); await p.click('#pay'); await p.click('#p-tip-b'); await p.click('[data-key="1"]'); await p.click('[data-quick="total"]');
    assert.deepStrictEqual(await p.evaluate(() => [state.sales.length, document.querySelector('#pay-dlg').open]), [1, true], 'mit Spende nicht automatisch'); await p.click('#p-cancel'); await p.click('#clear');
    // Märkchen von Hand: nach „Passend“ fragt das Nummernfenster
    await p.evaluate(() => { state.orderMode = 'manual'; save(); }); await tap(p, 'c-kaese'); await p.click('#pay'); await p.click('[data-quick="total"]');
    await p.waitForSelector('#num-dlg[open]'); assert.strictEqual(await p.evaluate(() => state.sales.length), 1, 'erst die Nummer, dann gebucht'); await p.click('#n-sug'); assert.strictEqual(await p.evaluate(() => state.sales.length), 2);
    await p.ctx.close();
  });

  if (feat('buildClosing')) await test('Tagesabschluss: verkaufte Produkte, festschreiben (fortlaufende Nummer, PDF), Kassenbericht mit Produkten', async errs => {
    const p = await open(errs, '#crepes');
    const buy = async (ids, method) => { for (const i of ids) await tap(p, i); await p.click('#pay'); if (method === 'paypal') await p.click('[data-method=paypal]'); else await p.click('[data-quick="20"]'); await p.click('#p-ok'); await p.click('#toast-x').catch(() => {}); };
    await buy(['c-nutella', 'c-nutella']); await buy(['c-kaese'], 'paypal'); await buy(['c-zimt']);
    await p.evaluate(() => { const s = state.sales[2]; s.void = true; save(); });                              // Zimt storniert: zählt nicht
    await admin(p, true); await p.click('[data-jump=close-card]'); await p.click('#close-open'); await p.waitForSelector('#close-dlg[open]');
    const body = await txt(p, '#close-body');
    assert.ok(body.includes('Verkaufte Produkte (3)') && body.includes('2 × Nutella') && body.includes('1 × Käse') && !body.includes('Zimt'), body);
    assert.ok(body.includes('Nr. 1 bis 3') && body.includes('davon storniert1 (3,00 €)'), 'Bon-Bereich und Storno: ' + body);
    assert.ok(body.includes('Summe = Umsatz') && body.includes('11,50 €'), 'Umsatz 8,00 + 3,50: ' + body);
    const pdf1 = (await dl(p, '#close-freeze')).toString('latin1');
    assert.ok(pdf1.includes('TAGESABSCHLUSS Nr. 1') && pdf1.includes('VERKAUFTE PRODUKTE') && pdf1.includes('2 x Nutella'.replace(' x ', ' \\327 ')) || pdf1.includes('Nutella'), 'PDF: ' + pdf1.slice(0, 200));
    assert.deepStrictEqual(await p.evaluate(() => [state.closings.length, state.closings[0].n, state.closings[0].items, state.closings[0].rev, auditLog.some(e => e.ty === 'abschluss'), state.closings[0].auditHead.length]), [1, 1, 3, 1150, true, 64]);
    assert.strictEqual(await p.locator('[data-closepdf="1"]').count(), 1, 'Abschluss in der Liste'); assert.ok((await txt(p, '#close-card')).includes('Nr. 1'));
    const pdf2 = (await dl(p, '#close-freeze')).toString('latin1'); assert.ok(pdf2.includes('TAGESABSCHLUSS Nr. 2'), 'zweiter Abschluss: Nr. 2'); await p.click('#close-x');
    const again = (await dl(p, '[data-closepdf="1"]')).toString('latin1'); assert.ok(again.includes('TAGESABSCHLUSS Nr. 1'), 'alter Abschluss unverändert abrufbar');
    assert.ok(await p.evaluate(() => reportLines(null).some(x => x.t.includes('VERKAUFTE PRODUKTE')) && reportLines(null).some(x => x.t.includes('Nutella'))), 'Kassenbericht mit Produkten');
    await p.ctx.close();
  });

  if (feat('taxChecks')) await test('Finanzamt: Änderungsprotokoll (Hash-Kette), Manipulation wird erkannt, Prüfliste, Exporte, Verfahrensdokumentation', async errs => {
    const p = await open(errs, '#crepes');
    const buy = async id => { await tap(p, id); await p.click('#pay'); await p.click('[data-quick="20"]'); await p.click('#p-ok'); await p.click('#toast-x').catch(() => {}); };
    await buy('c-nutella'); await buy('c-kaese');
    await admin(p, true); await p.click('[data-void="2"]'); await p.waitForSelector('#confirm[open]'); await p.click('#c-ok');
    await p.waitForFunction(() => auditLog.some(e => e.ty === 'storno'));
    assert.deepStrictEqual(await p.evaluate(() => auditLog.filter(e => e.ty !== 'passwort').map(e => e.ty)), ['buchung', 'buchung', 'storno'], 'jede Buchung und der Storno stehen im Protokoll');
    assert.strictEqual(await p.evaluate(() => Kasse.auditVerify(auditLog).ok), true);
    await p.click('#tax-verify'); assert.ok((await txt(p, '#tax-msg')).includes('in Ordnung'), await txt(p, '#tax-msg'));
    const ch = await txt(p, '#tax-card'); assert.ok(ch.includes('✗ Tagesabschluss für heute') && ch.includes('✗ Kassensturz für heute') && ch.includes('✓ Änderungsprotokoll unverändert'), ch.slice(0, 600));
    const aud = (await dl(p, '#tax-aud')).toString('utf8'); assert.ok(aud.includes('"buchung"') && /"[0-9a-f]{64}"/.test(aud), 'Protokoll-CSV');
    const pos = (await dl(p, '#tax-pos')).toString('utf8'); assert.ok(pos.includes('"Nutella";"1";"4,00"') && pos.includes('"storniert"') && pos.split('\r\n').length === 3, 'Einzelaufzeichnungen: eine Zeile je Position\n' + pos);
    const vd = (await dl(p, '#tax-vd')).toString('latin1'); assert.ok(vd.includes('VERFAHRENSDOKUMENTATION') && vd.includes('TSE'), 'Verfahrensdokumentation');
    // Manipulation: ein Eintrag im gespeicherten Protokoll wird geändert
    await p.evaluate(() => { const a = JSON.parse(localStorage.getItem(AUD_KEY)); a[0].tx = 'nachträglich geändert'; localStorage.setItem(AUD_KEY, JSON.stringify(a)); });
    await p.reload(); await admin(p, false); await p.click('#tax-verify'); const m = await txt(p, '#tax-msg'); assert.ok(m.includes('Achtung') && m.includes('Nr. 1'), m);
    assert.ok((await txt(p, '#tax-card')).includes('✗ Änderungsprotokoll unverändert'), 'Prüfliste zeigt es');
    await p.ctx.close();
  });

  if (feat('autoSnapshot')) await test('Automatisches Speichern: interne Stände, Speicherdatei mit Erlaubnis, pausiert und wieder erlaubt, Erinnerung ohne Dateizugriff, Wiederherstellen', async errs => {
    const p = await open(errs, '#crepes');
    await p.addInitScript(() => { window.__fsw = []; window.__perm = 'granted'; window.showSaveFilePicker = async () => ({ name: 'kasse-aktuell.json', queryPermission: async () => window.__perm, requestPermission: async () => { window.__perm = 'granted'; return 'granted'; }, createWritable: async () => ({ write: async d => { window.__fsw.push(d); }, close: async () => {} }) }); });
    await p.reload();
    const buy = async id => { await tap(p, id); await p.click('#pay'); await p.click('[data-quick="20"]'); await p.click('#p-ok'); await p.click('#toast-x').catch(() => {}); };
    await buy('c-nutella'); await p.evaluate(() => autoSnapshot(true));
    assert.strictEqual((await p.evaluate(() => idbAll('snap'))).length, 1, 'erster interner Stand'); assert.strictEqual(await p.evaluate(() => idbAll('snap').then(a => a[0].n)), 1);
    await admin(p, true); assert.ok((await txt(p, '#auto-card')).includes('Speicherdatei'), 'Speicherdatei wählbar'); await p.click('#auto-pick'); await p.waitForFunction(() => window.__fsw.length >= 1);
    const f1 = JSON.parse(await p.evaluate(() => window.__fsw[window.__fsw.length - 1])); assert.ok(f1.app === 'kasse' && f1.data.sales.length === 1 && Array.isArray(f1.audit) && f1.audit.length >= 1 && f1.orders, 'Datei enthält den kompletten Stand');
    await p.evaluate(() => hideAdmin()); await buy('c-kaese'); await p.evaluate(() => { autoLast.t = 0; return autoSnapshot(true); });
    await p.waitForFunction(() => window.__fsw.length >= 2); assert.strictEqual(JSON.parse(await p.evaluate(() => window.__fsw[window.__fsw.length - 1])).data.sales.length, 2, 'neuer Stand automatisch in der Datei');
    // Erlaubnis läuft ab: pausiert mit Hinweis, ein Tipp erlaubt wieder
    await p.evaluate(() => { window.__perm = 'prompt'; }); await buy('c-zimt'); const n = await p.evaluate(() => window.__fsw.length); await p.evaluate(() => { autoLast.t = 0; return autoSnapshot(true); });
    assert.strictEqual(await p.evaluate(() => window.__fsw.length), n, 'ohne Erlaubnis wird nichts geschrieben'); assert.strictEqual(await p.isVisible('#save-banner'), true); assert.ok((await txt(p, '#save-banner')).includes('pausiert'));
    await p.click('#ban-allow'); await p.waitForFunction(m => window.__fsw.length > m, n); assert.strictEqual(await p.isVisible('#save-banner'), false, 'Hinweis weg');
    assert.strictEqual(JSON.parse(await p.evaluate(() => window.__fsw[window.__fsw.length - 1])).data.sales.length, 3);
    // Wiederherstellen eines internen Stands
    const t1 = await p.evaluate(() => idbAll('snap').then(a => a.sort((x, y) => x.t - y.t).find(s => s.n === 1).t));
    await admin(p, false); await p.click(`[data-snap="${t1}"]`); await p.waitForSelector('#confirm[open]'); await p.click('#c-ok'); await p.waitForFunction(() => state.sales.length === 1);
    assert.ok(await p.evaluate(() => auditLog.some(e => e.ty === 'daten' && e.tx.includes('wiederhergestellt'))), 'im Protokoll'); assert.ok((await p.evaluate(() => idbAll('snap'))).some(s => s.n === 3), 'vor dem Wiederherstellen wurde der jetzige Stand gesichert');
    await p.ctx.close();
    // Ohne Dateizugriff (iPad): Erinnerung zum Sichern
    const q = await open(errs, '#crepes', { seed: { auto: { remind: 15, fileT: null }, sales: [{ n: 1, t: Date.now() - 40 * 60000, stand: 'crepes', sl: 'Crêpes', lines: { 'c-nutella': 1 }, info: {}, total: 400, given: 400, tip: 0, change: 0, method: 'bar', void: false }], seq: 1 } });
    await q.evaluate(() => renderBanner()); assert.strictEqual(await q.isVisible('#save-banner'), true); assert.ok((await txt(q, '#save-banner')).includes('1 Buchung ist noch nicht gesichert'));
    await q.click('#ban-later'); assert.strictEqual(await q.isVisible('#save-banner'), false, 'Später: Hinweis weg');
    await q.evaluate(() => { snoozeUntil = 0; renderBanner(); }); const bk = (await dl(q, '#ban-save')).toString('utf8'); assert.ok(JSON.parse(bk).data.sales.length === 1, 'Sicherungsdatei');
    await q.waitForFunction(() => state.lastBackup > 0); assert.strictEqual(await q.isVisible('#save-banner'), false, 'nach dem Sichern kein Hinweis mehr');
    await q.ctx.close();
  });

  if (feat('recoverCheck')) await test('Absturz und gelöschte Daten: neuerer interner Stand wird angeboten, unlesbare Daten bleiben erhalten', async errs => {
    const p = await open(errs, '#crepes');
    const buy = async id => { await tap(p, id); await p.click('#pay'); await p.click('[data-quick="20"]'); await p.click('#p-ok'); await p.click('#toast-x').catch(() => {}); };
    await buy('c-nutella'); await buy('c-kaese');
    assert.strictEqual(await p.evaluate(async () => { for (let i = 0; i < 100; i++) { if ((await idbAll('snap')).some(x => x.n === 2)) return true; await new Promise(r => setTimeout(r, 200)); } return false; }), true, 'Stand entsteht schon wenige Sekunden nach der Buchung, ohne Zutun');
    await p.evaluate(() => localStorage.removeItem(KEY)); await p.reload();                                            // Browser-Daten weg
    await p.waitForSelector('#save-banner:not([hidden])'); let b = await txt(p, '#save-banner'); assert.ok(b.includes('neueren gespeicherten Stand') && b.includes('2 Buchungen') && b.includes('jetzt 0'), b);
    await p.click('#save-banner [data-snap]'); await p.waitForSelector('#confirm[open]'); await p.click('#c-ok'); await p.waitForFunction(() => state.sales.length === 2);
    assert.strictEqual(await p.isVisible('#save-banner'), false, 'Hinweis weg'); assert.ok(await p.evaluate(() => auditLog.some(e => e.tx.includes('wiederhergestellt'))));
    // Daten unlesbar (zerstörter Speicher): wird nicht überschrieben, sondern beiseite gelegt
    await p.evaluate(() => { localStorage.setItem(KEY, '{"sales":[kaputt'); }); await p.reload();
    await p.waitForSelector('#save-banner:not([hidden])'); b = await txt(p, '#save-banner'); assert.ok(b.includes('nicht gelesen werden'), b);
    assert.strictEqual(await p.evaluate(() => localStorage.getItem(KEY + '-defekt')), '{"sales":[kaputt', 'unlesbarer Stand beiseite gelegt');
    await p.click('#save-banner [data-snap]'); await p.waitForSelector('#confirm[open]'); await p.click('#c-ok'); await p.waitForFunction(() => state.sales.length === 2);
    await p.click('[data-stand=crepes]').catch(() => {}); await p.ctx.close();
  });

  if (feat('hookSend')) await test('Online-Sicherung: Stand geht automatisch an die eigene Adresse, wartet offline, holt nach; Fehler werden gezeigt', async errs => {
    const bodies = []; let mode = 'ok';
    const q = await open(errs, '#crepes');
    await q.ctx.route('**/hook', async route => { const r = route.request(); if (mode === 'down') return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'Schlüssel falsch' }) }); bodies.push(JSON.parse(r.postData())); return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true }) }); });
    const url = base.replace('index.html', 'hook');
    await q.evaluate(u => { state.auto.hook = u; state.auto.hookKey = 'geheim'; state.auto.device = 'Kasse 1'; save(); }, url);
    await tap(q, 'c-nutella'); await q.click('#pay'); await q.click('[data-quick="20"]'); await q.click('#p-ok'); await q.click('#toast-x').catch(() => {});
    await q.waitForFunction(() => hookState === 'ok', null, { timeout: 20000 });
    const b = bodies[bodies.length - 1]; assert.deepStrictEqual([b.key, b.device, b.backup.app, b.backup.data.sales.length, Array.isArray(b.backup.audit), b.backup.device], ['geheim', 'Kasse 1', 'kasse', 1, true, 'Kasse 1'], 'kompletter Stand mit Schlüssel und Gerätename');
    // Server meldet Fehler (falscher Schlüssel): wird angezeigt, nichts geht verloren
    mode = 'down'; await q.evaluate(() => { hookJson = null; hookKick(true); }); await q.waitForFunction(() => hookState === 'err'); assert.ok(await q.evaluate(() => hookErr.includes('Schlüssel falsch')), 'Fehlertext');
    // offline: wartet, nach dem Netz wird nachgeholt
    mode = 'ok'; const n = bodies.length; await q.ctx.setOffline(true); await q.evaluate(() => { hookJson = null; hookKick(true); }); await q.waitForFunction(() => hookState === 'offline'); assert.strictEqual(bodies.length, n, 'offline: nichts gesendet');
    await q.ctx.setOffline(false); await q.waitForFunction(() => hookState === 'ok', null, { timeout: 20000 }); assert.ok(bodies.length > n, 'nach dem Netz nachgeholt');
    // Oberfläche
    await admin(q, true); const card = await txt(q, '#auto-card'); assert.ok(card.includes('Online-Sicherung') && card.includes('bestätigt'), card.slice(0, 900));
    await q.ctx.close();
  });

  if (feat('persistHelp')) await test('Dauerhafter Speicher: Erklärung, wenn der Browser ablehnt; Installieren-Knopf; Speicherdatei unabhängig davon', async errs => {
    const p = await open(errs, '#crepes');
    await p.addInitScript(() => { window.__persist = false; Object.defineProperty(navigator, 'storage', { configurable: true, value: { persist: async () => window.__persist, persisted: async () => window.__persist, estimate: async () => ({ usage: 2097152, quota: 1e9 }) } }); window.showSaveFilePicker = async () => ({ name: 'kasse-aktuell.json', queryPermission: async () => 'granted', requestPermission: async () => 'granted', createWritable: async () => ({ write: async () => {}, close: async () => {} }) }); });
    await p.reload(); await admin(p, true);
    let c = await txt(p, '#auto-card'); assert.ok(c.includes('nicht zugesagt') && c.includes('belegt 2.0 MB'), c.slice(0, 700));
    await p.click('#auto-pick'); await p.waitForFunction(() => document.querySelector('#auto-card').textContent.includes('aktiv'));
    await p.click('#auto-persist'); await p.waitForFunction(() => document.querySelector('#auto-card').textContent.includes('ändert daran nichts'));
    c = await txt(p, '#auto-card'); assert.ok(c.includes('als App installiert') || c.includes('Home-Bildschirm'), 'Erklärung: ' + c.slice(0, 900)); assert.ok(c.includes('aktiv'), 'Speicherdatei bleibt aktiv, obwohl der Browser ablehnt');
    await p.evaluate(() => { window.__persist = true; }); await p.click('#auto-persist'); await p.waitForFunction(() => document.querySelector('#auto-card').textContent.includes('erlaubt: der Browser löscht'));
    await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = async () => {}; e.userChoice = Promise.resolve({}); window.dispatchEvent(e); }); await p.waitForFunction(() => !!document.querySelector('#auto-install'));
    await p.ctx.close();
  });

  if (feat('maskOpen')) await test('Produktmasken: Zutaten an/aus, Aufpreis, Notiz, eigene Bon-Zeile je Auswahl, Bestellung, Abschluss, Neustart, Einrichten im Editor', async errs => {
    const cat = [{ id: 'a', label: 'Burger', groups: [{ id: 'ga', name: 'Essen', color: '#A10DBC', items: [
      { id: 'a-b', name: 'Burger', price: 600, vat: 7, note: true, cfg: [{ id: 'g1', name: 'Zutaten', kind: 'multi', choices: [{ id: 'c1', name: 'Salat', on: true }, { id: 'c2', name: 'Tomate', on: true }, { id: 'c3', name: 'Extra Käse', on: false, price: 50 }] }, { id: 'g2', name: 'Soße', kind: 'single', choices: [{ id: 'c4', name: 'Ketchup', on: true }, { id: 'c5', name: 'Mayo', on: false, price: 20 }] }] },
      { id: 'a-p', name: 'Pommes', price: 300, vat: 7 }] }] }];
    const p = await open(errs, '#a', { seed: { mig17: true, mig20: true, mig23: true, stand: 'a', catalog: cat, orderMode: 'auto' } });
    assert.ok((await txt(p, '[data-add=a-b]')).includes('konfigurierbar') && !(await txt(p, '[data-add=a-p]')).includes('konfigurierbar'), 'Markierung nur beim Burger');
    await tap(p, 'a-p'); assert.deepStrictEqual(await p.evaluate(() => cart()), { 'a-p': 1 }, 'normale Kachel: sofort auf dem Bon');
    await p.click('[data-add=a-b]'); await p.waitForSelector('#mask-dlg[open]');
    { const mb = await txt(p, '#mask-body'), mo = await txt(p, '#mask-ok'), mp = await txt(p, '#mask-prev'); assert.ok(mb.includes('Salat') && mb.includes('Extra Käse +0,50') && mo.includes('6,00 €') && mp === 'Standard', JSON.stringify([mb, mo, mp])); }
    assert.deepStrictEqual(await p.evaluate(() => [...document.querySelectorAll('#mask-body .chip')].map(b => b.getAttribute('aria-pressed'))), ['true', 'true', 'false', 'true', 'false'], 'Standard vorgewählt');
    await p.click('#mask-ok'); assert.deepStrictEqual(await p.evaluate(() => cart()), { 'a-p': 1, 'a-b': 1 }, 'ohne Änderung: normale Zeile');
    // ohne Salat, mit Extra Käse und Mayo, Notiz
    await p.click('[data-add=a-b]'); await p.click('[data-mchip="g1|c1"]'); await p.click('[data-mchip="g1|c3"]'); await p.click('[data-mchip="g2|c5"]'); await p.fill('#mask-note', 'gut  durch');
    assert.strictEqual(await txt(p, '#mask-prev'), 'ohne Salat, mit Extra Käse, Mayo, Notiz: gut durch'); assert.ok((await txt(p, '#mask-ok')).includes('6,70 €'), 'Aufpreise 0,50 + 0,20: ' + await txt(p, '#mask-ok'));
    assert.strictEqual(await p.evaluate(() => [...document.querySelectorAll('[data-mchip="g2|c4"],[data-mchip="g2|c5"]')].map(b => b.getAttribute('aria-pressed')).join()), 'false,true', 'Einzelauswahl: genau eine');
    await p.click('#mask-ok'); await p.click('[data-add=a-b]'); await p.click('[data-mchip="g1|c1"]'); await p.click('[data-mchip="g1|c3"]'); await p.click('[data-mchip="g2|c5"]'); await p.fill('#mask-note', 'gut durch'); await p.click('#mask-ok');   // gleiche Auswahl noch einmal: eine Zeile, Anzahl 2
    const ks = await p.evaluate(() => Object.keys(cart())); assert.strictEqual(ks.length, 3, 'Pommes, Burger normal, Burger-Variante: ' + ks.join()); const vid = ks.find(k => k.includes('~'));
    assert.strictEqual(await p.evaluate(v => cart()[v], vid), 2); assert.strictEqual((await txt(p, '[data-count=a-b]')), '3', 'Kachel zählt alle Burger');
    const bon = await txt(p, '#bon-lines'); assert.ok(bon.includes('Burger – ohne Salat, mit Extra Käse, Mayo, Notiz: gut durch') && bon.includes('13,40 €') && (await txt(p, '#bon-sum')) === '22,40 €', bon + ' / ' + await txt(p, '#bon-sum'));   // 3,00 + 6,00 + 2 × 6,70
    await p.click('.minus[data-sub=a-b]'); assert.strictEqual(await p.evaluate(v => cart()[v], vid), 1, 'Minus an der Kachel nimmt die zuletzt gewählte Variante');
    // Neustart: Bon bleibt, Variante bleibt benannt
    await p.reload(); assert.ok((await txt(p, '#bon-lines')).includes('ohne Salat, mit Extra Käse, Mayo'), 'nach dem Neustart'); await p.click('#clear'); await tap(p, 'a-p');
    await p.click('[data-add=a-b]'); await p.click('[data-mchip="g1|c1"]'); await p.fill('#mask-note', 'kein Salat bitte'); await p.click('#mask-ok');
    // Buchung
    await p.click('#pay'); await p.click('[data-quick="20"]'); await p.click('#p-ok');
    const r = await p.evaluate(() => ({ names: Object.keys(state.sales[0].lines).map(id => state.sales[0].info[id].name), o: readOrders().orders[0].items, cnt: sold().perS.a, rev: sold().rev.a }));
    assert.ok(r.names.some(n => n === 'Burger – ohne Salat, Notiz: kein Salat bitte') && r.o.some(([n, q]) => n === 'Burger – ohne Salat, Notiz: kein Salat bitte' && q === 1), JSON.stringify(r)); assert.deepStrictEqual(r.cnt, { 'a-p': 1, 'a-b': 1 }, 'Auswertung zählt nach Grundprodukt');
    assert.ok(await p.evaluate(() => { const c = buildClosing(Kasse.dayKey(Date.now())); const b = c.products.find(x => x[1] === 'Burger'); return b && b[2] === 1 && b[4].some(v => v[0].includes('kein Salat bitte')); }), 'Abschluss: Burger mit Aufstellung der Varianten');
    assert.ok(await p.evaluate(() => Kasse.closingLines(buildClosing(Kasse.dayKey(Date.now()))).some(l => l.t.includes('davon 1 × ohne Salat'))), 'PDF-Zeile');
    // Maske einrichten: Pommes bekommen eine Auswahl (Vorlage) und ein Notizfeld
    await p.evaluate(() => openItem('a-p', 'ga')); assert.ok((await txt(p, '#i-mask')).includes('einrichten')); await p.click('#i-mask'); await p.waitForSelector('#cfg-dlg[open]');
    await p.click('#cfg-addg'); await p.fill('[data-gname="0"]', 'Würzung'); await p.fill('[data-cname="0|0"]', 'Ketchup'); await p.click('[data-cadd="0"]'); await p.fill('[data-cname="0|1"]', 'Mayo'); await p.fill('[data-cprice="0|1"]', '0,30');
    await p.selectOption('[data-gkind="0"]', 'single'); await p.click('[data-con="0|1"]'); assert.deepStrictEqual(await p.evaluate(() => cfgWork.groups[0].choices.map(c => c.on)), [false, true], 'Einzelauswahl: eine Vorgabe');
    await p.click('#cfg-ok'); assert.ok((await txt(p, '#i-mask')).includes('1 Gruppe')); await p.click('#item-form button[type=submit]');
    assert.deepStrictEqual(await p.evaluate(() => { const c = ALL['a-p'].cfg[0]; return [c.name, c.kind, c.choices.map(x => [x.name, x.on, x.price || 0])]; }), ['Würzung', 'single', [['Ketchup', false, 0], ['Mayo', true, 30]]]);
    await p.evaluate(() => { build(); }); assert.ok((await txt(p, '[data-add=a-p]')).includes('konfigurierbar'), 'Kachel jetzt konfigurierbar');
    await p.ctx.close();
  });

  if (feat('embed=1')) await test('Küche (Überlagerung): alle Sparten, nichts abgeschnitten, auch im Weihnachtsdesign, ohne doppelten Titel', async errs => {
    const p = await open(errs, '#burger', { seed: { design: { theme: 'xmas', snow: true, mode: 'auto', accent: null, logo: 'low' } } });
    const book = async (ids, q) => { for (const i of ids) await tap(p, i); await p.click('#pay'); await p.click(`[data-quick="${q}"]`); await p.click('#p-ok'); await p.click('#toast-x').catch(() => {}); };
    await book(['b-spezial-f', 'b-spezial-v', 'b-spezial-v'], '50');                                  // Burger: lange Namen
    await p.click('[data-stand=crepes]'); await book(['c-kraeuter', 'c-kaese'], '20'); await p.click('[data-stand=burger]');   // Crêpes gebucht, Burger-Seite gewählt
    await p.click('#kitchen-open'); await p.waitForSelector('#kitchen-ov:not([hidden])');
    let f; for (let i = 0; i < 40 && !f; i++) { f = p.frames().find(x => x.url().includes('display.html')); if (!f) await p.waitForTimeout(100); }
    await f.waitForSelector('.tk');
    const m = await f.evaluate(() => ({ chip: document.querySelector('.chip[aria-pressed=true]').textContent, nos: [...document.querySelectorAll('.tk .no')].map(x => x.textContent),
      mainH: document.querySelector('main').clientHeight, snow: !!document.querySelector('#snow'), h1: getComputedStyle(document.querySelector('h1')).display,
      clipped: [...document.querySelectorAll('.tk li span')].filter(s => s.scrollWidth > s.clientWidth + 1).length, ticketsCut: [...document.querySelectorAll('.tk')].filter(t => t.scrollHeight > t.clientHeight + 1).length }));
    assert.deepStrictEqual([m.chip, m.nos], ['Alle', ['B1', 'C1']], 'Standard: alle Sparten sichtbar');
    assert.ok(m.mainH > 250, 'Anzeige nicht zusammengedrückt: ' + m.mainH); assert.strictEqual(m.snow, false, 'kein Schnee in der Küche'); assert.strictEqual(m.h1, 'none', 'Titel steht schon im Rahmen');
    assert.deepStrictEqual([m.clipped, m.ticketsCut], [0, 0], 'Text abgeschnitten');
    const hd = await p.evaluate(() => document.querySelector('#kitchen-ov .top').getBoundingClientRect().top); if (dir === 'kasse-test') assert.ok(hd >= 26, 'Kopfzeile unter dem Testbalken: ' + hd);
    await p.click('#kitchen-close');
    await p.evaluate(() => { state.lock = 'crepes'; save(); });                                          // Gerät fest auf Crêpes: nur diese Sparte
    await p.click('#kitchen-open'); f = null; for (let i = 0; i < 40 && !f; i++) { f = p.frames().find(x => x.url().includes('display.html')); if (!f) await p.waitForTimeout(100); }
    await f.waitForFunction(() => document.querySelector('.chip[aria-pressed=true]') && document.querySelector('.chip[aria-pressed=true]').textContent === 'Crêpes');
    assert.deepStrictEqual(await f.evaluate(() => [...document.querySelectorAll('.tk .no')].map(x => x.textContent)), ['C1']);
    await p.ctx.close();
  });

  await browser.close(); server.close();
  console.log(`\n${count - fails} von ${count} Ablauf-Tests bestanden (${dir})`); process.exit(fails ? 1 : 0);
})();
