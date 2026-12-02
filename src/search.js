// Surname search: phonetic keys, Devanagari transliteration, fuzzy suggestions.
// Everything runs in the browser — nothing typed here is ever sent anywhere.

/* ---------- Devanagari → Latin (simple, surname-oriented) ---------- */

const VOWELS = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri',
  'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
};
const MATRAS = {
  'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
};
const CONS = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'w', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
  'क़': 'k', 'ख़': 'kh', 'ग़': 'g', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh', 'फ़': 'f',
};
const HALANT = '्';
const NUKTA = '़';
const ANUSVARA = { 'ं': 'n', 'ँ': 'n', 'ः': 'h' };

export function hasDevanagari(s) {
  return /[ऀ-ॿ]/.test(s);
}

export function transliterate(ne) {
  const chars = [...ne.normalize('NFC')];
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    let c = chars[i];
    if (chars[i + 1] === NUKTA) { c += NUKTA; i++; }
    if (CONS[c] !== undefined) {
      out += CONS[c];
      const next = chars[i + 1];
      if (next === HALANT) { i++; continue; }
      if (MATRAS[next] !== undefined) { out += MATRAS[next]; i++; continue; }
      // inherent vowel; dropped at word end (Nepali schwa deletion)
      const atEnd = next === undefined || !/[ऀ-ॿ]/.test(next);
      if (!atEnd) out += 'a';
      continue;
    }
    if (VOWELS[c] !== undefined) { out += VOWELS[c]; continue; }
    if (ANUSVARA[c] !== undefined) { out += ANUSVARA[c]; continue; }
    if (/\s|-/.test(c)) { out += c; continue; }
    // drop anything else (zwj, punctuation, digits)
  }
  return out;
}

/* ---------- phonetic key ---------- */

// Collapses the spelling differences Nepalis routinely make when writing
// surnames in English: Bishwokarma / Biswakarma / Vishwakarma, Pariyaar / Pariyar,
// Chhetri / Chetri, Thapa / Tapa, etc.
export function phoneticKey(input) {
  let s = (hasDevanagari(input) ? transliterate(input) : input)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z]/g, '');
  const rules = [
    [/chh/g, 'c'], [/ch/g, 'c'], [/ksh/g, 'ks'], [/x/g, 'ks'],
    [/sh/g, 's'], [/ph/g, 'f'], [/q/g, 'k'], [/z/g, 'j'],
    [/([kgtdbjcr])h/g, '$1'],
    [/[vw]/g, 'b'],
    [/ee/g, 'i'], [/oo/g, 'u'], [/aa/g, 'a'], [/ou/g, 'au'],
    [/y([^aeiou]|$)/g, 'i$1'],
    [/(.)\1+/g, '$1'],
    [/([aeiou])h$/g, '$1'],
  ];
  for (const [re, rep] of rules) s = s.replace(re, rep);
  return s;
}

// Even looser: vowels mostly don't matter (Bishwokarma vs Bishwakarma).
function skeleton(key) {
  return key[0] + key.slice(1).replace(/[aeiou]/g, '');
}

/* ---------- edit distance (Damerau, optimal string alignment) ---------- */

export function distance(a, b, max = 4) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

/* ---------- index ---------- */

const stripNe = (s) => s.normalize('NFC').replace(/[‌‍\s]/g, '');

export function buildIndex(entries) {
  // A "name" groups every entry that shares the same primary English spelling,
  // because the same surname can be listed under more than one community.
  const byKey = new Map(); // phonetic key -> Set(entry idx)
  const names = new Map(); // display name -> { display, ne:Set, keys:Set, entries:[] }

  entries.forEach((e, idx) => {
    const spellings = new Set([e.en, ...(e.variants || []), transliterate(e.ne)]);
    const keys = new Set([...spellings].map(phoneticKey).filter(Boolean));
    e._keys = keys;
    e._ne = stripNe(e.ne);
    for (const k of keys) {
      if (!byKey.has(k)) byKey.set(k, new Set());
      byKey.get(k).add(idx);
    }
    const nm = e.en;
    if (!names.has(nm)) names.set(nm, { display: nm, ne: new Set(), keys: new Set(), entries: [] });
    const n = names.get(nm);
    n.ne.add(e.ne);
    keys.forEach((k) => n.keys.add(k));
    n.entries.push(idx);
  });

  const nameList = [...names.values()].map((n) => ({
    ...n,
    keyList: [...n.keys],
    skel: [...n.keys].map(skeleton),
  }));

  return { entries, byKey, nameList };
}

export function search(index, raw, { maxSuggestions = 6 } = {}) {
  const q = raw.trim();
  if (!q) return null;

  const { entries, byKey, nameList } = index;
  let hits = [];

  if (hasDevanagari(q)) {
    const nq = stripNe(q);
    hits = entries.filter((e) => e._ne === nq);
  }
  const key = phoneticKey(q);
  if (!hits.length && key) {
    hits = [...(byKey.get(key) || [])].map((i) => entries[i]);
  }

  // sort hits by document order
  hits.sort((a, b) => a.pdf_page - b.pdf_page || a.order - b.order);

  // Suggestions: closest-sounding listed names that aren't the hit itself.
  const hitNames = new Set(hits.map((h) => h.en));
  const sk = key ? skeleton(key) : '';
  const tol = key.length <= 3 ? 1 : key.length <= 6 ? 2 : 3;
  const scored = [];
  if (key) {
    for (const n of nameList) {
      if (hitNames.has(n.display)) continue;
      let best = Infinity;
      for (const k of n.keyList) best = Math.min(best, distance(key, k, tol + 1));
      let score = best;
      if (n.skel.includes(sk) && sk.length >= 3) score = Math.min(score, 1.5);
      const prefix = key.length >= 3 && n.keyList.some((k) => k.startsWith(key));
      if (prefix) score = Math.min(score, 2.5);
      if (score <= tol + 0.5) {
        // gentle bias toward names of similar length
        const lenGap = Math.abs(n.keyList[0].length - key.length) * 0.05;
        scored.push({ name: n, score: score + lenGap });
      }
    }
  }
  scored.sort((a, b) => a.score - b.score || a.name.display.localeCompare(b.name.display));
  const pool = hits.length ? scored.filter((s) => s.score <= 1.7) : scored;
  const suggestions = pool.slice(0, maxSuggestions).map((s) => ({
    en: s.name.display,
    ne: [...s.name.ne][0],
    count: s.name.entries.length,
  }));

  return { query: q, key, hits, suggestions };
}
