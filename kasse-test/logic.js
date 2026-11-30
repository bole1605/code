'use strict';
// Reine Rechen- und Hilfsfunktionen der Kasse (ohne Bildschirm/Speicher). Werden von app.js benutzt und in tests/unit.js getestet.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Kasse = factory();
})(typeof self !== 'undefined' ? self : this, function () {
const parse = s => { if (!s) return null; const v = parseFloat(s.replace(',', '.')); return isNaN(v) ? null : Math.round(v * 100); };
const vatPart = (gross, r) => Math.round(gross * r / (100 + r));
// PayPal-Link bereinigen: doppeltes https://, fehlendes https://, Text um den Link herum, Leerzeichen
function normalizeLink(raw) {
  let s = String(raw || '').trim();
  const m = s.match(/https?:\/\/\S+/i);
  if (m) s = m[0];
  s = s.replace(/^(https?:\/\/)+https?:?\/\//i, 'https://');
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch (e) { return ''; }
}
// Einmalige Umstellung gespeicherter Sortimente: Burger in Vegi/Fleisch teilen, Spezi mit Pfand
function migrateCatalog(cat) {
  for (const s of cat) for (const g of s.groups) {
    const out = [];
    for (const it of g.items) {
      if (it.id === 'b-maul' || it.id === 'b-spezial') {
        const base = it.name.replace(/\s+[–-]\s+(Vegi|Fleisch)$/, '');
        out.push({ ...it, id: it.id + '-v', name: base + ' – Vegi', sub: 'Vegetarische Füllung' }, { ...it, id: it.id + '-f', name: base + ' – Fleisch', sub: 'Fleischfüllung' });
      } else out.push(it);
    }
    g.items = out;
    const sp = g.items.find(i => i.id === 'g-spezi');
    if (sp) {
      sp.autoAdd = 'g-pfand';
      const at = g.items.indexOf(sp) + 1, all = cat.flatMap(x => x.groups.flatMap(y => y.items.map(i => i.id)));
      if (!all.includes('g-pfand')) g.items.splice(at, 0, { id: 'g-pfand', name: 'Pfand', sub: 'pro Flasche', price: 200, kind: 'pfand' });
      if (!all.includes('g-pfand-rueck')) g.items.splice(g.items.findIndex(i => i.id === 'g-pfand') + 1, 0, { id: 'g-pfand-rueck', name: 'Pfand zurück', sub: 'wird ausgezahlt', price: -200, kind: 'pfand' });
    }
  }
}

// --- PayPal: Inhalt des QR-Codes ('amount' = paypal.me/Name/7.50, 'amountEur' = …/7.50EUR, 'none' = Link unverändert)
const isPaypalMe = u => /(^|\.)paypal\.me$/i.test(u.hostname) && u.pathname.split('/').filter(Boolean).length === 1;
function ppEmbeds(link, mode) { try { return mode !== 'none' && isPaypalMe(new URL(normalizeLink(link))); } catch (e) { return false; } }
function paypalUrl(link, mode, total) {
  try {
    const u = new URL(normalizeLink(link));
    if (ppEmbeds(link, mode)) {
      const name = u.pathname.split('/').filter(Boolean)[0], amt = total % 100 === 0 ? String(total / 100) : (total / 100).toFixed(2);
      return `${u.origin}/${name}/${amt}${mode === 'amountEur' ? 'EUR' : ''}`;
    }
    return u.href;
  } catch (e) { return ''; }
}

// --- Barzahlung: Gegeben, Spende, Rückgeld
function calcPay(total, givenStr, tipStr, tipOn) {
  const g = parse(givenStr), tp = tipOn ? Math.max(0, parse(tipStr) || 0) : 0, need = total + tp;
  return { g, tp, need, change: g === null ? null : g - need, ok: g !== null && g >= need };
}

// --- Kassenstand (Bargeld): Anfangsbestand + bar bezahlte Beträge + Spenden; PayPal und stornierte Buchungen ändern ihn nicht
function cashSeries(sales, start, moves) {
  let bal = start, tot = 0, tips = 0, ein = 0, ent = 0; const m = {};
  const ev = [...sales.map(s => ({ t: s.t || 0, s })), ...(moves || []).filter(x => !x.void).map(x => ({ t: x.t || 0, x }))]
    .map((e, i) => ({ ...e, i })).sort((a, b) => a.t - b.t || a.i - b.i);   // Einlagen/Entnahmen und Verkäufe in zeitlicher Reihenfolge
  for (const e of ev) {
    if (e.s) { const s = e.s; if (!s.void && s.method !== 'paypal') { bal += s.total + (s.tip || 0); tot += s.total; tips += s.tip || 0; } m[s.n] = bal; }
    else { bal += e.x.amt; if (e.x.amt > 0) ein += e.x.amt; else ent -= e.x.amt; }
  }
  return { m, bal, sales: tot, tips, ein, ent };
}
// Stückelung für den Kassensturz (in Cent) und Summe einer Zählung { "2000": 3, ... }
const DENOMS = [50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
const countTotal = counts => Object.entries(counts || {}).reduce((s, [d, n]) => s + (+d) * Math.max(0, Math.floor(+n) || 0), 0);
// Eingang je Zahlart: bei PayPal zählt auch eine Spende (ohne Einkauf) zum eingegangenen Betrag; bar: Umsatz (Spenden separat in tip)
const payTotals = sales => sales.reduce((o, s) => { if (!s.void) { if (s.method === 'paypal') o.paypal += s.total + (s.tip || 0); else o.bar += s.total; o.tip += s.tip || 0; if (s.donation) { o.don += 1; o.donSum += s.tip || 0; } } return o; }, { bar: 0, paypal: 0, tip: 0, don: 0, donSum: 0 });

// --- Bestellnummern je Sparte (Stand): C1, C2 … / B1, B2 …; zählt pro Kalendertag neu
const defaultPrefix = (id, label) => ({ crepes: 'C', burger: 'B', karten: 'K' })[id] || (String(label || 'X').trim().charAt(0).toUpperCase() || 'X');
function nextOrder(st, standId, prefix, day) {
  const s = st && st.day === day ? { day, seq: { ...st.seq } } : { day, seq: {} };
  s.seq[standId] = (s.seq[standId] || 0) + 1;
  return { no: prefix + s.seq[standId], st: s };
}

// --- Bon als PDF (Courier, 80 mm breit)
const WIN = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '–': 0x96, '—': 0x97 };
const enc = s => [...s.replace(/ | /g, ' ')].map(c => WIN[c] !== undefined ? String.fromCharCode(WIN[c]) : c.charCodeAt(0) < 256 ? c : '?').join('');
function wrapText(t, n) {
  const out = []; let cur = '';
  for (let w of String(t).split(/\s+/).filter(Boolean)) {
    while (w.length > n) { if (cur) { out.push(cur); cur = ''; } out.push(w.slice(0, n)); w = w.slice(n); }
    if (!cur) cur = w; else if ((cur + ' ' + w).length <= n) cur += ' ' + w; else { out.push(cur); cur = w; }
  }
  if (cur) out.push(cur); return out.length ? out : [''];
}
function makePdf(lines, o) {
  o = o || {};
  const FS = o.fs || 9, LH = o.lh || 12.5, M = o.m || 14, W = o.w || 227;
  const per = o.h ? Math.max(1, Math.floor((o.h - 2 * M) / LH)) : Math.max(1, lines.length), H = o.h || Math.max(120, lines.length * LH + 2 * M);
  const pages = []; for (let i = 0; i < Math.max(lines.length, 1); i += per) pages.push(lines.slice(i, i + per));
  const esc2 = s => s.replace(/[\\()]/g, m => '\\' + m);
  let out = '%PDF-1.4\n'; const offs = [];
  const add = (n, body) => { offs[n] = out.length; out += `${n} 0 obj\n${body}\nendobj\n`; };
  add(1, '<< /Type /Catalog /Pages 2 0 R >>');
  add(2, `<< /Type /Pages /Kids [${pages.map((_, k) => `${5 + 2 * k} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  add(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>');
  add(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>');
  pages.forEach((pl, k) => {
    const content = pl.map((l, i) => `BT /${l.b ? 'F2' : 'F1'} ${FS} Tf ${M} ${(H - M - FS - i * LH).toFixed(2)} Td (${esc2(enc(l.t))}) Tj ET`).join('\n');
    add(5 + 2 * k, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H.toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + 2 * k} 0 R >>`);
    add(6 + 2 * k, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  });
  const N = 5 + 2 * pages.length, x = out.length;
  out += `xref\n0 ${N}\n0000000000 65535 f \n` + Array.from({ length: N - 1 }, (_, i) => String(offs[i + 1]).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${N} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  const u = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) u[i] = out.charCodeAt(i) & 255; return u;
}

// --- Bon als Link: Bon-Daten komprimiert im Teil nach dem „#“ (wird nie an einen Server geschickt)
const b64u = {
  enc: bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  dec: str => { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
};
async function pipe(bytes, stream) { const w = stream.writable.getWriter(); w.write(bytes); w.close(); return new Uint8Array(await new Response(stream.readable).arrayBuffer()); }
async function bonEncode(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj)), plain = 'p' + b64u.enc(raw);
  if (typeof CompressionStream === 'undefined') return plain;
  try { const z = 'z' + b64u.enc(await pipe(raw, new CompressionStream('deflate-raw'))); return z.length < plain.length ? z : plain; } catch (e) { return plain; }
}
async function bonDecode(str) {
  const bytes = b64u.dec(str.slice(1)), raw = str[0] === 'z' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : bytes;
  return JSON.parse(new TextDecoder().decode(raw));
}
const isEmail = s => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(String(s || '').trim());
const mailtoUrl = (to, subject, body) => 'mailto:' + String(to).trim() + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);

// --- Lesbarkeit: Kontrast nach WCAG; textOn() wählt Schwarz oder Weiß, je nachdem, was auf der Farbe besser lesbar ist
function luminance(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
const textOn = hex => contrast('#000000', hex) >= contrast('#ffffff', hex) ? '#000000' : '#ffffff';

// --- Farben der Kacheln: aus dem Logo der ev. Jugend (Lila #A10DBC, Grau #909090, Schwarz), dazu eine helle und eine dunkle Abstufung
const COLORS = { lila: '#A10DBC', grau: '#909090', flieder: '#CB7ADA', dunkelgrau: '#6E6E73' };
const PALETTE = [COLORS.lila, COLORS.grau, COLORS.flieder, COLORS.dunkelgrau];
const OLD_COLORS = { '#FF9F0A': COLORS.lila, '#34C759': COLORS.grau, '#30B0C7': COLORS.flieder, '#5856D6': COLORS.dunkelgrau };   // frühere Standardfarben
const migrateColor = c => OLD_COLORS[String(c || '').toUpperCase()] || c;

// --- Gesamtauswertung: CSV-Dateien mehrerer Kassen einlesen und zusammenführen ---------------------------------------------
function parseCsv(text) {   // Semikolon-getrennt, Felder in Anführungszeichen, "" = Anführungszeichen im Text
  text = String(text || '').replace(/^﻿/, '');
  const rows = []; let row = [], f = '', q = false, any = false;
  const endRow = () => { if (any || row.length) { row.push(f); rows.push(row); } row = []; f = ''; any = false; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') { q = true; any = true; }
    else if (c === ';') { row.push(f); f = ''; any = true; }
    else if (c === '\n') endRow();
    else if (c === '\r') { /* ignorieren */ }
    else { f += c; any = true; }
  }
  if (any || row.length || f) endRow();
  return rows;
}
const cents = v => { const x = parseFloat(String(v == null ? '' : v).replace(/\./g, '').replace(',', '.')); return isNaN(x) ? 0 : Math.round(x * 100); };
const parseTS = v => { const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(String(v || '')); return m ? new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +(m[6] || 0)).getTime() : null; };
const parseDur = v => { const m = /(\d+):(\d{2})/.exec(String(v || '')); return m ? (+m[1] * 60 + +m[2]) * 1000 : 0; };
const hashText = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + t.length.toString(36); };
const NOT_PRODUCT = /^(Pfand|Mengenrabatt:|Rabatt|Gratis:)/;   // Pfand und Rabattzeilen zählen nicht als verkauftes Produkt

function parseExport(text, name) {   // CSV, wie sie „Speichern“ in der Kasse erzeugt
  const rows = parseCsv(text), r = { name: name || 'Datei', hash: hashText(String(text || '')), dataAt: '', products: [], sales: [], timing: {}, exp: [], ok: false };
  let mode = '';
  for (const c of rows) {
    if (c.length === 1 && c[0] === '') { mode = ''; continue; }
    if (c[0] === 'Stand' && c[1] === 'Produkt') { mode = 'prod'; r.ok = true; continue; }
    if (c[0] === 'Bon-Nr.') { mode = 'sales'; r.ok = true; continue; }
    if (c[0] === 'Wartezeiten' && /fertig/.test(c[1] || '')) { mode = 'time'; continue; }
    if (c[0] === 'Ausgaben' && c[1] === 'Zeit') { mode = 'exp'; continue; }
    if (c[0] === 'Stand der Daten') { r.dataAt = c[1] || ''; continue; }
    if (c[0] && /^(Andrang|Kasse: Einlagen|Kassensturz|Mehrwertsteuer)/.test(c[0])) { mode = ''; continue; }
    if (mode === 'prod') { if (c[0] && c[1] && c[1] !== 'SUMME') r.products.push({ st: c[0], name: c[1], price: cents(c[2]), n: +c[3] || 0, rev: cents(c[4]) }); }
    else if (mode === 'sales') { const t = parseTS(c[1]); if (t !== null) r.sales.push({ n: +c[0] || 0, t, st: c[2], donation: /^Spende \(ohne Einkauf\)/.test(c[3] || ''), total: cents(c[4]), void: c[7] === 'storniert', method: c[8] === 'PayPal' ? 'paypal' : 'bar', tip: cents(c[9]) }); }
    else if (mode === 'time') { if (c[0]) r.timing[c[0]] = { np: +c[1] || 0, ap: parseDur(c[2]), ns: +c[3] || 0, as: parseDur(c[4]) }; }
    else if (mode === 'exp') { if (c[1] && c[1] !== 'Ausgaben gesamt') r.exp.push({ t: parseTS(c[1]), note: c[2] || '', amt: cents(c[3]), void: c[4] === 'storniert', st: c[5] && c[5] !== 'Allgemein' ? c[5] : '', cash: c[6] === 'ja' }); }
  }
  return r;
}

function combineExports(files) {
  const A = { files: [], buchungen: 0, spenden: 0, rev: 0, bar: 0, paypal: 0, tip: 0, items: 0, stands: {}, products: {}, rush: {}, timing: {}, exp: 0, expRows: [], expBy: {}, from: null, to: null };
  const sig = f => new Set(f.sales.slice(0, 6).map(x => x.n + '@' + x.t));
  files.forEach((f, i) => {
    const valid = f.sales.filter(x => !x.void), sale = valid.filter(x => !x.donation), don = valid.filter(x => x.donation);
    const sum = { name: f.name, dataAt: f.dataAt, n: sale.length, don: don.length, rev: sale.reduce((a, x) => a + x.total, 0), from: null, to: null, dup: '' };
    valid.forEach(x => { sum.from = sum.from === null || x.t < sum.from ? x.t : sum.from; sum.to = sum.to === null || x.t > sum.to ? x.t : sum.to; });
    const mine = sig(f); for (let j = 0; j < i; j++) { const o = sig(files[j]); let same = 0; mine.forEach(k => { if (o.has(k)) same++; }); if (mine.size && same >= Math.max(1, Math.ceil(mine.size / 2))) sum.dup = files[j].name; }
    A.files.push(sum);
    A.buchungen += sale.length; A.spenden += don.length;
    for (const x of valid) {
      A.tip += x.tip; A.from = A.from === null || x.t < A.from ? x.t : A.from; A.to = A.to === null || x.t > A.to ? x.t : A.to;
      if (x.donation) continue;
      A.rev += x.total; if (x.method === 'paypal') A.paypal += x.total; else A.bar += x.total;
      const S = A.stands[x.st] = A.stands[x.st] || { n: 0, rev: 0, items: 0, exp: 0 }; S.n++; S.rev += x.total;
      const d = new Date(x.t), b = d.getHours() * 2 + (d.getMinutes() >= 30 ? 1 : 0), R = A.rush[b] = A.rush[b] || { n: 0, rev: 0 }; R.n++; R.rev += x.total;
    }
    for (const p of f.products) { const k = p.st + '\u0001' + p.name, P = A.products[k] = A.products[k] || { st: p.st, name: p.name, price: p.price, n: 0, rev: 0 }; P.n += p.n; P.rev += p.rev;
      if (!NOT_PRODUCT.test(p.name) && p.n > 0) { A.items += p.n; (A.stands[p.st] = A.stands[p.st] || { n: 0, rev: 0, items: 0, exp: 0 }).items += p.n; } }
    for (const [label, t] of Object.entries(f.timing)) { const T = A.timing[label] = A.timing[label] || { np: 0, sp: 0, ns: 0, ss: 0 }; T.np += t.np; T.sp += t.np * t.ap; T.ns += t.ns; T.ss += t.ns * t.as; }
    for (const e of f.exp) if (!e.void) { A.exp += e.amt; A.expRows.push(e); const S = A.stands[e.st || ''] = A.stands[e.st || ''] || { n: 0, rev: 0, items: 0, exp: 0 }; S.exp += e.amt; }
  });
  delete A.stands['']; const general = A.expRows.filter(e => !e.st).reduce((a, e) => a + e.amt, 0); A.expGeneral = general;
  A.result = A.rev - A.exp;
  const bins = Object.keys(A.rush).map(Number); A.rushList = []; if (bins.length) for (let b = Math.min(...bins); b <= Math.max(...bins); b++) A.rushList.push({ b, n: (A.rush[b] || { n: 0 }).n, rev: (A.rush[b] || { rev: 0 }).rev });
  A.peak = A.rushList.reduce((m, x) => !m || x.n > m.n ? x : m, null);
  A.productList = Object.values(A.products).sort((x, y) => y.rev - x.rev || y.n - x.n);
  return A;
}
const hhmmBin = b => `${String(Math.floor(b / 2)).padStart(2, '0')}:${b % 2 ? '30' : '00'}`;
const durTxt = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min`; };
const eurTxt = c => (c < 0 ? '-' : '') + (Math.abs(c) / 100).toFixed(2).replace('.', ',') + ' €';
const dayTxt = t => t === null ? '' : new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function mergedCsv(A) {
  const q = v => `"${String(v).replace(/"/g, '""')}"`, num = c => (c / 100).toFixed(2).replace('.', ','), row = a => a.map(q).join(';');
  const L = [row(['Gesamtauswertung', 'Wert']), row(['Dateien', A.files.length]), row(['Zeitraum', dayTxt(A.from) + ' bis ' + dayTxt(A.to)]), row(['Buchungen (ohne Spenden)', A.buchungen]), row(['Verkaufte Produkte (ohne Pfand)', A.items]),
    row(['Umsatz (€)', num(A.rev)]), row(['davon Bar (€)', num(A.bar)]), row(['davon PayPal (€)', num(A.paypal)]), row(['Spenden (€, nicht im Umsatz)', num(A.tip)]), row(['Ausgaben (€)', num(A.exp)]), row(['Ergebnis: Umsatz − Ausgaben (€)', num(A.result)]),
    row(['Kosten je verkauftem Produkt (€)', A.items ? num(Math.round(A.exp / A.items)) : '']), row(['Umsatz je verkauftem Produkt (€)', A.items ? num(Math.round(A.rev / A.items)) : ''])];
  L.push('', row(['Datei', 'Stand der Daten', 'Buchungen', 'Spenden-Buchungen', 'Umsatz (€)', 'Von', 'Bis', 'Hinweis']));
  A.files.forEach(f => L.push(row([f.name, f.dataAt, f.n, f.don, num(f.rev), dayTxt(f.from), dayTxt(f.to), f.dup ? 'Möglicherweise doppelt zu ' + f.dup : ''])));
  L.push('', row(['Sparte', 'Buchungen', 'Verkaufte Produkte', 'Umsatz (€)', 'Ausgaben der Sparte (€)']));
  Object.keys(A.stands).forEach(s => L.push(row([s, A.stands[s].n, A.stands[s].items, num(A.stands[s].rev), num(A.stands[s].exp)])));
  if (A.expGeneral) L.push(row(['Allgemein (keiner Sparte zugeordnet)', '', '', '', num(A.expGeneral)]));
  L.push('', row(['Sparte', 'Produkt', 'Einzelpreis (€)', 'Anzahl', 'Umsatz (€)']));
  A.productList.forEach(p => L.push(row([p.st, p.name, num(p.price), p.n, num(p.rev)])));
  L.push('', row(['Ausgaben', 'Zeit', 'Bezeichnung', 'Betrag (€)', 'Sparte', 'Aus der Kasse']));
  A.expRows.forEach(e => L.push(row(['', dayTxt(e.t), e.note, num(e.amt), e.st || 'Allgemein', e.cash ? 'ja' : 'nein'])));
  L.push('', row(['Wartezeiten', 'Bestellungen bis fertig', 'Ø bis fertig', 'Bestellungen bis Ausgabe', 'Ø bis Ausgabe']));
  Object.entries(A.timing).forEach(([k, t]) => L.push(row([k, t.np, t.np ? durTxt(t.sp / t.np) : '', t.ns, t.ns ? durTxt(t.ss / t.ns) : ''])));
  L.push('', row(['Andrang (halbe Stunde)', 'Buchungen', 'Umsatz (€)']));
  A.rushList.forEach(x => L.push(row([hhmmBin(x.b), x.n, num(x.rev)])));
  return '﻿' + L.join('\r\n');
}

function mergedLines(A) {   // Zeilen für das PDF (feste Schrift, 80 Zeichen)
  const N = 80, out = [], l = (t, b) => out.push({ t, b: !!b }), hr = () => l('-'.repeat(N));
  const lr = (a, b, bold) => { const left = a.length > N - b.length - 1 ? a.slice(0, N - b.length - 2) + '…' : a; l(left.padEnd(N - b.length) + b, bold); };
  l('GESAMTAUSWERTUNG', true); l(A.files.length + (A.files.length === 1 ? ' Datei' : ' Dateien') + ' · ' + dayTxt(A.from) + ' bis ' + dayTxt(A.to)); hr();
  lr('Buchungen (ohne Spenden)', String(A.buchungen)); lr('Verkaufte Produkte (ohne Pfand)', String(A.items));
  lr('Umsatz', eurTxt(A.rev), true); lr('  davon Bar', eurTxt(A.bar)); lr('  davon PayPal', eurTxt(A.paypal)); lr('Spenden (nicht im Umsatz)', eurTxt(A.tip));
  lr('Ausgaben', eurTxt(-A.exp)); lr(A.result >= 0 ? 'Gewinn (Umsatz - Ausgaben)' : 'Verlust (Umsatz - Ausgaben)', eurTxt(A.result), true);
  if (A.items) { lr('Kosten je verkauftem Produkt', eurTxt(Math.round(A.exp / A.items))); lr('Umsatz je verkauftem Produkt', eurTxt(Math.round(A.rev / A.items))); }
  hr(); l('DATEIEN', true); A.files.forEach(f => { lr(f.name, f.n + ' Buchungen, ' + eurTxt(f.rev)); if (f.dup) l('  Achtung: möglicherweise doppelt zu ' + f.dup); });
  hr(); l('SPARTEN', true); Object.keys(A.stands).forEach(s => { const S = A.stands[s]; lr(s + ': ' + S.n + ' Buchungen, ' + S.items + ' Produkte', eurTxt(S.rev)); if (S.exp) lr('  Ausgaben der Sparte', eurTxt(-S.exp)); });
  if (A.expGeneral) lr('Allgemeine Ausgaben', eurTxt(-A.expGeneral));
  hr(); l('PRODUKTE (nach Umsatz)', true); A.productList.filter(p => p.n > 0).forEach(p => lr(p.st + ': ' + p.name + ' × ' + p.n, eurTxt(p.rev)));
  const wt = Object.entries(A.timing).filter(([k, t]) => t.np || t.ns);
  if (wt.length) { hr(); l('WARTEZEITEN (Ø)', true); wt.forEach(([k, t]) => { if (t.np) lr(k + ': bis fertig (' + t.np + ')', durTxt(t.sp / t.np)); if (t.ns) lr(k + ': bis Ausgabe (' + t.ns + ')', durTxt(t.ss / t.ns)); }); }
  if (A.peak) { hr(); l('ANDRANG (Buchungen je halbe Stunde)', true); lr('Stärkste Zeit: ' + hhmmBin(A.peak.b) + '-' + hhmmBin(A.peak.b + 1) + ' Uhr', A.peak.n + ' Buchungen'); A.rushList.forEach(x => lr('  ' + hhmmBin(x.b), String(x.n))); }
  return out;
}

// --- Prüfbarkeit (GoBD): Prüfsumme, Änderungsprotokoll als Hash-Kette, Tagesabschluss, Verfahrensdokumentation ------------------
const PR = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113, 127, 131, 137, 139, 149, 151, 157, 163, 167, 173, 179, 181, 191, 193, 197, 199, 211, 223, 227, 229, 233, 239, 241, 251, 257, 263, 269, 271, 277, 281, 283, 293, 307, 311];
const K256 = PR.map(p => Math.floor((Math.cbrt(p) % 1) * 4294967296)), H256 = PR.slice(0, 8).map(p => Math.floor((Math.sqrt(p) % 1) * 4294967296));
function sha256(msg) {   // SHA-256 (synchron), Ergebnis als Hexadezimaltext
  const b = new TextEncoder().encode(String(msg)), l = b.length, n = ((l + 9 + 63) >> 6) << 6, w = new Uint8Array(n), dv = new DataView(w.buffer);
  w.set(b); w[l] = 0x80; dv.setUint32(n - 4, (l * 8) >>> 0); dv.setUint32(n - 8, Math.floor(l * 8 / 4294967296));
  const H = H256.slice(), W = new Uint32Array(64), rr = (x, k) => (x >>> k) | (x << (32 - k));
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const x = W[i - 15], y = W[i - 2]; W[i] = (W[i - 16] + (rr(x, 7) ^ rr(x, 18) ^ (x >>> 3)) + W[i - 7] + (rr(y, 17) ^ rr(y, 19) ^ (y >>> 10))) >>> 0; }
    let [a, b2, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K256[i] + W[i]) >>> 0, t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b2) ^ (a & c) ^ (b2 & c))) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b2; b2 = a; a = (t1 + t2) >>> 0;
    }
    [a, b2, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) >>> 0; });
  }
  return H.map(x => x.toString(16).padStart(8, '0')).join('');
}
const AUDIT_START = '0'.repeat(64);
const auditSum = (prev, i, t, ty, tx) => sha256(prev + '|' + i + '|' + t + '|' + ty + '|' + tx);
function auditNext(log, ty, tx, t) {   // nächster Eintrag: verkettet mit der Prüfsumme des vorherigen
  const prev = log.length ? log[log.length - 1].h : AUDIT_START, i = log.length + 1, tt = t || Date.now();
  return { i, t: tt, ty, tx: String(tx), h: auditSum(prev, i, tt, ty, String(tx)) };
}
function auditVerify(log) {   // ok = alle Einträge lückenlos und unverändert; sonst Nummer des ersten fehlerhaften Eintrags
  let prev = AUDIT_START;
  for (let k = 0; k < log.length; k++) { const e = log[k]; if (e.i !== k + 1 || e.h !== auditSum(prev, e.i, e.t, e.ty, e.tx)) return { ok: false, at: k + 1, n: log.length }; prev = e.h; }
  return { ok: true, n: log.length, head: prev };
}

const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayLabel = k => { const m = /(\d{4})-(\d{2})-(\d{2})/.exec(k); return m ? `${m[3]}.${m[2]}.${m[1]}` : String(k); };
const moneyPdf = c => (c < 0 ? '-' : '') + (Math.abs(c) / 100).toFixed(2).replace('.', ',') + ' €';

function closingLines(r, head) {   // Zeilen für den Tagesabschluss (PDF/Druck); r = festgeschriebener Abschluss
  head = head || {}; const N = 80, out = [], l = (t, b) => out.push({ t: String(t), b: !!b }), hr = () => l('-'.repeat(N));
  const lr = (a, b, bold) => { b = String(b); const left = a.length > N - b.length - 1 ? a.slice(0, N - b.length - 2) + '…' : a; l(left.padEnd(N - b.length) + b, bold); };
  if (head.name) l(head.name, true); if (head.addr) String(head.addr).split(/;|\n/).forEach(x => l(x.trim())); l('');
  l(`TAGESABSCHLUSS Nr. ${r.n}` + (r.draft ? ' (Vorschau, nicht festgeschrieben)' : ''), true); l(`Tag: ${dayLabel(r.day)} · erstellt ${r.t ? new Date(r.t).toLocaleString('de-DE') : ''}`); hr();
  lr('Bons (fortlaufend)', r.bons ? `Nr. ${r.from} bis ${r.to}: ${r.bons}` : 'keine'); lr('davon storniert', `${r.storno.n} (${moneyPdf(r.storno.sum)})`);
  lr('Umsatz (brutto, ohne Storno)', moneyPdf(r.rev), true); lr('  davon Bar', moneyPdf(r.bar)); lr('  davon PayPal', moneyPdf(r.paypal)); lr('Spenden (nicht im Umsatz)', moneyPdf(r.tip));
  lr('Ausgaben des Tages', moneyPdf(-r.exp)); lr('Verkaufte Produkte (ohne Pfand)', String(r.items)); hr();
  l('VERKAUFTE PRODUKTE', true);
  const stands = []; r.products.forEach(p => { if (!stands.includes(p[0])) stands.push(p[0]); });
  stands.forEach(st => { l(st, true); r.products.filter(p => p[0] === st).forEach(p => { lr('  ' + p[2] + ' × ' + p[1], moneyPdf(p[3])); (p[4] || []).forEach(v => l('      davon ' + v[1] + ' × ' + (v[0] || 'Standard'))); }); });
  if (!r.products.length) l('Keine Produkte verkauft.');
  if (r.disc) lr('Rabatte und Gratis', moneyPdf(r.disc)); if (r.pfand) lr('Pfand (Ausgabe minus Rückgabe)', moneyPdf(r.pfand));
  lr('Summe = Umsatz', moneyPdf(r.rev), true); hr();
  if (r.cash) { l('KASSE (BARGELD)', true); lr('Bar eingenommen', moneyPdf(r.bar)); lr('Spenden bar', moneyPdf(r.tipBar)); lr('Einlagen', moneyPdf(r.ein)); lr('Entnahmen', moneyPdf(-r.ent)); }
  if (r.count) { l('Kassensturz: ' + new Date(r.count.t).toLocaleTimeString('de-DE'), true); lr('Soll', moneyPdf(r.count.soll)); lr('Gezählt', moneyPdf(r.count.ist)); lr(r.count.diff === 0 ? 'Differenz (Kasse stimmt)' : r.count.diff > 0 ? 'Überschuss' : 'Fehlbetrag', moneyPdf(r.count.diff), true); }
  else l('Kein Kassensturz an diesem Tag erfasst.');
  if (r.expRows && r.expRows.length) { hr(); l('AUSGABEN', true); r.expRows.forEach(e => lr('  ' + e[0] + (e[2] ? ' (' + e[2] + ')' : ''), moneyPdf(-e[1]))); }
  hr(); l('Protokoll-Prüfsumme (Änderungsprotokoll, ' + (r.auditN || 0) + ' Einträge):'); l(r.auditHead || '–');
  l(''); l('Datum, Unterschrift Kassenführung: ______________________________'); l(''); l('Datum, Unterschrift Prüfung:          ______________________________');
  return out;
}

function verfahrenLines(i) {   // Vorlage einer Verfahrensdokumentation (GoBD) – Angaben aus der Kasse, Rest als Text
  const N = 80, out = [], l = (t, b) => out.push({ t: String(t), b: !!b }), wrap = t => wrapText(String(t), N).forEach(x => l(x)), hr = () => l('-'.repeat(N));
  l('VERFAHRENSDOKUMENTATION KASSE (Vorlage)', true); l(i.name || ''); if (i.addr) l(i.addr); l(`Stand: ${i.date} · Programm: Kasse ${i.version}`); hr();
  l('1. ALLGEMEINE BESCHREIBUNG', true);
  wrap('Einsatz: Kassierung bei Veranstaltungen der Kirchengemeinde (zum Beispiel Weihnachtsmarkt). Verkauft werden Speisen, Getränke und Karten gegen Barzahlung oder PayPal. Die Kasse läuft als Web-App im Browser auf Tablets; jedes Tablet führt eine eigene Kasse. Die Daten liegen nur auf dem jeweiligen Gerät.');
  hr(); l('2. ANWENDERDOKUMENTATION (Ablauf)', true);
  ['Der Verkauf wird als Bon erfasst, bezahlt (bar/PayPal) und verbucht. Jede Buchung erhält eine fortlaufende Bon-Nummer, Datum und Uhrzeit.',
   'Bestellungen können eine Nummer (Märkchen) erhalten. Die Nummer kann nachträglich geändert werden; die Änderung wird protokolliert.',
   'Fehlbuchungen werden nicht gelöscht, sondern storniert. Die Stornobuchung bleibt sichtbar und im Änderungsprotokoll nachvollziehbar.',
   'Verwaltung (Storno, Auswertung, Einstellungen) ist durch ein Passwort geschützt, das nur die Kassenführung kennt.',
   'Kassenführung: Anfangsbestand, Einlagen/Entnahmen, Ausgaben und Kassensturz (gezähltes Bargeld mit Soll/Ist-Vergleich) werden erfasst.',
   'Am Ende jedes Verkaufstags wird ein fortlaufend nummerierter Tagesabschluss mit allen verkauften Produkten festgeschrieben und gespeichert.'].forEach(t => wrap('- ' + t));
  hr(); l('3. TECHNISCHE SYSTEMDOKUMENTATION', true);
  [`Programm: Kasse ${i.version} (Web-App, im Browser, ohne Server). Speicher: Browser-Speicher des Geräts, zusätzlich automatische interne Stände und Sicherungsdateien.`,
   'Änderungsprotokoll: Jede Buchung und jede Änderung wird mit Zeit und einer Prüfsumme (SHA-256) verkettet protokolliert; nachträgliche Änderungen fallen bei der Prüfung auf.',
   'Export: CSV-Dateien (Zahlen, Einzelaufzeichnungen je Position, Änderungsprotokoll), Tagesabschluss als PDF.'].forEach(t => wrap('- ' + t));
  hr(); l('4. DATENSICHERUNG UND AUFBEWAHRUNG', true);
  ['Sicherungsdatei (JSON) und Tagesabschlüsse werden nach jedem Verkaufstag gespeichert und an die Verwaltung der Kirchengemeinde übergeben.',
   `Anzahl Buchungen auf diesem Gerät: ${i.sales}; Tagesabschlüsse: ${i.closings}; Protokolleinträge: ${i.audit}; letzte Sicherung: ${i.lastBackup || 'noch keine'}.`,
   'Aufbewahrung: Aufzeichnungen und Abschlüsse sind unveränderbar und mindestens so lange aufzubewahren, wie das Steuerrecht es verlangt (je nach Unterlage 8 bis 10 Jahre; bitte mit der Verwaltung der Kirchengemeinde klären).'].forEach(t => wrap('- ' + t));
  hr(); l('5. HINWEIS ZUR TECHNISCHEN SICHERHEITSEINRICHTUNG (TSE)', true);
  wrap('Diese Kasse enthält keine zertifizierte technische Sicherheitseinrichtung (TSE) und ist keine zertifizierte Registrierkasse. Ob für den Einsatz eine TSE nötig ist oder eine offene Ladenkasse (Kassenbericht mit Zählprotokoll und Einzelaufzeichnungen) genügt, ist vor dem Einsatz mit der Verwaltung der Kirchengemeinde, dem Steuerberater oder dem Finanzamt zu klären.');
  hr(); l('Datum, Unterschrift verantwortliche Person: ______________________________');
  return out;
}

  return { COLORS, PALETTE, migrateColor, defaultPrefix, nextOrder, DENOMS, countTotal, luminance, contrast, textOn, bonEncode, bonDecode, isEmail, mailtoUrl, parse, vatPart, normalizeLink, migrateCatalog, ppEmbeds, paypalUrl, calcPay, cashSeries, payTotals, enc, wrapText, makePdf, parseCsv, parseExport, combineExports, mergedCsv, mergedLines, sha256, auditNext, auditVerify, dayKey, dayLabel, closingLines, verfahrenLines };
});
