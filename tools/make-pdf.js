#!/usr/bin/env node
// Erzeugt die PDFs der Dokumentation: pandoc (Markdown → HTML) und Chromium aus Playwright (HTML → PDF, A4).
// Aufruf: npm run docs:pdf   (benötigt pandoc und `npx playwright install chromium`)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');

const root = path.join(__dirname, '..'), docs = path.join(root, 'docs'), out = path.join(docs, 'pdf');
const DOCS = [   // [Markdown-Datei, PDF-Datei, Titel]
  ['ANLEITUNG.md', 'Anleitung-Kasse.pdf', 'Anleitung Kasse – Weihnachtsmarkt'],
  ['ONLINE-SICHERUNG.md', 'Online-Sicherung.pdf', 'Online-Sicherung der Kasse']
];
const version = (fs.readFileSync(path.join(root, 'kasse-test', 'app.js'), 'utf8').match(/const VERSION = (\d+)/) || [])[1] || '?';

const CSS = `
  @page { size: A4; }
  * { box-sizing: border-box; }
  body { font: 10pt/1.5 Inter, "Helvetica Neue", Arial, "Noto Color Emoji", sans-serif; color: #1c1c1e; margin: 0; }
  h1 { font-size: 22pt; margin: 0 0 6pt; letter-spacing: -.3pt; color: #7a0a8d; }
  h2 { font-size: 15pt; margin: 20pt 0 6pt; padding-bottom: 3pt; border-bottom: 1.5pt solid #A10DBC; color: #7a0a8d; break-after: avoid; }
  h3 { font-size: 11.5pt; margin: 14pt 0 4pt; break-after: avoid; }
  p, li { orphans: 3; widows: 3; }
  p { margin: 5pt 0; }
  ul, ol { margin: 4pt 0 6pt; padding-left: 18pt; }
  li { margin: 2pt 0; }
  li > ul, li > ol { margin: 2pt 0; }
  a { color: #7a0a8d; text-decoration: none; }
  hr { border: 0; border-top: .75pt solid #d1d1d6; margin: 14pt 0; }
  code { font: 8.6pt "DejaVu Sans Mono", Menlo, Consolas, monospace; background: #f2f2f7; padding: 0 3pt; border-radius: 3pt; overflow-wrap: anywhere; }
  pre { background: #f2f2f7; border-radius: 6pt; padding: 8pt 10pt; margin: 6pt 0; }
  pre code { background: none; padding: 0; font-size: 7.8pt; line-height: 1.35; white-space: pre-wrap; overflow-wrap: anywhere; }
  table { border-collapse: collapse; width: 100%; margin: 6pt 0 10pt; font-size: 9pt; }
  col { width: auto !important; }
  th, td { border: .5pt solid #c7c7cc; padding: 3.5pt 6pt; text-align: left; vertical-align: top; overflow-wrap: break-word; }
  th:first-child, td:first-child { width: 30%; }
  th { background: #f2e6f5; }
  tr { break-inside: avoid; }
  input[type=checkbox] { margin-right: 4pt; }
  li:has(> input[type=checkbox]) { list-style: none; margin-left: -14pt; }
  strong { font-weight: 650; }
`;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(), page = await browser.newPage();
  for (const [md, pdf, title] of DOCS) {
    const body = execFileSync('pandoc', ['-f', 'gfm', '-t', 'html5', path.join(docs, md)], { encoding: 'utf8' });
    const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>${body}</body></html>`;
    await page.setContent(html, { waitUntil: 'load' });
    const hdr = `<div style="font:7pt Inter,Arial,sans-serif;color:#6e6e73;width:100%;padding:0 16mm;display:flex;justify-content:space-between"><span>${title}</span><span>Stand: Version v${version}</span></div>`;
    const ftr = `<div style="font:7pt Inter,Arial,sans-serif;color:#6e6e73;width:100%;padding:0 16mm;display:flex;justify-content:space-between"><span>Ev. Jugend Kleinglattbach · Evangelische Kirchengemeinde Kleinglattbach</span><span>Seite <span class="pageNumber"></span> von <span class="totalPages"></span></span></div>`;
    await page.pdf({ path: path.join(out, pdf), format: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: hdr, footerTemplate: ftr, margin: { top: '20mm', bottom: '18mm', left: '16mm', right: '16mm' } });
    console.log('ok  ' + path.join('docs', 'pdf', pdf) + '  (' + Math.round(fs.statSync(path.join(out, pdf)).size / 1024) + ' KB)');
  }
  await browser.close();
})().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
