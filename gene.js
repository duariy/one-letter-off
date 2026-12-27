// Reads DNA and works out what a one-letter change does. No page code in here (test it with: node gene.test.js).
const ORDER = 'TCAG', LETTERS = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
const CODE = {};
[...ORDER].forEach((a, i) => [...ORDER].forEach((b, j) => [...ORDER].forEach((c, k) => CODE[a + b + c] = LETTERS[16 * i + 4 * j + k])));

// The 20 building blocks: short name, full name, what kind of block it is
const BLOCKS = {
  A: ['Ala', 'alanine', 'oily'], V: ['Val', 'valine', 'oily'], L: ['Leu', 'leucine', 'oily'], I: ['Ile', 'isoleucine', 'oily'], M: ['Met', 'methionine', 'oily'],
  F: ['Phe', 'phenylalanine', 'oily'], W: ['Trp', 'tryptophan', 'oily'], P: ['Pro', 'proline', 'special'], G: ['Gly', 'glycine', 'special'], C: ['Cys', 'cysteine', 'special'],
  S: ['Ser', 'serine', 'water'], T: ['Thr', 'threonine', 'water'], N: ['Asn', 'asparagine', 'water'], Q: ['Gln', 'glutamine', 'water'], Y: ['Tyr', 'tyrosine', 'water'],
  D: ['Asp', 'aspartic acid', 'minus'], E: ['Glu', 'glutamic acid', 'minus'], K: ['Lys', 'lysine', 'plus'], R: ['Arg', 'arginine', 'plus'], H: ['His', 'histidine', 'plus'], '*': ['Ter', 'stop', 'stop'] };
const KINDS = { oily: 'avoids water', water: 'mixes with water', minus: 'has a negative charge', plus: 'can carry a positive charge',
  P: 'puts a kink in the chain', G: 'is the smallest and very bendy', C: 'can lock two parts of a protein together' };
const trait = a => KINDS[a] || KINDS[BLOCKS[a][2]];

// Letters are numbered from 1, the way scientists do it. at 20 means the 20th letter.
const word = (seq, at) => { const s = Math.floor((at - 1) / 3) * 3; return seq.slice(s, s + 3); };
const read = seq => { let p = ''; for (let i = 0; i + 2 < seq.length; i += 3) { const a = CODE[seq.slice(i, i + 3)]; if (a === '*') return { protein: p, stopped: true }; p += a; } return { protein: p, stopped: false }; };

// type: sub (swap a letter), del (delete it), ins (add a letter after it)
function apply(seq, { type, at, to }) {
  if (type === 'sub') return seq.slice(0, at - 1) + to + seq.slice(at);
  if (type === 'del') return seq.slice(0, at - 1) + seq.slice(at);
  return seq.slice(0, at) + to + seq.slice(at);
}
// First and last words are the start and stop signals, which follow their own rules, so they are left out.
const allowed = (seq, { type, at, to }) => at >= 4 && at <= seq.length - 3 && (type === 'del' || ('ACGT'.includes(to) && (type === 'ins' || seq[at - 1] !== to)));

function outcome(seq, change) {
  const before = read(seq).protein, now = read(apply(seq, change)), after = now.protein;
  let first = 0; while (first < before.length && before[first] === after[first]) first++;
  const kind = change.type !== 'sub' ? 'shift' : before === after ? 'same' : after.length < before.length ? 'stop' : 'swap';
  return { kind, before, after, first: first + 1, block: Math.floor((change.at - 1) / 3) + 1, stopped: now.stopped, early: now.stopped && after.length < before.length };
}

// Every swap of every letter, as one flat list: the typo map.
const cache = {};
function allTypos(seq) {
  if (cache[seq]) return cache[seq];
  const list = [], count = { same: 0, swap: 0, stop: 0 }, bySpot = [0, 1, 2].map(() => ({ same: 0, swap: 0, stop: 0 }));
  for (let at = 4; at <= seq.length - 3; at++) {
    const w = word(seq, at), spot = (at - 1) % 3, was = CODE[w];
    for (const to of 'ACGT') if (to !== seq[at - 1]) {
      const a = CODE[w.slice(0, spot) + to + w.slice(spot + 1)], kind = a === was ? 'same' : a === '*' ? 'stop' : 'swap';
      list.push({ type: 'sub', at, to, kind }); count[kind]++; bySpot[spot][kind]++;
    }
  }
  return cache[seq] = { list, count, bySpot };
}

// The standard name for a change, like 20A>T or 35del. When a deleted letter sits in a run of the same letter,
// nobody can tell which one went missing, so the rule is to name the last one in the run.
function name(seq, { type, at, to }) {
  if (type === 'sub') return at + seq[at - 1] + '>' + to;
  const last = p => { while (seq[p] === seq[p - 1]) p++; return p; };
  if (type === 'del') return last(at) + 'del';
  if (seq[at - 1] === to) return last(at) + 'dup';
  if (seq[at] === to) return last(at + 1) + 'dup';
  return `${at}_${at + 1}ins${to}`;
}
function fromName(seq, text) {
  let m, c = null;
  if ((m = /^(\d+)([ACGT])>([ACGT])$/.exec(text))) c = seq[m[1] - 1] === m[2] ? { type: 'sub', at: +m[1], to: m[3] } : null;
  else if ((m = /^(\d+)del$/.exec(text))) c = { type: 'del', at: +m[1] };
  else if ((m = /^(\d+)dup$/.exec(text))) c = { type: 'ins', at: +m[1], to: seq[m[1] - 1] };
  else if ((m = /^(\d+)_(\d+)ins([ACGT])$/.exec(text)) && +m[2] === +m[1] + 1) c = { type: 'ins', at: +m[1], to: m[3] };
  return c && allowed(seq, c) ? c : null;
}
// The protein half of the name, like Glu7Val. Used to double check a ClinVar record is about the same change.
function proteinName(o) {
  const a = BLOCKS[o.before[o.block - 1]][0];
  return o.kind === 'same' ? a + o.block + '=' : o.kind === 'stop' ? a + o.block + 'Ter' : a + o.block + BLOCKS[o.after[o.block - 1]][0];
}

// Why a gene can't be shown, or an empty string if it can.
function problem(symbol, seq) {
  if (/^MT-/i.test(symbol)) return 'Mitochondria read DNA with a slightly different code, so this gene would come out wrong here.';
  if (!seq || !/^ATG[ACGT]+$/.test(seq) || seq.length % 3 || read(seq).protein.length !== seq.length / 3 - 1 || !read(seq).stopped) return 'This gene doesn’t follow the usual start and stop rules, so the map would be wrong.';
  if (seq.length > 12000) return 'This gene is too long for the map. Try one under 12,000 letters.';
  return '';
}
if (typeof module !== 'undefined') module.exports = { CODE, BLOCKS, trait, word, read, apply, allowed, outcome, allTypos, name, fromName, proteinName, problem };
