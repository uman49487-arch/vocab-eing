# Recon map: Quizlet (web, mobile browser)

Scope: the study modes Match, Write/Spell and Test, applied to the user's own vocab app (ท่องศัพท์อังกฤษ)
For: the owner only, as personal study
Date: 2026-12-12

Method note: quizlet.com and help.quizlet.com are blocked by this session's network, so pages were not opened directly. Facts below come from web-search summaries of Quizlet's own help pages (linked). Anything not stated there is marked **guess**.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | help center: Match | https://help.quizlet.com/hc/en-us/articles/360031183611-Playing-Match | 6 pairs per game, +1 s per wrong match, high scores |
| 2 | help center: Test | https://quizlet.com/help/2444095/study-with-test-mode | choose count and question types; progress not saved; Plus-gated |
| 3 | help center: Studying on Quizlet | https://help.quizlet.com/hc/en-us/articles/360030841732-Studying-on-Quizlet | Write and Spell now live inside Learn's options |
| 4 | help center: Write mode | https://help.quizlet.com/hc/en-us/articles/360030990531-Studying-with-Write-mode | written answers |
| 5 | help center: Learn | https://help.quizlet.com/hc/en-us/articles/360030986971-Studying-with-Learn | question types: flashcards, true/false, multiple choice, written |
| 6 | help center: grading settings | https://help.quizlet.com/hc/en-ca/articles/360031170512-Changing-grading-settings | option "Require one answer only" |
| 7 | features: study modes | https://quizlet.com/features/study-modes | marketing overview |
| 8 | features: Test | https://quizlet.com/features/test | starred terms, timer |

## Core loop

Pick a set of words, then drill it in a quick game or quiz mode and see a score at the end.

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Mode picker | set page | choose a study mode | mode buttons | filled |
| S02 | Flashcards | S01 → Flashcards | flip cards | card, next | already in our app |
| S03 | Match start | S01 → Match | explain + start | start button, best time | first time (no best), has best |
| S04 | Match board | S03 → Start game | tap a term then its meaning | 12 tiles (6 + 6), running timer | playing, wrong pair (shake, +1 s), matched (tile disappears) |
| S05 | Match result | board cleared | show time, best, play again | time, best time, play again | new best, not best |
| S06 | Test setup | S01 → Test | pick question count and types | count, type toggles (multiple choice, true/false, written), answer-with (term/definition) | default |
| S07 | Test | S06 → Start | answer a mixed list of questions | question cards by type, submit | unanswered, partly answered |
| S08 | Test result | submit | score and review | % score, right/wrong list with correct answers, retake | all right, some wrong |
| S09 | Write | S01 → Write (inside Learn) | see meaning, type the English word | prompt, text input, feedback | correct, wrong (shows answer), **guess:** typo/override "I was right" |
| S10 | Spell | S01 → Spell (inside Learn, web only) | hear the word, type it | play audio, input, letter feedback | correct, wrong (**guess:** shows which letters) |

## Flows

```
F01 Play Match
    S01 -> S03 -> S04 -> S05
    happy path clicks: 2 to start + 12 taps
    edge: fewer than 6 words; two words with the same meaning; wrong pair penalty
F02 Take a Test
    S01 -> S06 -> S07 -> S08
    happy path clicks: 3 + answers
    edge: leave mid-test (progress lost in Quizlet); blank written answers; duplicate meanings in choices
F03 Write practice
    S01 -> S09 (loop) -> round summary
    edge: capital letters, extra spaces, a typo
F04 Spell practice
    S01 -> S10 (loop)
    edge: device with no speech voice
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Tile | term, meaning | idle, selected, wrong, matched | S04 |
| Timer | running, final | — | S04, S05 |
| Question card | multiple choice, true/false, written | unanswered, answered, graded right/wrong | S07, S08 |
| Text answer | — | empty, typing, right, wrong | S07, S09, S10 |
| Score summary | percent, time | best / not best | S05, S08 |

## Inferred data model

```
Term       en, th            (already in our app: built-in + custom)
MatchBest  ms                 evidence: source 1 "high scores"; confidence: high
TestRun    questions[], answers[], score   evidence: source 2; not saved after leaving; confidence: high
```

## Not cloned (skip)

- Quizlet's shared sets, classes, teachers, friends/live sessions: their network and users.
- AI tutor, AI practice tests from notes: their service.
- Learn mode's adaptive repeating of wrong answers: the owner asked for no weighting of wrong answers.
- Starred terms: no star system in our app (could add later).
- Any Quizlet name, logo, wording or colours: our app keeps its own notebook-on-chalkboard look.

## Size

3 new screens groups (Match, Test, Write/Spell), 4 flows, no new backend. Hard parts: forgiving answer checking for typed English (case, spaces, small typos), fair question mixing when meanings repeat, Match timing on phones. Size: **S** (a weekend of work).
