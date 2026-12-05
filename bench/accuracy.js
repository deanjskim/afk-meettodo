// 판정 정확도 벤치마크 (ablation test) — 실행: node bench/accuracy.js
// 기준을 모두 충족한 "완성본"에서 요소를 하나씩/여러 개 빼서 정답을 알고 있는 초안을 만들고,
// Rubric Check가 빠진 기준을 찾아내는지(탐지율)와 멀쩡한 기준을 잘못 지적하는지(오경보율)를 잰다.
// - standard: 흔히 쓰는 표현(In conclusion, Some critics argue 등)으로 쓴 초안
// - paraphrase: 같은 내용을 덜 흔한 표현으로 바꾼 초안 (규칙 기반의 약점 측정용)
// 단어 수 정답은 engine.js와 독립된 계산(공백 분리)으로 낸다.
const fs = require("fs");
const path = require("path");
const E = require("../engine.js");

const EN_RUBRIC = `- Clear thesis statement in the introduction (20 pts)
- Uses at least 3 credible sources with in-text citations (20 pts)
- Addresses a counterargument and responds to it (20 pts)
- Uses specific evidence and examples to support each claim (15 pts)
- Conclusion restates the thesis and explains its significance (15 pts)
- Essay length is 400-600 words (10 pts)`;

const EN = {
  standard: {
    intro: "Every semester, students lose points for requirements they already knew about. Rubrics are shared on the first day, yet few students check their drafts against them before submitting.",
    thesis: "This essay argues that universities should give every student a simple rubric checker to use before submission.",
    noThesis: "Universities already offer many different tools to students.",
    evidence: "In a 2024 survey of 1,200 undergraduates, 41 percent said they had lost points for a rubric item they already knew about (Kim, 2024). For example, one student wrote a strong argument but forgot the required number of sources.",
    noEvidence: "Many students say they sometimes forget things. This can be frustrating for them and for their teachers.",
    body: "Early feedback also matters more than late feedback. Students who receive comments before grading revise more and improve on later work (Black, 2019).",
    thirdSource: "Instructors benefit as well, because they can spend grading time on ideas rather than missing pieces (Lee, 2021).",
    counter: "Some critics argue that such tools make students dependent and less careful. However, the checker only shows what is missing; students still do all of the thinking and writing themselves.",
    conclusion: "In conclusion, a rubric checker helps students meet expectations they already understand, gives feedback while it is still useful, and lets instructors focus on deeper learning.",
    noConclusion: "There are also many other tools that students use every day, such as calendars, timers, and note-taking apps.",
    padding: "Consider a typical first-year course with five major assignments. Each assignment comes with a rubric of six to eight criteria, and each criterion carries real weight in the final grade. When a student forgets one criterion, the cost is not only a lower score but also a missed chance to practice the skill that the criterion was meant to build. Writing centers try to help, but appointments fill up quickly near deadlines, and many students submit late at night when no tutor is available. A checker that runs in seconds fills exactly this gap, because it works at the moment the student is about to submit and needs no appointment at all. It also gives students a habit of rereading their own work against clear expectations, which is a skill they will keep using in later courses and in their careers."
  },
  paraphrase: {
    thesis: "I believe that every university ought to hand students a simple rubric checker before they turn in their papers.",
    evidence: "One recent study found that about four in ten undergraduates had lost credit for a rubric item they already knew about (Kim, 2024). One student, for instance, wrote a strong argument but forgot the required number of sources.",
    counter: "A common objection is that such tools make students dependent and less careful. Yet the checker only shows what is missing; students still do all of the thinking and writing themselves.",
    conclusion: "All things considered, a rubric checker helps students meet expectations they already understand, gives feedback while it is still useful, and lets instructors focus on deeper learning."
  }
};

const KO_RUBRIC = `1. 행사 목적과 기대 효과가 명확한가 (25점)
2. 예산 근거와 수치가 제시되어 있는가 (25점)
3. 일정과 담당자가 구체적으로 정해져 있는가 (20점)
4. 예상되는 반론과 한계를 다루었는가 (15점)
5. 분량 800~1500자 (15점)`;

const KO = {
  standard: {
    title: "기말고사 응원 간식 나눔 행사 제안서",
    purpose: "본 제안서의 목적은 기말고사 기간 학생들의 스트레스를 줄이고 학생회와 학생들 사이의 소통을 늘리는 것이다. 기대 효과는 학생회 인지도 상승과 다음 학기 행사 참여율 증가이다.",
    noPurpose: "이번 학기에도 기말고사 기간에 행사를 하려고 한다.",
    budget: "예산은 총 450,000원이다. 간식 200세트에 세트당 2,000원으로 400,000원, 홍보 포스터 제작에 50,000원을 배정한다.",
    noBudget: "예산은 필요한 만큼 적당히 쓸 예정이다.",
    schedule: "행사는 12월 10일 수요일 오전 11시부터 오후 2시까지 학생회관 로비에서 진행한다. 간식 구매와 배부는 회계 담당 수빈이 맡고, 홍보는 도윤이 맡는다.",
    dateOnly: "행사는 12월 10일 수요일 오전 11시부터 오후 2시까지 학생회관 로비에서 진행한다.",
    noSchedule: "행사는 기말고사 기간 중에 학생회관에서 진행한다.",
    counter: "물론 간식 나눔이 학업에 직접 도움이 되지 않는다는 반론도 있다. 그러나 지난 학기 설문에서 참여 학생 대부분이 시험 기간 휴식에 도움이 됐다고 답했고, 행사 규모를 작게 유지한다는 한계도 함께 관리한다.",
    padding: "지난 학기 같은 행사에는 약 180명이 참여했고, 행사 후 설문에서 응답자의 87%가 다음 학기에도 참여하고 싶다고 답했다. 특히 기숙사에 사는 1학년 학생들의 반응이 좋았는데, 시험 기간에 학교 안에서 쉬어 갈 공간과 계기가 생겼다는 의견이 많았다. 올해는 이 결과를 바탕으로 배부 시간을 점심시간에 맞추고, 줄이 길어지지 않도록 학생증 확인 절차를 간단하게 바꾼다. 남는 간식은 다음 날 도서관 앞에서 추가로 배부해 낭비를 줄이고, 행사 사진과 참여 인원은 학생회 계정에 공유해 다음 행사 기획의 근거로 삼는다. 행사가 끝나면 짧은 만족도 조사를 다시 실시해 이번 결과와 비교한다."
  },
  paraphrase: {
    purpose: "기말고사 기간 학생들의 스트레스를 덜어 주고 학생회와 학생들이 더 가까워지게 하려고 이 행사를 기획했다. 행사가 끝나면 학생회를 아는 학생이 늘고 다음 학기 행사 참여도 늘 것으로 본다.",
    counter: "간식 나눔이 공부에 직접 도움이 되느냐는 의문이 들 수 있다. 하지만 지난 학기 참여 학생 대부분이 시험 기간 휴식에 도움이 됐다고 답했고, 행사 규모도 작게 유지한다."
  }
};

function wc(t) { return (t.trim().match(/\S+/g) || []).length; }

function buildEN(style, drop) {
  const s = Object.assign({}, EN.standard, style === "paraphrase" ? EN.paraphrase : {});
  const p1 = s.intro + " " + (drop.thesis ? s.noThesis : s.thesis);
  const p2 = drop.evidence ? s.noEvidence : s.evidence;
  const p3 = s.body + (drop.source ? "" : " " + s.thirdSource);
  const paras = [p1, p2, p3];
  if (!drop.length) paras.push(s.padding);
  if (!drop.counter) paras.push(s.counter);
  paras.push(drop.conclusion ? s.noConclusion : s.conclusion);
  const refs = ["Black, P. \"Formative Assessment Revisited.\" Assessment in Education, 2019.", "Kim, J. \"Why Students Lose Points.\" Journal of College Teaching, 2024."];
  if (!drop.source) refs.push("Lee, S. \"Grading for Ideas.\" Teaching Quarterly, 2021.");
  const body = paras.join("\n\n");
  const words = wc(body);
  const truth = {
    1: drop.thesis ? "missing" : "met",
    2: drop.source ? "partial" : "met",
    3: drop.counter ? "missing" : "met",
    4: drop.evidence ? "missing" : "met",
    5: drop.conclusion ? "missing" : "met",
    6: words >= 400 && words <= 600 ? "met" : "missing"
  };
  return { draft: body + "\n\nWorks Cited\n" + refs.join("\n"), truth };
}

function buildKO(style, drop) {
  const s = Object.assign({}, KO.standard, style === "paraphrase" ? KO.paraphrase : {});
  const paras = [s.title, drop.purpose ? s.noPurpose : s.purpose, drop.budget ? s.noBudget : s.budget,
    drop.schedule === "none" ? s.noSchedule : drop.schedule === "dateOnly" ? s.dateOnly : s.schedule];
  if (!drop.length) paras.push(s.padding);
  if (!drop.counter) paras.push(s.counter);
  const draft = paras.join("\n\n");
  const chars = draft.replace(/\r?\n/g, "").length;
  const truth = {
    1: drop.purpose ? "missing" : "met",
    2: drop.budget ? "missing" : "met",
    3: drop.schedule === "none" ? "missing" : drop.schedule === "dateOnly" ? "partial" : "met",
    4: drop.counter ? "missing" : "met",
    5: chars >= 800 && chars <= 1500 ? "met" : "missing"
  };
  return { draft, truth };
}

function combos(keys) {
  const out = [];
  for (let m = 0; m < 1 << keys.length; m++) {
    const d = {};
    keys.forEach((k, i) => { if (m & (1 << i)) d[k] = true; });
    out.push(d);
  }
  return out;
}

const cases = [];
for (const style of ["standard", "paraphrase"]) {
  for (const d of combos(["thesis", "source", "counter", "evidence", "conclusion", "length"])) cases.push(Object.assign({ lang: "en", style, rubric: EN_RUBRIC }, buildEN(style, d)));
  for (const base of combos(["purpose", "budget", "counter", "length"])) {
    for (const sch of ["full", "dateOnly", "none"]) {
      const d = Object.assign({}, base, { schedule: sch });
      cases.push(Object.assign({ lang: "ko", style, rubric: KO_RUBRIC }, buildKO(style, d)));
    }
  }
}

const flagged = (st) => st === "missing" || st === "partial";
const stats = {};
function bucket(k) { return stats[k] || (stats[k] = { n: 0, exact: 0, gaps: 0, caught: 0, fine: 0, falseAlarm: 0 }); }
const errors = [];
for (const c of cases) {
  const r = E.checkAll(c.rubric, c.draft);
  r.results.forEach((x) => {
    const truth = c.truth[x.id];
    if (!truth) return;
    const kind = x.exact ? "code" : "rule";
    for (const key of [`${c.style}/${kind}`, `${c.style}/all`, `all/${kind}`, "all/all"]) {
      const b = bucket(key);
      b.n++;
      if (x.status === truth) b.exact++;
      if (truth !== "met") { b.gaps++; if (flagged(x.status)) b.caught++; }
      else { b.fine++; if (flagged(x.status)) b.falseAlarm++; }
    }
    if (flagged(truth) !== flagged(x.status) && errors.length < 400) errors.push({ lang: c.lang, style: c.style, criterion: x.criterion, truth, got: x.status });
  });
}

const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const rows = Object.entries(stats).sort().map(([k, b]) => ({
  group: k, judgments: b.n,
  gapDetection: `${b.caught}/${b.gaps} (${pct(b.caught, b.gaps)}%)`,
  falseAlarm: `${b.falseAlarm}/${b.fine} (${pct(b.falseAlarm, b.fine)}%)`,
  exactMatch: `${pct(b.exact, b.n)}%`
}));
const byCrit = {};
errors.forEach((e) => { const k = `${e.style} | ${e.criterion}`; byCrit[k] = (byCrit[k] || 0) + 1; });

const result = { drafts: cases.length, generated: new Date().toISOString().slice(0, 10), rows, missesByCriterion: byCrit };
fs.writeFileSync(path.join(__dirname, "accuracy_result.json"), JSON.stringify(result, null, 2));
console.log(`drafts: ${cases.length}`);
console.table(rows);
console.log("판정이 틀린 기준 (빠진 걸 못 찾았거나, 멀쩡한 걸 지적한 횟수):");
console.table(byCrit);
