// Builds 10 benchmark drafts with known word / citation counts for the "ChatGPT vs Rubric Check" comparison.
// Run: node bench/make_cases.js  → writes bench/cases.json and bench/GPT_TEST.md
const fs = require("fs");
const path = require("path");
const E = require("../engine.js");
const POOL = [
  "Students lose many hours each semester to tasks that do not help them learn.",
  "Deadlines are often hidden inside long syllabi that few people read twice.",
  "Feedback that arrives after grading rarely changes how a student writes the next paper.",
  "A short check before submission can catch requirements that are easy to forget.",
  "Many instructors repeat the same rubric comments every single week.",
  "When basic requirements are met, graders can focus on the quality of ideas.",
  "Group projects add another layer of coordination that consumes time.",
  "Clear criteria help students plan their work before they start writing.",
  "Students who revise with a checklist tend to submit more complete work.",
  "Time saved on routine checks can be spent on reading and thinking.",
  "Tools that explain what is missing are more useful than tools that only give a score.",
  "Trust grows when every judgment points to a sentence the student actually wrote."
];
const AUTHORS = ["Kim", "Lee", "Park", "Choi", "Jung", "Han", "Smith", "Brown"];
let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const cases = [];
for (let i = 1; i <= 10; i++) {
  const nPara = 3 + Math.floor(rnd() * 4);
  const nCite = 1 + Math.floor(rnd() * 5);
  const paras = [];
  for (let p = 0; p < nPara; p++) {
    const k = 3 + Math.floor(rnd() * 5);
    const sents = [];
    for (let j = 0; j < k; j++) sents.push(POOL[Math.floor(rnd() * POOL.length)]);
    paras.push(sents);
  }
  const refs = [];
  for (let c = 0; c < nCite; c++) {
    const a = AUTHORS[c], y = 2015 + c;
    const para = paras[c % paras.length];
    para[para.length - 1] = para[para.length - 1].replace(/\.$/, ` (${a}, ${y}).`);
    refs.push(`${a}, A. "Study ${c + 1} on Student Work." Journal of Learning, ${y}.`);
  }
  const draft = paras.map((s) => s.join(" ")).join("\n\n") + "\n\nWorks Cited\n" + refs.join("\n");
  const st = E.analyzeDraft(draft);
  cases.push({ id: i, draft, truth: { words: st.words, paragraphs: st.paragraphs, sources: st.citations.count } });
}
fs.writeFileSync(path.join(__dirname, "cases.json"), JSON.stringify(cases, null, 2));

let md = `# ChatGPT vs Rubric Check — 세기 정확도 비교 (C2 · C4 근거용)

정답은 Rubric Check 코드가 센 값이에요 (본문 공백 기준 단어 수, Works Cited 앞까지 · 빈 줄 기준 문단 · 참고문헌 항목 수).

## 방법 (10분)
1. ChatGPT(또는 Gemini 앱) **새 채팅**을 열고, 아래 케이스마다 프롬프트를 그대로 붙여넣는다.
2. 답한 숫자를 표에 적는다. **케이스마다 새 채팅**에서 한다.
3. 오차(|GPT − 정답|)와 정답 여부를 기록한다. 단어 수는 ±2% 이내면 정답으로 친다.
4. 결과 문장 예시: "같은 초안 10개에서 ChatGPT의 단어 수 평균 오차는 N단어(정답률 n/10), Rubric Check는 0단어(10/10)."

## 기록표
| 케이스 | 정답 단어 | GPT 단어 | 정답 문단 | GPT 문단 | 정답 출처 | GPT 출처 |
|---|---|---|---|---|---|---|
${cases.map((c) => `| ${c.id} | ${c.truth.words} |  | ${c.truth.paragraphs} |  | ${c.truth.sources} |  |`).join("\n")}

## 프롬프트
`;
cases.forEach((c) => {
  md += `\n### 케이스 ${c.id}\n\`\`\`\nCount the following for the essay below and answer with three numbers only: (1) number of words in the body (exclude the Works Cited list), (2) number of paragraphs in the body, (3) number of sources in the Works Cited list.\n\n${c.draft}\n\`\`\`\n`;
});
md += `
## 인용문 검증 테스트 (선택, 5분)
ChatGPT에 샘플 에세이 루브릭과 초안(사이트의 "샘플로 체험하기" 내용)을 주고 "각 기준마다 초안에서 근거 문장을 그대로 인용해줘"라고 요청한다.
돌려받은 인용문을 초안에서 Ctrl+F로 찾아, **초안에 글자 그대로 없는 인용문 수**를 센다.
Rubric Check는 원문에 없는 인용문을 자동으로 버리므로 이 값이 구조적으로 0이다.
`;
fs.writeFileSync(path.join(__dirname, "GPT_TEST.md"), md);
console.log(cases.map((c) => `case ${c.id}: ${c.truth.words} words, ${c.truth.paragraphs} paras, ${c.truth.sources} sources`).join("\n"));
