// Controlli sulla scheda arena/docs/benchmark.md (P2 / P2-REV).
// node --test arena/docs.test.mjs  (nessuna dipendenza)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const DOC = readFileSync(new URL('./docs/benchmark.md', import.meta.url), 'utf8');
// Link inline, con al più una coppia di parentesi dentro l'URL.
const LINK = /\[[^\]]*\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g;
// Qualsiasi URL nel testo grezzo (inline, nudo, autolink, a riferimento).
const RAW = /https?:\/\/(?:[^\s()<>\]|"]|\([^()\s]*\))+/g;
const ESITI = ['confermata', 'parziale', 'non sostenuta', 'non raggiungibile', 'non verificata'];
const LETTA = /(?<!non )\b(lett|consultat|verificat)[ao]\b/i;
const SERVIZIO = ['Esperimenti', 'Revisione'];
const REVISIONE = 'Revisione P2-REV';

const norm = (u) => u.replace(/[.,;:]+$/, '').replace(/\/+$/, '').toLowerCase();
const links = (text) => [...text.matchAll(LINK)].map((m) => m[1]);
const rawUrls = (text) => [...text.matchAll(RAW)].map((m) => m[0]);

function sezioni(text) {
  const out = new Map();
  let titolo = null;
  for (const riga of text.split('\n')) {
    if (riga.startsWith('## ')) { titolo = riga.slice(3).trim(); out.set(titolo, []); }
    else if (titolo) out.get(titolo).push(riga);
  }
  for (const [k, v] of out) out.set(k, v.join('\n'));
  return out;
}

function sezioneRevisione() {
  for (const [titolo, corpo] of sezioni(DOC)) if (titolo.startsWith(REVISIONE)) return corpo;
  return null;
}

// Testo fuori dalla sezione di revisione, diviso in blocchi (punto elenco o paragrafo).
function blocchiFuoriRevisione() {
  const out = [];
  let dentro = false;
  for (const riga of DOC.split('\n')) {
    if (riga.startsWith('## ')) dentro = riga.slice(3).trim().startsWith(REVISIONE);
    if (dentro) continue;
    if (/^\s*([-*]|\d+\.)\s/.test(riga) || riga.startsWith('#') || !out.length || riga.trim() === '') out.push(riga);
    else out[out.length - 1] += '\n' + riga;
  }
  return out;
}

// Righe dati della tabella di revisione: { urls, esito, nota }
function righeTabella() {
  const righe = (sezioneRevisione() ?? '').split('\n').filter((r) => r.trim().startsWith('|'));
  return righe.slice(2) // intestazione e separatore
    .map((r) => r.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim()))
    .filter((c) => c.length >= 3)
    .map((c) => ({ urls: links(c[0]).map(norm), esito: c[1].toLowerCase(), nota: c[2] }));
}

test('(a) ogni URL del documento è https', () => {
  const tutti = rawUrls(DOC);
  assert.ok(tutti.length > 0, 'nessun URL trovato');
  for (const u of tutti) assert.match(u, /^https:\/\//, `URL non https: ${u}`);
});

test('(b) ogni sezione di contenuto contiene almeno un link', () => {
  const s = sezioni(DOC);
  for (const g of ['Poke2D Arena', 'Battlerite', 'Brawl Stars']) assert.ok(s.has(g), `manca "## ${g}"`);
  for (const [titolo, corpo] of s) {
    if (SERVIZIO.some((x) => titolo.startsWith(x))) continue;
    assert.ok(links(corpo).length > 0, `sezione "${titolo}" senza link`);
  }
});

test('(c) tabella di revisione con una riga per ogni URL del documento', () => {
  assert.ok(sezioneRevisione() !== null, `manca la sezione "## ${REVISIONE}"`);
  const righe = righeTabella();
  assert.ok(righe.length > 0, 'tabella di revisione vuota');
  for (const r of righe) {
    assert.ok(r.urls.length > 0, 'riga della tabella senza link alla fonte');
    assert.ok(ESITI.includes(r.esito), `esito non ammesso: "${r.esito}"`);
  }
  const coperti = new Set(righe.flatMap((r) => r.urls));
  for (const u of rawUrls(DOC)) assert.ok(coperti.has(norm(u)), `URL senza riga in tabella: ${u}`);
});

test('(d) esiti coerenti: niente contraddizioni, niente lettura dichiarata senza prova', () => {
  const esiti = new Map();
  for (const r of righeTabella()) {
    for (const u of r.urls) {
      if (!esiti.has(u)) esiti.set(u, new Set());
      esiti.get(u).add(r.esito);
    }
    if (r.esito === 'confermata' || r.esito === 'parziale') {
      assert.match(r.nota, /letta il \d{1,2}\/\d{1,2}\/\d{4}/i, `esito "${r.esito}" senza "letta il gg/mm/aaaa" per ${r.urls}`);
    }
  }
  for (const [u, set] of esiti) {
    assert.equal(set.size, 1, `esiti contraddittori per ${u}: ${[...set].join(', ')}`);
  }
  const nonLette = (u) => ['non verificata', 'non raggiungibile'].some((e) => esiti.get(u)?.has(e));
  const verificate = (u) => ['confermata', 'parziale'].some((e) => esiti.get(u)?.has(e));
  for (const blocco of blocchiFuoriRevisione()) {
    const us = rawUrls(blocco).map(norm);
    for (const u of us) {
      if (nonLette(u)) assert.doesNotMatch(blocco, LETTA, `${u} non verificata ma il testo la dà per letta`);
      if (verificate(u)) assert.doesNotMatch(blocco, /non riverificat/i, `${u} confermata in tabella ma "non riverificata" nel testo`);
    }
  }
});
