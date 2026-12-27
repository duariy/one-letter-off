// node gene.test.js
const fs = require('fs'), assert = require('assert'), G = require('./gene.js');
const { GENES } = new Function(fs.readFileSync(__dirname + '/data/genes.js', 'utf8') + ';return { GENES }')();
let n = 0; const test = (name, f) => { f(); n++; console.log('ok  ' + name); };
const see = (g, text) => { const s = GENES[g].seq; return G.outcome(s, G.fromName(s, text)); };

test('the genetic code: 61 words for blocks, 3 for stop', () => { const v = Object.values(G.CODE); assert.equal(v.length, 64); assert.equal(v.filter(a => a === '*').length, 3); assert.equal(new Set(v).size, 21); assert.equal(G.CODE.ATG, 'M'); assert.equal(G.CODE.TGG, 'W'); });
test('every gene starts, stops and has its known length', () => { const known = { HBB: 147, INS: 110, SOD1: 154, GJB2: 226, TP53: 393, RHO: 348 }; Object.values(GENES).forEach(g => { assert.equal(G.problem(g.symbol, g.seq), ''); assert.equal(G.read(g.seq).protein.length, known[g.symbol], g.symbol); }); });
test('well-known changes come out right', () => { const p = (g, t) => G.proteinName(see(g, t));
  assert.equal(p('HBB', '20A>T'), 'Glu7Val'); assert.equal(p('INS', '94G>A'), 'Gly32Ser'); assert.equal(p('SOD1', '14C>T'), 'Ala5Val'); assert.equal(p('TP53', '637C>T'), 'Arg213Ter'); assert.equal(p('TP53', '524G>A'), 'Arg175His'); assert.equal(p('RHO', '68C>A'), 'Pro23His');
  const o = see('GJB2', '35del'); assert.equal(o.kind, 'shift'); assert.equal(o.first, 12); assert(o.early); assert.equal(o.after.length, 12); });
test('the map agrees with reading the whole gene again, for every typo in every gene', () => { let c = 0; Object.values(GENES).forEach(g => { const t = G.allTypos(g.seq); assert.equal(t.list.length, (g.seq.length - 6) * 3); t.list.forEach(x => { assert.equal(G.outcome(g.seq, x).kind, x.kind); c++; }); }); console.log('    ' + c + ' typos checked'); });
test('names survive a round trip and give the same DNA back', () => Object.values(GENES).forEach(g => { for (let at = 4; at <= g.seq.length - 3; at++) for (const c of [{ type: 'del', at }, ...[...'ACGT'].flatMap(to => [{ type: 'ins', at, to }, { type: 'sub', at, to }])]) {
  if (!G.allowed(g.seq, c)) continue; const back = G.fromName(g.seq, G.name(g.seq, c)); if (back) assert.equal(G.apply(g.seq, back), G.apply(g.seq, c), g.symbol + G.name(g.seq, c)); } }));
test('nonsense names are refused', () => { const s = GENES.HBB.seq; ['20C>T', '1A>T', '444A>T', '20A>A', '99999del', 'x', '20_25insT', '<b>'].forEach(t => assert.equal(G.fromName(s, t), null, t)); });
test('genes that would come out wrong are turned away', () => { assert(G.problem('MT-ND1', GENES.HBB.seq)); assert(G.problem('X', 'ATGTGAAAATAA')); assert(G.problem('X', 'ATGAAA')); assert(G.problem('X', '')); assert(G.problem('X', 'ATG' + 'AAA'.repeat(5000) + 'TAA')); });
console.log('\n' + n + ' tests passed.');
if (process.argv[2]) Object.values(GENES).forEach(g => { const t = G.allTypos(g.seq); console.log(g.symbol, t.list.length, t.count, 'third letter silent', Math.round(t.bySpot[2].same / (g.seq.length / 3 - 2) / 3 * 100) + '%', 'on record', Object.keys(g.seen).length); });
