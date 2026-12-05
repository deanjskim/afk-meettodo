// Run: node test.js  → prints ALL PASS
const E = require("./engine.js");
const { SAMPLES } = require("./samples.js");
let fail = 0, n = 0;
function check(cond, msg) { n++; if (!cond) { fail++; console.log("FAIL:", msg); } }
const st = (r, id) => r.results.find((x) => x.id === id).status;

// Rubric parsing + weights
const crit = E.parseRubric(SAMPLES.essay.rubric);
check(crit.length === 7, "essay rubric has 7 criteria, got " + crit.length);
check(crit[0].weight === 20 && !/pts/.test(crit[0].text), "weight parsed and removed from text");
check(E.parseRubric("").length === 0, "empty rubric → no criteria");

// Exact counting
const s = E.analyzeDraft("One two three.\n\nFour five six seven.\n\nReferences\nA. 2020. Title.\nB. 2021. Title.");
check(s.words === 7, "word count excludes reference list, got " + s.words);
check(s.paragraphs === 2, "paragraph count, got " + s.paragraphs);
check(s.citations.count === 2, "reference entries counted, got " + s.citations.count);
const inText = E.analyzeDraft("As shown (Lee, 2020) and (Park et al., 2021) and again (Lee, 2020) [3].");
check(inText.citations.count === 3, "distinct in-text citations, got " + inText.citations.count);

// Essay sample: known answers
const essay = E.checkAll(SAMPLES.essay.rubric, SAMPLES.essay.draft);
check(st(essay, 1) === "met", "essay thesis met");
check(st(essay, 2) === "partial", "essay 2 of 3 sources → partial");
check(st(essay, 3) === "missing", "essay counterargument missing");
check(st(essay, 5) === "met", "essay conclusion met");
check(st(essay, 6) === "missing", "essay too short → missing");
check(essay.results[5].detail.includes(String(essay.stats.words)), "word detail shows exact count");
check(essay.summary.score === 57.5 && essay.summary.maxScore === 100, "weighted score " + essay.summary.score);

// Proposal sample
const prop = E.checkAll(SAMPLES.proposal.rubric, SAMPLES.proposal.draft);
check(st(prop, 3) === "partial", "date but no owner → partial");
check(st(prop, 4) === "missing", "no counterargument → missing");
check(st(prop, 5) === "missing", "too few characters → missing");

// Korean char ranges
const k = E.checkAll("- 분량 10~20자", "가나다라마바사아자차카타파하");
check(st(k, 1) === "met", "14 chars within 10~20");

// Every evidence quote must exist in the draft
for (const key of Object.keys(SAMPLES)) {
  const r = E.checkAll(SAMPLES[key].rubric, SAMPLES[key].draft);
  r.results.forEach((x) => { if (x.evidence) check(E.quoteInDraft(x.evidence, SAMPLES[key].draft), `${key}#${x.id} evidence is verbatim`); });
}

// AI merge: fabricated quote is rejected, exact checks cannot be overridden
const merged = E.mergeAI(essay, [
  { id: 3, status: "met", quote: "Some critics argue that AI tools make students lazy.", reason: "addresses critics", fix: "" },
  { id: 6, status: "met", quote: "", reason: "long enough" },
  { id: 1, status: "met", quote: "This essay argues that universities should provide simple AI tools", reason: "clear thesis" }
], SAMPLES.essay.draft);
check(st(merged, 3) === "partial" && merged.results[2].evidence === "", "fabricated quote removed and downgraded");
check(st(merged, 6) === "missing", "AI cannot override exact word count");
check(merged.results[0].engine === "ai" && st(merged, 1) === "met", "verified AI quote accepted");

check(E.checklistText(essay).includes("□ [미충족]"), "checklist lists missing items");

// Added concepts: purpose, audience, citationStyle, title
const extra = E.checkAll(
  "- 명확한 제목\n- 글의 목적 제시\n- 대상 독자 명시\n- 출처 형식 준수",
  "AI 도우미 제안서\n\n본 제안서는 대학생 사용자를 위해 작성 목적은 과제 점검 시간 단축이다.\n\n참고문헌\nKim, 2024."
);
check(st(extra, 1) === "met", "title detected on first line");
check(st(extra, 2) === "met", "purpose detected in first paragraph");
check(st(extra, 3) === "met", "audience detected");
check(st(extra, 4) === "met", "citationStyle detected");

// Table-format rubrics (Canvas / Google Docs / Markdown) and priorities
const table = E.parseRubric("Criteria\tRatings\tPts\nClear thesis statement\tFull marks\t20\nUses at least 3 sources\tFull marks\t15 pts\n| 기준 | 배점 |\n|---|---|\n| 반론을 다루었는가 | 10점 |");
check(table.length === 3, "table rubric rows parsed, got " + table.length + " " + JSON.stringify(table));
check(table[0].weight === 20 && table[1].weight === 15 && table[2].weight === 10, "table weights parsed");
check(table[2].text === "반론을 다루었는가", "markdown table cell text");
const pri = E.priorities(essay, 3);
check(pri.length === 3 && pri[0].gain === 20, "top priority recovers 20 points, got " + JSON.stringify(pri.map((p) => [p.id, p.gain])));
check(pri.every((p, i) => i === 0 || pri[i - 1].gain >= p.gain), "priorities sorted by gain");
const ex = E.mergeAI(essay, [{ id: 3, status: "missing", quote: "", reason: "반론 없음", fix: "반론 추가", example: "Some critics argue that such tools make students dependent." }], SAMPLES.essay.draft);
check(ex.results[2].example.startsWith("Some critics"), "AI example sentence kept");
check(E.checklistText(ex).includes("예시:"), "checklist includes example sentence");
check(E.buildPrompt(SAMPLES.essay.rubric, SAMPLES.essay.draft).includes("7. Grammar"), "shared prompt lists criteria");

if (fail) { console.log(`${fail}/${n} failed`); process.exit(1); }
console.log(`ALL PASS (${n} checks)`);
