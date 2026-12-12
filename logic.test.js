const test = require('node:test');
const assert = require('node:assert');
const L = require('./logic.js');

function seeded(seed) {
  return () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
}
const W = (n) => Array.from({ length: n }, (_, i) => ({ en: 'w' + i, th: 't' + i }));

test('shuffle keeps all elements and does not mutate', () => {
  const a = [1, 2, 3, 4, 5];
  const s = L.shuffle(a, seeded(1));
  assert.deepStrictEqual([...s].sort(), [1, 2, 3, 4, 5]);
  assert.deepStrictEqual(a, [1, 2, 3, 4, 5]);
});

test('deck serves every word once before any repeat', () => {
  const words = W(20);
  const deck = L.createDeck(words, seeded(7));
  const seen = new Set();
  for (let i = 0; i < 20; i++) seen.add(deck.next().en);
  assert.strictEqual(seen.size, 20);
});

test('deck never serves same word twice in a row across rounds', () => {
  const deck = L.createDeck(W(3), seeded(3));
  let prev = null;
  for (let i = 0; i < 300; i++) { const w = deck.next(); assert.notStrictEqual(w.en, prev); prev = w.en; }
});

test('deck with one word and with zero words', () => {
  assert.strictEqual(L.createDeck(W(1)).next().en, 'w0');
  assert.strictEqual(L.createDeck([]).next(), null);
});

test('different seeds give different orders', () => {
  const a = L.shuffle(W(50), seeded(1)).map(w => w.en).join();
  const b = L.shuffle(W(50), seeded(2)).map(w => w.en).join();
  assert.notStrictEqual(a, b);
});

test('quiz has 4 unique options including the answer', () => {
  const words = W(30);
  const q = L.makeQuiz(words[5], words, seeded(9));
  assert.strictEqual(q.options.length, 4);
  assert.strictEqual(new Set(q.options).size, 4);
  assert.strictEqual(q.options[q.answer], 't5');
});

test('quiz with duplicate meanings and few words still unique and terminates', () => {
  const words = [{ en: 'a', th: 'x' }, { en: 'b', th: 'x' }, { en: 'c', th: 'y' }];
  const q = L.makeQuiz(words[0], words, seeded(4));
  assert.deepStrictEqual([...q.options].sort(), ['x', 'y']);
  assert.strictEqual(q.options[q.answer], 'x');
});

test('mergeWords: custom overrides built-in by english word, case-insensitive', () => {
  const m = L.mergeWords([{ en: 'Cat', th: 'แมว' }, { en: 'dog', th: 'หมา' }], [{ en: 'cat', th: 'แมวเหมียว' }]);
  assert.strictEqual(m.length, 2);
  assert.strictEqual(m.find(w => w.en.toLowerCase() === 'cat').th, 'แมวเหมียว');
});

test('validateCustom trims and rejects blanks', () => {
  assert.deepStrictEqual(L.validateCustom({ en: '  apple ', th: ' แอปเปิ้ล ' }), { en: 'apple', th: 'แอปเปิ้ล' });
  assert.strictEqual(L.validateCustom({ en: ' ', th: 'x' }), null);
  assert.strictEqual(L.validateCustom({ en: 'a', th: '' }), null);
  assert.strictEqual(L.validateCustom(null), null);
});

test('parseSaved survives bad input', () => {
  assert.deepStrictEqual(L.parseSaved('{bad'), []);
  assert.deepStrictEqual(L.parseSaved('{"a":1}'), []);
  assert.deepStrictEqual(L.parseSaved(null), []);
  assert.deepStrictEqual(L.parseSaved('[{"en":"a","th":"b"},{"en":""},5]'), [{ en: 'a', th: 'b' }]);
});

test('rankVoices: only English, preferred accent and natural/enhanced voices first', () => {
  const v = (name, lang, localService = true) => ({ name, lang, localService, voiceURI: name });
  const voices = [v('Thai Kanya', 'th-TH'), v('eSpeak English', 'en'), v('Daniel', 'en-GB'), v('Samantha', 'en-US'),
    v('Google US English', 'en-US', false), v('Microsoft Aria Online (Natural) - English (United States)', 'en-US', false), v('Samantha (Enhanced)', 'en_US')];
  const us = L.rankVoices(voices, 'en-US').map(x => x.name);
  assert.ok(!us.includes('Thai Kanya'));
  assert.strictEqual(us[0], 'Microsoft Aria Online (Natural) - English (United States)');
  assert.ok(us.indexOf('Samantha (Enhanced)') < us.indexOf('Samantha'));
  assert.ok(us.indexOf('Samantha') < us.indexOf('Daniel'));
  assert.strictEqual(us[us.length - 1], 'eSpeak English');
  const gb = L.rankVoices(voices, 'en-GB').map(x => x.name);
  assert.strictEqual(gb[0], 'Daniel');
  assert.deepStrictEqual(L.rankVoices([], 'en-US'), []);
  assert.deepStrictEqual(L.rankVoices(null, 'en-US'), []);
});

test('normalizeAnswer and gradeTyped', () => {
  assert.strictEqual(L.normalizeAnswer('  Wake   UP! '), 'wake up');
  assert.strictEqual(L.gradeTyped('Receipt', 'receipt'), 'right');
  assert.strictEqual(L.gradeTyped('reciept', 'receipt'), 'wrong');      // two edits (swap) -> wrong
  assert.strictEqual(L.gradeTyped('recipt', 'receipt'), 'almost');      // one missing letter
  assert.strictEqual(L.gradeTyped('cap', 'cat'), 'wrong');               // short words must be exact
  assert.strictEqual(L.gradeTyped('', 'cat'), 'wrong');
  assert.strictEqual(L.gradeTyped('wake  up', 'wake up'), 'right');
  assert.strictEqual(L.editDistance('kitten', 'sitting'), 3);
});

test('letterDiff marks each letter of the answer', () => {
  const d = L.letterDiff('hellp', 'hello');
  assert.deepStrictEqual(d.map(x => x.ch).join(''), 'hello');
  assert.deepStrictEqual(d.map(x => x.ok), [true, true, true, true, false]);
  assert.strictEqual(L.letterDiff('', 'hi').every(x => !x.ok), true);
});

test('makeMatchRound gives n pairs with unique english and thai', () => {
  const words = [{ en: 'a', th: 'x' }, { en: 'b', th: 'x' }, ...W(10)];
  const deck = L.createDeck(words, seeded(5));
  const tiles = L.makeMatchRound(deck, 6);
  assert.strictEqual(tiles.length, 12);
  const en = tiles.filter(t => t.kind === 'en'), th = tiles.filter(t => t.kind === 'th');
  assert.strictEqual(new Set(en.map(t => t.text)).size, 6);
  assert.strictEqual(new Set(th.map(t => t.text)).size, 6);
  for (const t of en) assert.ok(th.some(u => u.key === t.key));
});

test('makeMatchRound with few words returns as many pairs as possible', () => {
  const tiles = L.makeMatchRound(L.createDeck(W(3)), 6);
  assert.strictEqual(tiles.length, 6);
  assert.deepStrictEqual(L.makeMatchRound(L.createDeck([]), 6), []);
});

test('makeTest spreads types, unique words, and gradeTest scores', () => {
  const words = W(40);
  const qs = L.makeTest(words, { count: 9, types: ['mc', 'tf', 'written'], ask: 'en' }, seeded(11));
  assert.strictEqual(qs.length, 9);
  for (const t of ['mc', 'tf', 'written']) assert.strictEqual(qs.filter(q => q.type === t).length, 3);
  assert.strictEqual(new Set(qs.map(q => q.word.en)).size, 9);
  const answers = qs.map(q => q.type === 'mc' ? q.answer : q.type === 'tf' ? q.answer : q.word.en);
  assert.strictEqual(L.gradeTest(qs, answers).right, 9);
  const none = L.gradeTest(qs, []);
  assert.strictEqual(none.right, 0); assert.strictEqual(none.total, 9);
});

test('makeTest: ask th reverses multiple choice; count capped by words', () => {
  const qs = L.makeTest(W(5), { count: 30, types: ['mc'], ask: 'th' }, seeded(2));
  assert.strictEqual(qs.length, 5);
  for (const q of qs) { assert.strictEqual(q.prompt, q.word.th); assert.strictEqual(q.options[q.answer], q.word.en); }
  const tf = L.makeTest(W(20), { count: 20, types: ['tf'], ask: 'en' }, seeded(3));
  assert.ok(tf.some(q => q.answer === true) && tf.some(q => q.answer === false));
  for (const q of tf) assert.strictEqual(q.answer, q.shown === q.word.th);
});

test('pos: suggestion list has valid codes', () => {
  const { POS, LABELS, posFor } = require('./pos.js');
  for (const k in POS) for (const c of POS[k]) assert.ok(LABELS[c], k + ':' + c);
  assert.deepStrictEqual(posFor('Work'), ['v', 'n']);
  assert.deepStrictEqual(posFor('wake up'), ['pv']);
  assert.strictEqual(posFor('zzzz'), null);
});

test('validateCustom keeps a valid part of speech and drops bad codes', () => {
  assert.deepStrictEqual(L.validateCustom({ en: ' run ', th: 'วิ่ง', pos: 'v,n' }), { en: 'run', th: 'วิ่ง', pos: ['v', 'n'] });
  assert.deepStrictEqual(L.validateCustom({ en: 'go', th: 'ไป', pos: ['v', 'xx', 'v'] }), { en: 'go', th: 'ไป', pos: ['v'] });
  assert.deepStrictEqual(L.validateCustom({ en: 'go', th: 'ไป', pos: [] }), { en: 'go', th: 'ไป' });
  assert.deepStrictEqual(L.validateCustom({ en: 'go', th: 'ไป' }), { en: 'go', th: 'ไป' });
  assert.deepStrictEqual(L.parseSaved(JSON.stringify([{ en: 'a', th: 'b', pos: ['adj'] }])), [{ en: 'a', th: 'b', pos: ['adj'] }]);
});

test('language: words keep ja, default to en, and are filtered per language', () => {
  assert.deepStrictEqual(L.validateCustom({ en: '猫', th: 'แมว', lang: 'ja' }), { en: '猫', th: 'แมว', lang: 'ja' });
  assert.deepStrictEqual(L.validateCustom({ en: 'cat', th: 'แมว', lang: 'xx' }), { en: 'cat', th: 'แมว' });
  const list = [{ en: 'cat', th: 'แมว' }, { en: '猫', th: 'แมว', lang: 'ja' }, { en: 'dog', th: 'หมา', lang: 'en' }];
  assert.deepStrictEqual(L.wordsFor(list, 'en').map(w => w.en), ['cat', 'dog']);
  assert.deepStrictEqual(L.wordsFor(list, 'ja').map(w => w.en), ['猫']);
  assert.strictEqual(L.langOf(list[0]), 'en');
  assert.deepStrictEqual(L.parseSaved(JSON.stringify([{ en: 'い', th: 'ดี', lang: 'ja' }])), [{ en: 'い', th: 'ดี', lang: 'ja' }]);
});

test('minimum words per mode', () => {
  assert.strictEqual(L.needMore('cards', 0), 1);
  assert.strictEqual(L.needMore('cards', 1), 0);
  assert.strictEqual(L.needMore('quiz', 2), 2);
  assert.strictEqual(L.needMore('match', 3), 0);
  assert.strictEqual(L.needMore('test', 3), 1);
});

test('normalizeAnswer keeps Japanese characters', () => {
  assert.strictEqual(L.normalizeAnswer(' ねこ。 '), 'ねこ');
  assert.strictEqual(L.gradeTyped('ねこ', '猫') === 'wrong', true);
  assert.strictEqual(L.gradeTyped('猫', ' 猫 '), 'right');
});

test('Japanese words use Japanese word types, English words use English ones', () => {
  assert.deepStrictEqual(L.validateCustom({ en: '食べる', th: 'กิน', lang: 'ja', pos: ['jv', 'v', 'jn'] }), { en: '食べる', th: 'กิน', pos: ['jv', 'jn'], lang: 'ja' });
  assert.deepStrictEqual(L.validateCustom({ en: 'eat', th: 'กิน', pos: ['v', 'jv'] }), { en: 'eat', th: 'กิน', pos: ['v'] });
  assert.ok(L.posCodesFor('ja').includes('jna') && !L.posCodesFor('ja').includes('n'));
  assert.ok(L.posCodesFor('en').includes('adj') && !L.posCodesFor('en').includes('ji'));
  const { LABELS } = require('./pos.js');
  for (const c of L.posCodesFor('ja').concat(L.posCodesFor('en'))) assert.ok(LABELS[c], 'label for ' + c);
});
