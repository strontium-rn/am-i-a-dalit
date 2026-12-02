// "What's up with the Dalit list?" — the explainer.
// Every factual claim here is either read directly off the gazette or cited to a source in SOURCES.
import { SOURCES, RESEARCH, STATUS, AS_OF, sup } from './research.js';

const fmt = (n) => n.toLocaleString('en-US');
const cite = (id) => sup(id);

export function renderExplainer({ meta, entries, groups }) {
  const count = (pred) => entries.filter(pred).length;
  const hill = count((e) => e.region === 'Hill Dalit');
  const madhesi = count((e) => e.region === 'Madhesi Dalit');
  const shared = count((e) => groups.find((g) => g.id === e.group).shared);
  const hillGroups = groups.filter((g) => g.region === 'Hill Dalit' && !g.shared);
  const madGroups = groups.filter((g) => g.region === 'Madhesi Dalit' && !g.shared);
  const ctx = { meta, cite, fmt, hill, madhesi, shared, total: entries.length, hillGroups, madGroups, groups, entries };

  const sections = [
    {
      id: 'status',
      q: 'First: is the list still in force?',
      html: `<div class="callout callout--status"><p class="callout__title">Status as of ${AS_OF}</p><p>${STATUS.html}</p></div>
        <p>The search on this site still shows the list as it was gazetted, because that is the document people are asking about. Surnames named in the Commission's 25 November suspension recommendation are marked in the results.</p>`,
    },
    {
      id: 'what',
      q: 'What is this list, exactly?',
      html: `
        <p>It is a two-part government notice published in the <strong>Nepal Gazette</strong> (<em>Nepal Rajpatra</em>), the official journal where the state publishes decisions that carry legal weight. Part one is a <strong>definition of who the Dalit community is</strong>. Part two is a <strong>list of the surnames used by Dalit communities</strong>, ${fmt(entries.length)} entries in all, sorted into named communities.</p>
        <p>The list is divided into two big sections:</p>
        <ul>
          <li><strong>Hill Dalit</strong> (<span lang="ne" class="ne">पहाडी दलित</span>): ${fmt(hill)} entries across ${hillGroups.length} communities: ${hillGroups.map((g) => g.title).join(', ')}.</li>
          <li><strong>Madhesi Dalit</strong> (<span lang="ne" class="ne">मधेसी दलित</span>): ${fmt(madhesi)} entries across ${madGroups.length} communities: ${madGroups.map((g) => g.title).join(', ')}.</li>
        </ul>
        <p>Each section ends with a special group: <strong>Dalit surnames that are the same as non-Dalit surnames</strong>. Those two groups hold ${fmt(shared)} entries, and they explain most of the "wait, <em>my</em> name is on it?" moments. There's more on that <a href="#shared">below</a>.</p>`,
    },
    {
      id: 'who',
      q: 'Who published it, and when?',
      html: `
        <p>The notice comes from the <strong>Government of Nepal, Council of Ministers</strong>. It was issued through the <strong>${meta.ministry}</strong> and signed “by order” by ${meta.signed_by}. In its own words, the Cabinet approved it <strong>on the recommendation of the National Dalit Commission</strong>:</p>
        <blockquote>
          The Government of Nepal, Council of Ministers, on the recommendation of the Dalit Commission, has approved the following details on the definition of the Dalit community and the listing of surnames, and decided to publish them in the Nepal Gazette.
          <span class="ne" lang="ne">नेपाल सरकार, मन्त्रिपरिषद्ले दलित आयोगको सिफारिसमा देहाय बमोजिम दलित समुदायको परिभाषा र थर सूचीकरण सम्बन्धी विवरण स्वीकृत गरी नेपाल राजपत्रमा प्रकाशन गर्ने निर्णय गरेकोले यो सूचना प्रकाशन गरिएको छ।</span>
          <cite>Nepal Rajpatra, Part 5, Vol. 76, No. 36 · ${meta.date_bs} B.S.</cite>
        </blockquote>
        <p>The gazette is dated <strong>${meta.date_bs} B.S.</strong> (8 Asoj 2083, around 24 September 2026). The National Dalit Commission then posted the scanned PDF on its website, and that copy is the one most people have been sharing.</p>
        ${RESEARCH.who || ''}`,
    },
    {
      id: 'definition',
      q: 'How does the government now define “Dalit”?',
      html: `
        <p>Section 1 of the notice sets out an official definition, published in the gazette on a Cabinet decision. It does not mention blood or birth. It describes a community by what was done to it, and by what it contributed:</p>
        <div class="definition">
          <p>“Dalit community” means the historical working community that was treated as <strong>untouchable</strong> in the past on the basis of the <em>varnashram</em> (caste) system; that was subjected to <strong>oppression, humiliation and exclusion</strong> from every sphere of the state, including the economic, political, socio-cultural, educational and employment spheres; and that has made an <strong>important contribution to building the nation</strong> through its labour, skill and art.</p>
          <p class="ne" lang="ne">दलित समुदाय भन्नाले विगतमा वर्णाश्रम व्यवस्थाका आधारमा अछूतको व्यवहार गरिएका, आर्थिक, राजनीतिक, सामाजिक-सांस्कृतिक, शैक्षिक, रोजगारी लगायत राज्यको समग्र क्षेत्रबाट उत्पीडन, अपमान, बहिष्करणमा पारिएका, श्रम, सीप र कलाका माध्यमबाट राज्य निर्माणमा महत्त्वपूर्ण योगदान पुर्‍याएका ऐतिहासिक श्रमजीवी समुदाय सम्झनुपर्छ।</p>
        </div>
        <p>Notice what that implies. Under this definition, being Dalit is about a <strong>community's history</strong>. It is not a label stamped on a person because of how their surname is spelled.</p>`,
    },
    {
      id: 'why',
      q: 'Why did the government publish it?',
      html: RESEARCH.why,
    },
    {
      id: 'means',
      q: 'So if my surname is on it, am I Dalit?',
      html: `
        <p><strong>Not automatically.</strong> The gazette notice is a list of surnames <em>used by</em> Dalit communities. It contains no rule that says “anyone with surname X is Dalit.” Nepali surnames cross caste lines all the time, and the gazette says so itself with its two “shared surname” groups.</p>
        <div class="isnt">
          <div class="yes">
            <h4>What the list is</h4>
            <ul>
              <li>An official record of surnames that Dalit communities use</li>
              <li>A reference point for government bodies, for example when checking eligibility for Dalit-targeted programmes</li>
              <li>A first-ever gazetted definition of the Dalit community</li>
            </ul>
          </div>
          <div class="no">
            <h4>What the list is not</h4>
            <ul>
              <li>A test of anyone's identity, ancestry or worth</li>
              <li>Proof on its own that a particular person is, or isn't, Dalit</li>
              <li>A licence to treat anyone differently. Caste discrimination is a crime</li>
            </ul>
          </div>
        </div>
        ${RESEARCH.means || ''}
        <div class="callout">
          <p class="callout__title">If you're here because someone sent you a screenshot</p>
          <p>A surname match is not a revelation about a person. Using this list to mock, exclude or “out” someone is caste-based discrimination. In Nepal that is punishable under the Caste-based Discrimination and Untouchability (Offence and Punishment) Act, 2068 (2011)${sup('ndc-press')}.</p>
        </div>`,
    },
    {
      id: 'shared',
      q: 'Why are names like Sharma, Thapa or Adhikari on it?',
      html: `
        <p>Both sections of the list end with a group the gazette titles <em lang="ne" class="ne">गैर दलितका थरसँग मिल्ने दलित समुदायका थरहरू</em>, which translates as <strong>“Dalit community surnames that match the surnames of non-Dalits.”</strong> The Hill section has ${fmt(entries.filter((e) => e.group === 'H8').length)} of them and the Madhesi section has ${fmt(entries.filter((e) => e.group === 'M21').length)}.</p>
        <p>The National Dalit Commission gives three historical reasons why surnames overlap${sup('ndc-appeal')}. Communities with a shared origin spread across regions while keeping the same names. People in power sometimes punished their own kin by stripping them of caste and cutting off shared food and water, so their descendants kept the family surname while being treated as Dalit. And many Dalit families changed their surnames to escape discrimination.</p>
        <p>So a name like Thapa, Adhikari, KC, Sharma, Yadav or Singh can belong to a Dalit family or to a non-Dalit family. The Commission says these two groups are surnames <strong>of non-Dalit communities</strong>, listed so that the Dalit families who also carry them aren't shut out of programmes meant for them${sup('ndc-appeal')}. <strong>It does not mean everyone with those surnames is Dalit.</strong></p>
        <p>On this site, a match in one of these groups gets a green <strong>“Listed · shared surname”</strong> label instead of the red “On the list” one, so the result can't be misread.</p>`,
    },
    {
      id: 'reactions',
      q: 'What are people saying about it?',
      html: RESEARCH.reactions,
    },
    {
      id: 'notlisted',
      q: 'My surname isn\'t on it, or I think there\'s a mistake',
      html: `
        <p>First, try other spellings. Nepali names are romanised in many different ways, so try typing it in Devanagari or tapping one of the “Did you mean” suggestions. Every entry on this site was transcribed by hand from the scanned gazette. ${entries.filter((e) => e.uncertain).length} entries were hard to read in the scan, and those are flagged when they come up in a search.</p>
        ${RESEARCH.notlisted || ''}
        <p>The <a href="${meta.pdf_url}" target="_blank" rel="noopener">official PDF</a> is always the final word. If this site and the PDF disagree, trust the PDF.</p>`,
    },
    {
      id: 'timeline',
      q: 'How did we get here?',
      html: RESEARCH.timeline,
    },
    {
      id: 'sources',
      q: 'Sources',
      html: `
        <p>This explainer relies on the gazette itself, the National Dalit Commission's own documents (each read in the original scan), and named news reports. Every link was checked on ${AS_OF}. Opinion pieces are labelled as opinion. We don't cite anonymous social-media posts.</p>
        <ol class="sources">
          ${SOURCES.map((s) => `<li id="src-${s.id}"><span class="outlet">${s.outlet}</span>, <a href="${s.url}" target="_blank" rel="noopener">${s.title}</a> <span class="date">${s.date || ''}</span></li>`).join('')}
        </ol>`,
    },
  ].filter((s) => s.html);

  document.getElementById('explainer-sub').textContent =
    'A plain-language guide to the gazette notice: what it says, why it exists, and what it does and doesn\'t mean for you. Sourced and dated.';

  document.getElementById('toc').innerHTML = `<ol>${sections.map((s) => `<li><a href="#${s.id}">${s.q}</a></li>`).join('')}</ol>`;
  document.getElementById('explainer-body').innerHTML = sections
    .map((s, i) => `<section id="${s.id}"><h3><span class="q-num">${String(i + 1).padStart(2, '0')} / ${String(sections.length).padStart(2, '0')}</span>${s.q}</h3>${typeof s.html === 'function' ? s.html(ctx) : s.html}</section>`)
    .join('');

  // highlight current question in the TOC
  const links = [...document.querySelectorAll('#toc a')];
  const io = new IntersectionObserver((items) => {
    items.forEach((it) => {
      if (it.isIntersecting) {
        links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + it.target.id));
      }
    });
  }, { rootMargin: '-30% 0px -60% 0px' });
  document.querySelectorAll('#explainer-body section').forEach((s) => io.observe(s));
}

export { cite };
