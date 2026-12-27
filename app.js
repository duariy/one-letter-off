const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const calm = matchMedia('(prefers-reduced-motion: reduce)'), plural = (n, w) => n.toLocaleString('en') + ' ' + w + (n === 1 ? '' : 's');
const COLOUR = { same: '#cfd8e8', swap: '#5b7bd5', stop: '#e2452b', shift: '#b07a10' };
const SAYS = { same: 'Nothing changes', swap: 'One block swaps', stop: 'Cut short', shift: 'Everything after shifts' };
const BEAD = { oily: ['#f3c969', 'avoids water'], water: ['#9fd3c7', 'mixes with water'], minus: ['#f2a08f', 'negative charge'], plus: ['#a9b8f0', 'can carry a positive charge'], special: ['#d5cbe6', 'special shape'] };
let g, change, quiz = null, score = [0, 0], turn = 0;

/* Picking a gene */
const tabs = () => $('tabs').innerHTML = Object.keys(GENES).map(s => `<button type="button" data-g="${esc(s)}" aria-pressed="${g && s === g.symbol}">${esc(s)}</button>`).join('');
function openGene(sym, text) {
  g = GENES[sym]; quiz = null; $('seen').checked = false; $('msg').textContent = ''; $('seenBox').hidden = !g.seen; tabs();
  const t = allTypos(g.seq), third = t.bySpot[2], blocks = g.seq.length / 3 - 1;
  $('about').innerHTML = `<b>${esc(g.symbol)}</b> ${esc(g.makes[0].toLowerCase() + g.makes.slice(1))} It’s ${g.seq.length.toLocaleString('en')} letters long and builds a protein of ${blocks} blocks.`;
  $('key').innerHTML = [['same', 'change nothing in the protein'], ['swap', 'swap one block'], ['stop', 'cut it short']].map(([k, w]) => `<li style="--c:${COLOUR[k]}"><b>${t.count[k].toLocaleString('en')}</b>${w}</li>`).join('');
  $('how').textContent = `Each small square of nine is one three-letter word, with a column for each letter. See the pale stripes? Changing the third letter does nothing ${Math.round(third.same / (third.same + third.swap + third.stop) * 100)}% of the time here.`;
  $('scroll').scrollTop = 0;
  pick(fromName(g.seq, text || g.famous || '') || t.list.find(x => x.kind === 'swap'));
}
async function otherGene(sym, text) {
  sym = sym.trim().toUpperCase(); if (GENES[sym]) return openGene(sym, text);
  if (!/^[A-Z0-9-]{1,15}$/.test(sym)) return $('msg').textContent = 'Type a gene’s short name, like PAH or BRCA1.';
  const mine = ++turn; $('msg').textContent = `Looking up ${sym} on Ensembl…`;
  let why = '';
  try {
    const ask = async p => { const r = await fetch('https://rest.ensembl.org/' + p + 'content-type=application/json', { signal: AbortSignal.timeout(15000) }); if (r.status === 400 || r.status === 404) throw Error('unknown'); if (!r.ok) throw Error('down'); return r.json(); };
    const info = await ask(`lookup/symbol/homo_sapiens/${sym}?`);
    if (info.biotype !== 'protein_coding') why = `${sym} doesn’t make a protein, so there’s nothing to read here.`;
    else {
      const seq = (await ask(`sequence/id/${info.canonical_transcript.split('.')[0]}?type=cds;`)).seq; why = problem(sym, seq);
      if (!why) GENES[sym] = { symbol: sym, transcript: info.canonical_transcript, seq, makes: 'makes ' + (info.description || 'a protein').replace(/\s*\[.*$/, '') + '.' };
    }
  } catch (e) { why = e.message === 'unknown' ? `Ensembl doesn’t know a human gene called ${sym}.` : 'Ensembl isn’t answering right now. The six genes above still work.'; }
  if (mine !== turn) return;
  if (why) $('msg').textContent = why; else { $('sym').value = ''; openGene(sym, text); }
}

/* The map */
let box = {};
function layout() {
  const w = $('scroll').clientWidth, words = g.seq.length / 3 - 2, room = innerWidth > 940 ? 350 : 380, gutter = 34, floor = innerWidth > 940 ? 6 : 7;
  for (let s = 13; ; s--) {
    const gap = Math.max(3, Math.round(s * .45)), size = s * 3 + gap; let per = Math.floor((w - gutter - 2) / size); if (per > 10) per -= per % 5;
    const rows = Math.ceil(words / per);
    if (rows * size <= room || s <= floor) return box = { s, size, per, rows, gutter, w: gutter + per * size, h: rows * size + 4 };
  }
}
const place = (at, row) => { const i = Math.floor((at - 1) / 3) - 1, { s, size, per, gutter } = box; return [gutter + (i % per) * size + (at - 1) % 3 * s, 2 + Math.floor(i / per) * size + row * s]; };
const others = at => [...'ACGT'].filter(l => l !== g.seq[at - 1]);
function drawMap() {
  layout(); const c = $('map'), d = devicePixelRatio || 1, x = c.getContext('2d'), { s, w, h, per, size, rows } = box, only = $('seen').checked, hide = quiz && !quiz.done;
  c.width = w * d; c.height = h * d; c.style.width = w + 'px'; c.style.height = h + 'px'; x.scale(d, d);
  allTypos(g.seq).list.forEach((t, i) => { const [a, b] = place(t.at, i % 3);
    x.fillStyle = hide ? '#dfe4ee' : only && !g.seen[name(g.seq, t)] ? '#f1f3f7' : COLOUR[t.kind]; x.fillRect(a, b, s - 1, s - 1); });
  x.fillStyle = '#56607a'; x.font = '12px "Schibsted Grotesk",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'right';
  for (let r = 0; r < rows; r++) x.fillText(r * per + 2, box.gutter - 8, r * size + s * 1.5 + 2);
  const sub = change.type === 'sub', [a, b] = place(change.at, sub ? others(change.at).indexOf(change.to) : 0);
  x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(a - 1.5, b - 1.5, s + 2, (sub ? s : s * 3) + 2); x.strokeStyle = '#15203b'; x.lineWidth = 2.5; x.strokeRect(a - 1.5, b - 1.5, s + 2, (sub ? s : s * 3) + 2);
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Map of ${allTypos(g.seq).list.length} possible one-letter changes in ${g.symbol}. Use the letter buttons next to it to pick one.`);
}
function fromPoint(e) {
  const r = $('map').getBoundingClientRect(), { s, size, per, gutter } = box, px = e.clientX - r.left - gutter, py = e.clientY - r.top - 2, col = Math.floor(px / size), row = Math.floor(py / size);
  if (px < 0 || py < 0 || col >= per) return null;
  const i = row * per + col; if (i >= g.seq.length / 3 - 2) return null;
  const at = (i + 1) * 3 + Math.min(2, Math.floor((px - col * size) / s)) + 1;
  return { type: 'sub', at, to: others(at)[Math.min(2, Math.floor((py - row * size) / s))] };
}
function keepInView() { const [, y] = place(change.at, 0), b = $('scroll'); if (y < b.scrollTop) b.scrollTop = y - 10; else if (y + box.size > b.scrollTop + b.clientHeight) b.scrollTop = y + box.size - b.clientHeight + 10; }

/* The change you picked */
function pick(c) {
  if (!c || !allowed(g.seq, c)) return;
  change = c; turn++; drawMap(); keepInView(); drawEdit(); drawResult(); people(); play();
  if (!quiz) history.replaceState(null, '', '#' + g.symbol + '-' + name(g.seq, c));
}
function drawEdit() {
  const { type, at, to } = change, start = Math.floor((at - 1) / 3) * 3 + 1, block = (start + 2) / 3, was = document.activeElement && document.activeElement.dataset.k;
  if (quiz) $('edit').innerHTML = `<div class="top"><h2>What happens?</h2><span>${score[1] ? `${score[0]} of ${score[1]} right` : ''}</span></div>`;
  else {
    const b = (k, label, on, off, title) => `<button type="button" data-k="${k}" aria-pressed="${on}" ${off ? 'disabled' : ''} ${title ? `aria-label="${title}"` : ''}>${label}</button>`;
    $('edit').innerHTML = `<div class="top"><h2>Word ${block}</h2><button type="button" class="solid" data-k="quiz">Quiz me</button></div>
      <div class="word"><button type="button" class="step" data-k="prev" aria-label="Word before" ${block <= 2 ? 'disabled' : ''}>‹</button>${[0, 1, 2].map(i => `<button type="button" class="let" data-k="at${start + i}" aria-pressed="${start + i === at}" aria-label="Letter ${start + i}, ${g.seq[start + i - 1]}">${g.seq[start + i - 1]}</button>`).join('')}<button type="button" class="step" data-k="next" aria-label="Word after" ${start + 3 > g.seq.length - 3 ? 'disabled' : ''}>›</button></div>
      <div class="opts"><span>Swap it for</span><div>${[...'ACGT'].map(l => b('sub' + l, l, type === 'sub' && to === l, l === g.seq[at - 1])).join('')}</div>
      <span>Add after it</span><div>${[...'ACGT'].map(l => b('ins' + l, l, type === 'ins' && to === l, false, `Add ${l} after it`)).join('')}</div>
      <span>Or</span><div>${b('del', 'Delete it', type === 'del')}</div></div>`;
  }
  if (was) { const e = document.querySelector(`[data-k="${was}"]`); if (e && !e.disabled) e.focus({ preventScroll: true }); }
}
function describe() { const { type, at, to } = change, l = g.seq[at - 1]; return type === 'sub' ? `Letter ${at} changes from ${l} to ${to}` : type === 'del' ? `Letter ${at}, ${l === 'A' ? 'an' : 'a'} ${l}, goes missing` : `${to === 'A' ? 'An' : 'A'} ${to} slips in after letter ${at}`; }
function explain(o) {
  const w = word(g.seq, change.at), a = o.before[o.block - 1], full = x => BLOCKS[x][1], total = o.before.length;
  const code = w2 => `<span class="code">${w2}</span>`, w2 = change.type === 'sub' ? word(apply(g.seq, change), change.at) : '';
  if (o.kind === 'same') return `${code(w)} and ${code(w2)} both mean ${full(a)}, so the protein comes out the same.`;
  if (o.kind === 'stop') return `${code(w)} means ${full(a)} but ${code(w2)} means stop. The protein ends after ${plural(o.after.length, 'block')} instead of ${total}. In real cells, messages with an early stop are often thrown away.`;
  if (o.kind === 'swap') { const b = o.after[o.block - 1], same = trait(a) === trait(b); return `Block ${o.block} goes from ${full(a)} to ${full(b)}. ${same ? `Both are the same kind of block (each ${trait(a)}), so this is a smaller change.` : `${full(a).replace(/^./, c => c.toUpperCase())} ${trait(a)}, while ${full(b)} ${trait(b)}.`}`; }
  if (o.first > o.before.length) return 'The blocks stay the same but the usual stop signal is missed, so the protein would run on too long.';
  return `Every word after it is now one letter off. The blocks change from number ${o.first} on${o.early ? `, and then it hits a stop. That leaves ${plural(o.after.length, 'block')} instead of ${total}.` : o.stopped ? `, and it stops after ${plural(o.after.length, 'block')} instead of ${total}.` : ', and the usual stop signal is missed.'}`;
}
function drawResult(right) {
  const o = outcome(g.seq, change);
  if (quiz && !quiz.done) {
    $('result').innerHTML = `<p><b>${describe()}</b> in ${esc(g.symbol)}. The word <span class="code">${word(g.seq, change.at)}</span> means ${BLOCKS[o.before[o.block - 1]][1]}${change.type === 'sub' ? ` and turns into <span class="code">${word(apply(g.seq, change), change.at)}</span>` : ''}.</p>
      <div class="guess">${Object.entries(SAYS).map(([k, t]) => `<button type="button" data-guess="${k}">${t}</button>`).join('')}</div><button type="button" class="quiet" data-guess="leave">Back to the map</button>`; return;
  }
  const verdict = quiz ? `<p><b>${right ? 'Yes, you got it.' : 'Not this time.'}</b></p>` : '';
  $('result').innerHTML = `${verdict}<h3 style="--c:${COLOUR[o.kind]}">${SAYS[o.kind]}</h3><p>${describe()}.</p><p>${explain(o)}</p>${g.note && !quiz && name(g.seq, change) === g.famous ? `<p>${esc(g.note)}</p>` : ''}
    ${quiz ? '<div class="acts"><button type="button" class="solid" data-guess="next">Next one</button><button type="button" class="quiet" data-guess="leave">Back to the map</button></div>' : ''}`;
}
/* Quiz: every kind of answer comes up equally often, so "one block swaps" isn't always the safe guess. */
function ask() {
  const kinds = Object.keys(SAYS), k = kinds[Math.floor(Math.random() * 4)], one = l => l[Math.floor(Math.random() * l.length)]; quiz = { done: false };
  if (k === 'shift') { const at = 4 + Math.floor(Math.random() * (g.seq.length - 6)); pick(Math.random() < .5 ? { type: 'del', at } : { type: 'ins', at, to: one('ACGT') }); }
  else pick(one(allTypos(g.seq).list.filter(t => t.kind === k)));
}
function guess(k) {
  if (k === 'leave') { quiz = null; return pick(change); }
  if (k === 'next') return ask();
  const right = k === outcome(g.seq, change).kind; score[1]++; if (right) score[0]++; quiz.done = true;
  turn++; drawMap(); drawEdit(); drawResult(right); people(); play(); const n = document.querySelector('[data-guess=next]'); n.focus({ preventScroll: true });
}

/* Has it been seen in people? The group comes from my saved list, the details come live from ClinVar. */
const CALL = { linked: 'Linked to disease', likely: 'Probably linked to disease', unsure: 'Not enough evidence to say', fine: 'Not thought to cause disease', mixed: 'Labs disagree on this one', other: 'On record without a clear answer' };
function group(call) { const c = call.toLowerCase(); return c.includes('conflicting') ? 'mixed' : c.startsWith('pathogenic') ? 'linked' : c.startsWith('likely pathogenic') ? 'likely' : c.includes('uncertain') ? 'unsure' : /^(likely )?benign/.test(c) ? 'fine' : 'other'; }
function review(r = '') { r = r.toLowerCase(); return r.includes('expert panel') || r.includes('guideline') ? 'Reviewed by an expert panel.' : r.includes('conflicting') ? 'Different labs gave different answers.' : r.includes('multiple') ? 'More than one lab checked it.' : r.includes('single') ? 'One lab checked it.' : ''; }
const NCBI = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/', known = {};
const ncbi = async q => { const r = await fetch(NCBI + q, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw Error(r.status); return r.json(); };
const fits = (title, c, o) => title.includes(`(${g.symbol}):c.${c}`) && !/[\w>+-]/.test(title.split(`:c.${c}`)[1][0] || ' ') && (change.type !== 'sub' || title.includes('p.' + proteinName(o)));
async function people() {
  const el = $('people'), mine = turn, c = name(g.seq, change), key = g.symbol + c, here = g.seen && g.seen[c]; el.innerHTML = '';
  if (quiz && !quiz.done) return;
  const none = `<h3>Seen in people?</h3><p>There’s no ClinVar record for this one${g.seen ? ` as of ${new Date(CHECKED + 'T12:00').toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' })}` : ''}. That only means nobody has reported it there.</p>`;
  if (g.seen && !here) return el.innerHTML = none;
  const show = (id, call, more) => el.innerHTML = `<h3>Seen in people? Yes.</h3><p><b>${CALL[call]}.</b> ${more}</p><p><a href="https://www.ncbi.nlm.nih.gov/clinvar/variation/${+id}/" target="_blank" rel="noopener">See the ClinVar record</a></p>`;
  if (here) show(here[0], here[1], ''); else el.innerHTML = '<h3>Seen in people?</h3><p>Checking ClinVar…</p>';
  await new Promise(r => setTimeout(r, known[key] ? 0 : 450)); if (mine !== turn) return; // wait until they stop clicking: NCBI allows three requests a second
  try {
    if (!known[key]) {
      const ids = here ? [here[0]] : (await ncbi('esearch.fcgi?' + new URLSearchParams({ db: 'clinvar', term: `${g.symbol}[gene] AND "c.${c}"`, retmode: 'json', retmax: 30 }))).esearchresult.idlist, o = outcome(g.seq, change);
      const res = ids.length ? (await ncbi('esummary.fcgi?db=clinvar&retmode=json&id=' + ids.join())).result : { uids: [] }; if (mine !== turn) return;
      known[key] = res.uids.map(i => res[i]).find(r => fits(r.title || '', c, o)) || 'none';
    }
    const r = known[key]; if (mine !== turn) return; if (r === 'none') return here || (el.innerHTML = none);
    const k = r.germline_classification || {}, about = [...new Set((k.trait_set || []).map(t => t.trait_name))].filter(t => t && !/^(not (provided|specified)|see cases|.*related disorder)$/i.test(t));
    show(r.uid, group(k.description || ''), `${review(k.review_status)}${about.length ? ` Reported with: ${about.slice(0, 3).map(esc).join(', ')}${about.length > 3 ? ` and ${about.length - 3} more` : ''}.` : ''}`);
  } catch { if (mine === turn && !here) el.innerHTML = '<h3>Seen in people?</h3><p>ClinVar isn’t answering right now.</p>'; }
}

/* Reading it out loud, three letters at a time */
$('kinds').innerHTML = Object.values(BEAD).map(([c, t]) => `<li style="--c:${c}">${t}</li>`).join('');
let clock;
function lane(title, seq, from, k, before, mark) {
  let done = from > read(seq).protein.length, html = '';
  for (let i = from; i < from + k; i++) {
    const w = seq.slice(i * 3, i * 3 + 3); if (w.length < 3) { html += '<div class="slot"></div>'; continue; }
    const a = CODE[w], letters = [...w].map((l, j) => mark(i * 3 + j + 1) ? `<em>${l}</em>` : l).join('');
    html += `<div class="slot${done ? ' off' : ''}" data-i="${i}">${done ? '<div class="bead" style="visibility:hidden"></div>' : a === '*' ? '<div class="bead end">stop</div>' : `<div class="bead${before && before[i] !== a ? ' new' : ''}" style="--c:${BEAD[BLOCKS[a][2]][0]}">${BLOCKS[a][0]}</div>`}<div class="tri">${letters}</div></div>`;
    if (a === '*') done = true;
  }
  return `<div class="lane"><b>${title}</b><div class="track" style="--k:${k}">${html}</div></div>`;
}
function play() {
  clearInterval(clock);
  const o = outcome(g.seq, change), hidden = quiz && !quiz.done, w = $('lanes').clientWidth, k = Math.max(5, Math.min(12, Math.floor(w / 88))), total = g.seq.length / 3;
  const from = Math.max(0, Math.min(total - k, o.block - 1 - Math.floor(k / 4))), next = apply(g.seq, change), { type, at } = change;
  $('lanes').innerHTML = lane('Original', g.seq, from, k, '', n => n === at && type !== 'ins') + (hidden ? '' : lane('With the typo', next, from, k, o.before, n => type === 'sub' ? n === at : type === 'ins' && n === at + 1));
  $('again').hidden = hidden; $('bars').innerHTML = '';
  if (!hidden) {
    const max = Math.max(o.before.length, o.after.length), pc = n => (n / max * 100).toFixed(2) + '%', same = o.kind === 'same' ? o.after.length : Math.min(o.first - 1, o.after.length), diff = o.kind === 'swap' ? 1 : o.after.length - same;
    $('bars').innerHTML = `<span>Original, ${plural(o.before.length, 'block')}</span><div class="bar"><i style="width:${pc(o.before.length)}"></i></div><span>With the typo, ${plural(o.after.length, 'block')}</span><div class="bar"><i style="width:${pc(same)}"></i>${diff ? `<i class="${o.kind === 'swap' ? 'dot' : 'diff'}" style="width:${pc(diff)}"></i>` : ''}${o.kind === 'swap' ? `<i style="width:${pc(o.after.length - same - 1)}"></i>` : ''}${o.stopped && o.kind !== 'same' && o.kind !== 'swap' ? '<i class="dot"></i>' : ''}</div>`;
  }
  const slots = n => document.querySelectorAll(`.slot[data-i="${n}"]:not(.off)`);
  if (hidden) return;
  if (calm.matches) return document.querySelectorAll('.slot').forEach(s => s.classList.add('on'));
  let i = from; const step = () => { document.querySelectorAll('.now').forEach(s => s.classList.remove('now')); if (i >= from + k) return clearInterval(clock); slots(i++).forEach(s => s.classList.add('on', 'now')); };
  step(); clock = setInterval(step, 480);
}

/* Controls */
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { turn++; openGene(b.dataset.g); $('tabs').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); } });
$('other').addEventListener('submit', e => { e.preventDefault(); otherGene($('sym').value); });
$('map').addEventListener('click', e => { if (quiz && !quiz.done) return; const c = fromPoint(e); if (c) { quiz = null; pick(c); } });
$('map').addEventListener('mousemove', e => { const c = fromPoint(e); $('map').title = !c || (quiz && !quiz.done) ? '' : `Word ${Math.floor((c.at - 1) / 3) + 1}, letter ${c.at}: ${g.seq[c.at - 1]} to ${c.to}. ${SAYS[outcome(g.seq, c).kind]}`; });
$('seen').addEventListener('change', drawMap);
$('again').addEventListener('click', play);
$('edit').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, { type, at, to } = change;
  if (k === 'quiz') return ask();
  const move = n => pick(type === 'del' ? { type, at: n } : type === 'ins' ? { type, at: n, to } : { type, at: n, to: others(n).includes(to) ? to : others(n)[0] });
  if (k === 'prev') move(Math.max(4, at - 3)); else if (k === 'next') move(Math.min(g.seq.length - 3, at + 3)); else if (k.startsWith('at')) move(+k.slice(2));
  else pick({ type: k.slice(0, 3), at, ...(k.length > 3 && { to: k[3] }) });
});
$('result').addEventListener('click', e => { const b = e.target.closest('[data-guess]'); if (b) guess(b.dataset.guess); });
let size, wide = innerWidth; addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(size); size = setTimeout(() => { drawMap(); play(); }, 150); });
function fromLink() { const m = /^#([A-Za-z0-9-]+?)-([0-9_]+(?:[ACGT](?:>|%3E)[ACGT]|del|dup|ins[ACGT]))$/.exec(location.hash); if (!m) return false; otherGene(m[1], m[2].replace('%3E', '>')); return true; }
addEventListener('hashchange', fromLink);
const link = location.hash; openGene('HBB'); if (link) { history.replaceState(null, '', link); fromLink(); }
