# Architecture: new study modes (from the Quizlet recon)

Stack stays as it is: one static page (`index.html`) + `logic.js` (pure, Node-tested) + `words.js` + `pictures.js`, published as a claude.ai artifact. No new backend; no new capabilities.

## Navigation
Six tabs in a 3 × 2 grid (fits a 360 px phone): บัตรคำ · เลือกตอบ · จับคู่ · ข้อสอบ · พิมพ์คำ · ตั้งค่า.
"เพิ่มคำ" becomes "ตั้งค่า" (add words, voice, background stay inside).

## New pure functions (logic.js)
- `normalizeAnswer(s) -> string` lower case, trim, collapse spaces, drop punctuation.
- `editDistance(a, b) -> number` Levenshtein.
- `gradeTyped(input, answer) -> 'right'|'almost'|'wrong'` almost = one edit away and answer ≥ 4 letters.
- `letterDiff(input, answer) -> [{ch, ok}]` per letter of the answer, for Spell feedback.
- `makeMatchRound(deck, n=6, maxTries) -> [{id, kind:'en'|'th', key}]` n words with unique English and unique Thai, 2n shuffled tiles.
- `makeTest(words, {count, types, ask}, rand) -> questions[]` types ⊆ mc|tf|written, spread evenly; mc uses makeQuiz (reversed when ask = 'th'); tf shows a right or a wrong meaning 50/50; written shows Thai, expects English.
- `gradeTest(questions, answers) -> {right, total, items[]}` written graded with gradeTyped (almost counts right).

## Rules decided
- Random from all words, equal chance, every mode has its own deck (no repeats until all seen) — same as the app's existing rule.
- Wrong answers are never weighted.
- Match: +1 s per wrong pair; best time saved on this device.
- Write: "almost" counts as right but shows the spelling; Spell: "almost" counts as wrong (spelling is the point); both have "ฉันตอบถูก" override after a wrong answer.
- Test: 10 / 20 / 30 questions; at least one type on; unanswered warning before submit; review list of every question.

## Build order
1. logic + tests → 2. tabs → 3. Match → 4. Write/Spell → 5. Test → 6. browser check → publish → re-run parity.
