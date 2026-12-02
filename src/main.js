import data from './data/surnames.json';
import { buildIndex, search } from './search.js';
import { renderExplainer } from './explainer.js';
import { STATUS } from './research.js';

const { meta, entries, groups } = data;
entries.forEach((e, i) => (e.order = i));
const index = buildIndex(entries);

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NE_DIGITS = '०१२३४५६७८९';
const neNum = (n) => String(n).replace(/\d/g, (d) => NE_DIGITS[d]);
const fmt = (n) => n.toLocaleString('en-US');
const pdfAt = (page) => `${meta.pdf_url}#page=${page}`;

document.querySelectorAll('[data-pdf-link]').forEach((a) => (a.href = meta.pdf_url));

/* ---------------- status strip ---------------- */
$('#status').innerHTML = `<span class="status__tag">Update · 15 Mangsir 2083</span><span class="status__text">${STATUS.short}</span><span class="status__more">What that means →</span>`;

/* ---------------- stats ---------------- */
const uniqueNames = new Set(entries.map((e) => e._ne)).size;
const communities = groups.filter((g) => !g.shared).length;
$('#stats').innerHTML = [
  ['Entries on the list', fmt(entries.length)],
  ['Distinct spellings', fmt(uniqueNames)],
  ['Named communities', communities],
  ['Gazette pages', meta.pdf_pages],
].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

/* ---------------- typewriter placeholder ---------------- */
const input = $('#q');
const ghost = $('#ghost');
const samples = ['Bishwokarma', 'Pariyar', 'Sarki', 'परियार', 'Mahara', 'Gandarbha', 'Badi', 'Ram', 'Paswan', 'Sunar'];
let ghostTimer;
function runGhost() {
  let i = 0, j = 0, deleting = false;
  const tick = () => {
    if (input.value) { ghost.textContent = ''; ghost.style.display = 'none'; return; }
    ghost.style.display = '';
    const word = samples[i % samples.length];
    j += deleting ? -1 : 1;
    ghost.textContent = word.slice(0, j);
    let delay = deleting ? 45 : 95;
    if (!deleting && j === word.length) { deleting = true; delay = 1600; }
    else if (deleting && j === 0) { deleting = false; i++; delay = 350; }
    ghostTimer = setTimeout(tick, delay);
  };
  tick();
}
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  ghost.textContent = 'e.g. Bishwokarma';
} else runGhost();
input.addEventListener('input', () => {
  if (input.value) ghost.style.display = 'none';
  else { clearTimeout(ghostTimer); runGhost(); }
});

/* ---------------- result rendering ---------------- */
const resultEl = $('#result');

function entryRow(e) {
  const g = groups.find((x) => x.id === e.group);
  const shared = g?.shared;
  return `
  <li class="entry ${shared ? 'entry--shared' : ''}">
    <div>
      <p class="entry__path">${esc(e.region)} <span class="ne" lang="ne">(${esc(e.region_ne)})</span> · group ${g.number}</p>
      <p class="entry__community">${esc(g.title)} <span class="ne" lang="ne">${esc(g.title_ne_short)}</span></p>
    </div>
    <dl class="entry__refs">
      <div class="ref"><dt>Serial</dt><dd>${e.serial}<small>${neNum(e.serial)}</small></dd></div>
      <div class="ref"><dt>PDF page</dt><dd>${e.pdf_page}<small>of ${meta.pdf_pages}</small></dd></div>
      <div class="ref"><dt>Gazette p.</dt><dd>${e.gazette_page}<small>${neNum(e.gazette_page)}</small></dd></div>
    </dl>
    ${e.ndc_suspend ? `<p class="entry__note entry__note--suspend"><strong>Recommended for suspension.</strong> On 9 Mangsir 2083 (≈25 Nov 2026) the National Dalit Commission asked the government to suspend the surname <span lang="ne" class="ne">${esc(e.ne)}</span> (item ${e.ndc_suspend.join(' & ')} of its schedule, which names surnames, not groups). <a href="${meta.suspension_source}" target="_blank" rel="noopener">Read the notice ↗</a></p>` : ''}
    ${e.uncertain ? `<p class="entry__note entry__note--uncertain">This entry (<span lang="ne" class="ne">${esc(e.ne)}</span>) is hard to read in the scanned gazette. We've given our best reading; please check the page scan yourself.</p>` : ''}
    ${shared ? `<p class="entry__note entry__note--shared">This group is surnames <strong>also widely used by non-Dalit families</strong>. The gazette lists it because some Dalit families carry it too — the surname alone says nothing about any particular person.</p>` : ''}
    <div class="entry__actions">
      <button class="btn" type="button" data-view-page="${e.pdf_page}">See the page scan</button>
      <a class="btn btn--ghost" href="${pdfAt(e.pdf_page)}" target="_blank" rel="noopener">Official PDF, p.${e.pdf_page} ↗</a>
    </div>
  </li>`;
}

function chips(list) {
  return `<div class="chips">${list
    .map((s) => `<button class="chip" type="button" data-q="${esc(s.en)}">${esc(s.en)} <span class="ne" lang="ne">${esc(s.ne)}</span>${s.count > 1 ? `<small>×${s.count}</small>` : ''}</button>`)
    .join('')}</div>`;
}

let lastSig = '';
function render(res) {
  if (!res) { resultEl.innerHTML = ''; lastSig = ''; return; }
  const sig = res.query.toLowerCase() + '|' + res.hits.map((h) => h.order).join(',');
  if (sig === lastSig) return;
  lastSig = sig;

  const { hits, suggestions } = res;
  const foot = `<p class="clip__foot">Transcribed from the scanned gazette — if in doubt, check the <a href="${meta.pdf_url}" target="_blank" rel="noopener">official PDF</a>. Read <a href="#explainer">what the list means</a> before drawing conclusions.</p>`;

  if (!hits.length) {
    resultEl.innerHTML = `
    <div class="clip">
      <div class="clip__head">
        <div>
          <p class="clip__label">You searched</p>
          <p class="clip__name">${esc(res.query)}</p>
        </div>
        <span class="verdict-tag verdict-tag--none">Not on the list</span>
      </div>
      <p class="clip__verdict"><strong>No surname on the gazetted list matches “${esc(res.query)}”.</strong>
      ${suggestions.length ? 'But spellings drift a lot between Nepali and English — maybe one of these is what you meant?' : 'Try a different English spelling, or type it in नेपाली.'}</p>
      ${suggestions.length ? `<div class="suggest"><p class="suggest__label">Did you mean…</p>${chips(suggestions)}</div>` : ''}
      ${foot}
    </div>`;
    return;
  }

  const allShared = hits.every((h) => groups.find((g) => g.id === h.group)?.shared);
  const anyShared = hits.some((h) => groups.find((g) => g.id === h.group)?.shared);
  const neForms = [...new Set(hits.map((h) => h.ne))];
  const display = hits[0].en;
  const stamp = allShared
    ? `<span class="verdict-tag verdict-tag--shared">Listed · shared surname</span>`
    : `<span class="verdict-tag verdict-tag--listed">On the list</span>`;

  const n = hits.length;
  const verdict = allShared
    ? `<strong>Yes, it's on the list, in a “shared surname” group.</strong> ${esc(display)} is listed as a surname that both Dalit and non-Dalit families use. Being listed here doesn't tell anyone your caste.`
    : `<strong>Yes. ${esc(display)} appears on the list${n > 1 ? ` ${n} times` : ''}.</strong> ${n > 1 ? 'More than one community uses it, so it is listed under each of them.' : 'Here is exactly where.'}${anyShared ? ' One of the listings is in a “shared surname” group.' : ''}`;

  resultEl.innerHTML = `
  <div class="clip">
    <div class="clip__head">
      <div>
        <p class="clip__label">${hits[0].en.toLowerCase() === res.query.toLowerCase() || /[ऀ-ॿ]/.test(res.query) ? 'Found' : `Found — matched “${esc(res.query)}” to`}</p>
        <p class="clip__name">${esc(display)}</p>
        <p class="clip__ne" lang="ne">${neForms.map(esc).join(' · ')}</p>
      </div>
      ${stamp}
    </div>
    <p class="clip__verdict">${verdict}</p>
    <ul class="entries">${hits.map(entryRow).join('')}</ul>
    ${suggestions.length ? `<div class="suggest"><p class="suggest__label">Similar-sounding names on the list</p>${chips(suggestions.slice(0, 5))}</div>` : ''}
    ${foot}
  </div>`;
}

/* ---------------- query wiring ---------------- */
let debounce;
function run(q, { push = true } = {}) {
  render(search(index, q));
  if (push) {
    // the hash never reaches any server, so searches stay private
    const h = q.trim() ? '#q=' + encodeURIComponent(q.trim()) : ' ';
    history.replaceState(null, '', h === ' ' ? location.pathname : h);
  }
}
input.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(() => run(input.value), 160);
});
$('#search-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  clearTimeout(debounce);
  lastSig = '';
  run(input.value);
});

function setQuery(q, scroll = true) {
  input.value = q;
  ghost.style.display = 'none';
  lastSig = '';
  run(q);
  if (scroll) {
    $('#check').scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => resultEl.scrollIntoView({ behavior: 'smooth', block: 'center' }), 350);
  }
}

document.addEventListener('click', (ev) => {
  const chip = ev.target.closest('[data-q]');
  if (chip) {
    ev.preventDefault();
    const inHero = chip.closest('#result');
    setQuery(chip.dataset.q, !inHero);
    if (inHero) resultEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return;
  }
  const v = ev.target.closest('[data-view-page]');
  if (v) openViewer(+v.dataset.viewPage);
});

function fromHash() {
  const m = location.hash.match(/^#q=(.+)$/);
  if (m) { const q = decodeURIComponent(m[1]); input.value = q; ghost.style.display = 'none'; run(q, { push: false }); }
}
window.addEventListener('hashchange', fromHash);
fromHash();

/* ---------------- page viewer ---------------- */
const viewer = $('#page-viewer');
function openViewer(page) {
  const g = entries.find((e) => e.pdf_page === page)?.gazette_page;
  $('#viewer-title').textContent = `PDF page ${page} of ${meta.pdf_pages} · Gazette page ${g ?? ''}`;
  $('#viewer-img').src = `/pages/page-${String(page).padStart(2, '0')}.webp`;
  $('#viewer-img').alt = `Scan of gazette PDF page ${page}`;
  $('#viewer-pdf').href = pdfAt(page);
  viewer.showModal();
}
viewer.addEventListener('click', (ev) => {
  if (ev.target === viewer || ev.target.closest('[data-close]')) viewer.close();
});

/* ---------------- browse ---------------- */
const regions = [...new Map(groups.map((g) => [g.region, g])).values()].map((g) => ({
  region: g.region, region_ne: g.region_ne,
  count: entries.filter((e) => e.region === g.region).length,
}));
const tabs = $('#region-tabs');
const body = $('#browse-body');

function renderRegion(r) {
  tabs.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-selected', t.dataset.region === r));
  const gs = groups.filter((g) => g.region === r);
  body.innerHTML = gs.map((g) => {
    const es = entries.filter((e) => e.group === g.id);
    const pages = [...new Set(es.map((e) => e.pdf_page))];
    return `
    <details class="group">
      <summary>
        <span class="group__num">${String(g.number).padStart(2, '0')}</span>
        <span class="group__name">${esc(g.title)} <span class="ne" lang="ne">${esc(g.title_ne_short)}</span></span>
        <span class="group__count">${es.length}</span>
        <svg class="group__chev" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="2"/></svg>
      </summary>
      <p class="group__meta">${g.shared ? 'Surnames shared with non-Dalit communities. ' : ''}<span lang="ne" class="ne">${esc(g.title_ne)}</span> — PDF page${pages.length > 1 ? 's' : ''} ${pages.join('–')}</p>
      <ol class="names">
        ${es.map((e) => `<li><button type="button" data-q="${esc(e.en)}"><span class="n">${e.serial}</span><span class="en">${esc(e.en)}</span><span class="ne" lang="ne">${esc(e.ne)}</span></button></li>`).join('')}
      </ol>
    </details>`;
  }).join('');
}
tabs.innerHTML = regions.map((r) => `<button class="tab" role="tab" data-region="${esc(r.region)}">${esc(r.region)}<span class="ne" lang="ne">${esc(r.region_ne)}</span><small>${r.count}</small></button>`).join('');
tabs.addEventListener('click', (ev) => { const t = ev.target.closest('.tab'); if (t) renderRegion(t.dataset.region); });
renderRegion(regions[0].region);

/* ---------------- explainer ---------------- */
renderExplainer({ meta, entries, groups });
