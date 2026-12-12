(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VocabLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  function shuffle(arr, rand) {
    rand = rand || Math.random;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Serves every word once (random order) before reshuffling; avoids back-to-back repeats.
  function createDeck(words, rand) {
    rand = rand || Math.random;
    let order = [], pos = 0, last = null;
    function refill() {
      order = shuffle(words, rand); pos = 0;
      if (order.length > 1 && order[0] === last) {
        const k = 1 + Math.floor(rand() * (order.length - 1));
        const t = order[0]; order[0] = order[k]; order[k] = t;
      }
    }
    return {
      next() {
        if (!words.length) return null;
        if (pos >= order.length) refill();
        last = order[pos++];
        return last;
      },
      get size() { return words.length; }
    };
  }

  function makeQuiz(word, allWords, rand) {
    rand = rand || Math.random;
    const pool = [];
    const seen = new Set([word.th]);
    for (const w of shuffle(allWords, rand)) {
      if (!seen.has(w.th)) { seen.add(w.th); pool.push(w.th); }
      if (pool.length === 3) break;
    }
    const options = shuffle([word.th].concat(pool), rand);
    return { word, options, answer: options.indexOf(word.th) };
  }

  function mergeWords(builtIn, custom) {
    const map = new Map();
    for (const w of builtIn) map.set(w.en.toLowerCase(), w);
    for (const w of custom) map.set(w.en.toLowerCase(), w);
    return Array.from(map.values());
  }

  function validateCustom(w) {
    if (!w || typeof w.en !== 'string' || typeof w.th !== 'string') return null;
    const en = w.en.trim(), th = w.th.trim();
    if (!en || !th) return null;
    const raw = Array.isArray(w.pos) ? w.pos : (typeof w.pos === 'string' ? w.pos.split(',') : []);
    const pos = [];
    const allowed = posCodesFor(w.lang === 'ja' ? 'ja' : 'en');
    for (const c of raw) { const k = String(c).trim(); if (allowed.includes(k) && !pos.includes(k)) pos.push(k); }
    const out = pos.length ? { en, th, pos } : { en, th };
    if (w.lang === 'ja') out.lang = 'ja';
    return out;
  }
  function langOf(w) { return w && w.lang === 'ja' ? 'ja' : 'en'; }
  function wordsFor(list, lang) { return (list || []).filter(w => langOf(w) === lang); }
  const MIN_WORDS = { cards: 1, quiz: 4, match: 3, test: 4, write: 1 };
  function needMore(mode, count) { return Math.max(0, (MIN_WORDS[mode] || 1) - (count || 0)); }
  const POS_CODES = ['n', 'v', 'adj', 'adv', 'prep', 'conj', 'pron', 'det', 'int', 'num', 'aux', 'pv'];
  // Japanese parts of speech (品詞)
  const POS_CODES_JA = ['jn', 'jv', 'ji', 'jna', 'jadv', 'jprt', 'jconj', 'jpron', 'jint', 'jnum', 'jcnt', 'jpre', 'jaux', 'jexp'];
  function posCodesFor(lang) { return lang === 'ja' ? POS_CODES_JA : POS_CODES; }

  function parseSaved(text) {
    try {
      const v = JSON.parse(text);
      if (!Array.isArray(v)) return [];
      return v.map(validateCustom).filter(Boolean);
    } catch (e) { return []; }
  }


  // Order English voices best-first for the chosen accent ('en-US' or 'en-GB').
  function rankVoices(voices, accent) {
    if (!voices || !voices.length) return [];
    const want = (accent || 'en-US').toLowerCase();
    const score = (v) => {
      const lang = String(v.lang || '').replace('_', '-').toLowerCase();
      const name = String(v.name || '');
      let s = 0;
      if (lang === want) s += 60; else if (lang.startsWith('en-')) s += 20; else s += 5;
      if (/natural|neural|premium|enhanced|wavenet/i.test(name)) s += 30;
      if (/^google\b/i.test(name)) s += 18;
      if (/samantha|ava|allison|susan|zoe|nicky|daniel|serena|kate|arthur|aria|jenny|guy|libby|sonia|ryan/i.test(name)) s += 12;
      if (/espeak|compact|novelty|bells|bubbles|whisper|zarvox|trinoids|bad news|good news|jester|organ|superstar|wobble|cellos|boing|albert|fred|junior|ralph|kathy|rocko|grandpa|grandma|eddy|flo|reed|sandy|shelley/i.test(name)) s -= 40;
      return s;
    };
    return voices.filter(v => /^en([-_]|$)/i.test(String(v.lang || '')))
      .map((v, i) => ({ v, s: score(v), i })).sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.v);
  }


  function normalizeAnswer(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[^\p{L}\p{N}\s'-]/gu, '').replace(/\s+/g, ' ').trim();
  }

  function editDistance(a, b) {
    a = String(a); b = String(b);
    const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      let diag = prev[0]; prev[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = prev[j];
        prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
        diag = tmp;
      }
    }
    return prev[b.length];
  }

  function gradeTyped(input, answer) {
    const x = normalizeAnswer(input), y = normalizeAnswer(answer);
    if (!x) return 'wrong';
    if (x === y) return 'right';
    if (y.length >= 4 && editDistance(x, y) === 1) return 'almost';
    return 'wrong';
  }

  function letterDiff(input, answer) {
    const x = normalizeAnswer(input), y = String(answer);
    return Array.from(y).map((ch, i) => ({ ch, ok: (x[i] || '') === ch.toLowerCase() }));
  }

  // n pairs whose English and Thai are all different, drawn from a deck.
  function makeMatchRound(deck, n, maxTries) {
    n = n || 6;
    const size = deck.size || 0;
    const tries = maxTries || Math.max(size * 2, 20);
    const picked = [], ens = new Set(), ths = new Set();
    for (let t = 0; t < tries && picked.length < n && picked.length < size; t++) {
      const w = deck.next();
      if (!w) break;
      const e = w.en.toLowerCase();
      if (ens.has(e) || ths.has(w.th)) continue;
      ens.add(e); ths.add(w.th); picked.push(w);
    }
    const tiles = [];
    picked.forEach((w, i) => {
      tiles.push({ id: 'e' + i, kind: 'en', key: i, text: w.en, word: w });
      tiles.push({ id: 't' + i, kind: 'th', key: i, text: w.th, word: w });
    });
    return shuffle(tiles);
  }

  function makeTest(words, opts, rand) {
    rand = rand || Math.random;
    const types = (opts && opts.types && opts.types.length) ? opts.types : ['mc'];
    const ask = (opts && opts.ask) || 'en';
    const count = Math.min((opts && opts.count) || 10, words.length);
    const chosen = [], seenEn = new Set();
    for (const w of shuffle(words, rand)) {
      const k = w.en.toLowerCase();
      if (seenEn.has(k)) continue;
      seenEn.add(k); chosen.push(w);
      if (chosen.length === count) break;
    }
    const order = shuffle(chosen.map((_, i) => types[i % types.length]), rand);
    return chosen.map((w, i) => {
      const type = order[i];
      if (type === 'mc') {
        if (ask === 'th') {
          const flipped = words.map(x => ({ en: x.th, th: x.en }));
          const q = makeQuiz({ en: w.th, th: w.en }, flipped, rand);
          return { type, word: w, prompt: w.th, options: q.options, answer: q.answer };
        }
        const q = makeQuiz(w, words, rand);
        return { type, word: w, prompt: w.en, options: q.options, answer: q.answer };
      }
      if (type === 'tf') {
        let shown = w.th;
        if (rand() < 0.5) {
          const other = shuffle(words, rand).find(x => x.th !== w.th);
          if (other) shown = other.th;
        }
        return ask === 'th'
          ? { type, word: w, prompt: shown, shown, shownEn: w.en, answer: shown === w.th, reversed: true }
          : { type, word: w, prompt: w.en, shown, answer: shown === w.th };
      }
      return { type: 'written', word: w, prompt: w.th, answer: w.en };
    });
  }

  function gradeTest(questions, answers) {
    answers = answers || [];
    const items = questions.map((q, i) => {
      const a = answers[i];
      let ok = false, grade = null;
      if (q.type === 'written') { grade = gradeTyped(a || '', q.answer); ok = grade !== 'wrong'; }
      else ok = a === q.answer;
      return { q, given: a, ok, grade };
    });
    return { right: items.filter(x => x.ok).length, total: questions.length, items };
  }

  return { POS_CODES, POS_CODES_JA, posCodesFor, langOf, wordsFor, MIN_WORDS, needMore, normalizeAnswer, editDistance, gradeTyped, letterDiff, makeMatchRound, makeTest, gradeTest, rankVoices, shuffle, createDeck, makeQuiz, mergeWords, validateCustom, parseSaved };
});
