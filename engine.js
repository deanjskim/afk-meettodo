/* Rubric Check engine — runs in the browser and in Node.
 * Quantitative criteria (word / character / paragraph / source counts) are computed exactly by code.
 * Qualitative criteria are estimated with rules here, or judged by Gemini on the server (api/check.js).
 */
(function (root) {
  const STATUS_LABEL = { met: "충족", partial: "부분 충족", missing: "미충족", review: "직접 확인" };
  const STATUS_VALUE = { met: 1, partial: 0.5, missing: 0, review: 0.5 };

  function num(s) { return parseInt(String(s).replace(/,/g, ""), 10); }
  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim(); }

  // ---------- Rubric parsing ----------
  const HEADER_CELL = /^(criteria|criterion|ratings?|pts|points|score|기준|평가\s*기준|평가\s*항목|항목|배점|점수|설명|description)$/i;
  // Rows copied from a table (Canvas rubric, Google Docs, Markdown) → "first meaningful cell (points)".
  function flattenTableRow(line) {
    if (!/\t|\|/.test(line)) return line;
    const cells = line.split(/\t|\|/).map((c) => c.trim()).filter(Boolean);
    if (!cells.length || cells.every((c) => /^:?-{2,}:?$/.test(c))) return "";
    if (cells.every((c) => HEADER_CELL.test(c))) return "";
    const textCell = cells.find((c) => /[A-Za-z가-힣]{2,}/.test(c) && !HEADER_CELL.test(c)) || "";
    const ptsCell = cells.slice().reverse().find((c) => /^(\d+(\.\d+)?)\s*(점|pts?|points?|%)?$/i.test(c));
    if (!textCell) return "";
    const pts = ptsCell ? parseFloat(ptsCell) : null;
    return pts != null && !/[(\[（]\s*\d/.test(textCell) ? `- ${textCell} (${pts}점)` : `- ${textCell}`;
  }

  function parseRubric(text) {
    const lines = String(text || "").split(/\r?\n/).map((l) => flattenTableRow(l.trim())).filter((l) => l.length >= 3);
    const bulletRe = /^([-*•·▪︎◦]|\d+[.)]|[a-zA-Z][.)]|\[[ xX]?\])\s+/;
    const hasBullets = lines.some((l) => bulletRe.test(l));
    const picked = hasBullets ? lines.filter((l) => bulletRe.test(l)) : lines;
    return picked.map((line, i) => {
      const clean = line.replace(bulletRe, "").trim();
      const w = clean.match(/[(\[（]\s*(\d+(?:\.\d+)?)\s*(점|pts?|points?|%)\s*[)\]）]/i) || clean.match(/(\d+(?:\.\d+)?)\s*(점|pts|points)\b/i);
      const text = clean.replace(/[(\[（]\s*\d+(?:\.\d+)?\s*(점|pts?|points?|%)\s*[)\]）]/gi, "").trim();
      return { id: i + 1, text, weight: w ? parseFloat(w[1]) : null };
    }).filter((c) => c.text.length >= 2);
  }

  // ---------- Draft analysis ----------
  function splitParagraphs(draft) {
    const t = String(draft || "").replace(/\r/g, "").trim();
    if (!t) return [];
    let paras = t.split(/\n\s*\n/);
    if (paras.length === 1) paras = t.split(/\n/);
    return paras.map((p) => p.trim()).filter(Boolean);
  }

  function splitSentences(draft) {
    return String(draft || "").replace(/\r/g, "").split(/\n+/).flatMap((line) =>
      line.split(/(?<=[.!?。])\s+/)).map((s) => s.trim()).filter((s) => s.length > 1);
  }

  const REF_HEADING = /^(references?|works cited|bibliography|sources|참고\s*문헌|참고\s*자료|출처)\s*:?\s*$/i;

  function bodyAndRefs(draft) {
    const lines = String(draft || "").replace(/\r/g, "").split("\n");
    const idx = lines.findIndex((l) => REF_HEADING.test(l.trim()));
    if (idx === -1) return { body: lines.join("\n"), refs: [] };
    return {
      body: lines.slice(0, idx).join("\n"),
      refs: lines.slice(idx + 1).map((l) => l.trim()).filter((l) => l.length > 3)
    };
  }

  function findCitations(draft) {
    const { body, refs } = bodyAndRefs(draft);
    const keys = new Set();
    const paren = /\(([A-Z가-힣][A-Za-z가-힣'’\-]+(?:\s+(?:et al\.?|&|and|외)\s*[A-Za-z가-힣'’\-]*)?),?\s*(\d{4}[a-z]?)[^)]*\)/g;
    let m;
    while ((m = paren.exec(body))) keys.add((m[1].split(/\s/)[0] + " " + m[2]).toLowerCase());
    const bracket = /\[(\d{1,3})\]/g;
    while ((m = bracket.exec(body))) keys.add("#" + m[1]);
    const inline = body.split("\n").filter((l) => /^\s*(출처|source)\s*[:：]/i.test(l));
    inline.forEach((l) => keys.add(norm(l).toLowerCase()));
    const count = Math.max(keys.size, refs.length);
    return { count, inText: keys.size, refEntries: refs.length };
  }

  function analyzeDraft(draft) {
    const text = String(draft || "");
    const { body } = bodyAndRefs(text);
    const words = (body.trim().match(/\S+/g) || []).length;
    return {
      words,
      chars: body.replace(/\r?\n/g, "").length,
      charsNoSpace: body.replace(/\s/g, "").length,
      paragraphs: splitParagraphs(body).length,
      sentences: splitSentences(body).length,
      citations: findCitations(text)
    };
  }

  // ---------- Quantitative checks (exact) ----------
  function rangeStatus(value, min, max) {
    if ((min == null || value >= min) && (max == null || value <= max)) return "met";
    const target = value < (min ?? -Infinity) ? min : max;
    return Math.abs(value - target) <= target * 0.1 ? "partial" : "missing";
  }

  function quantCheck(crit, stats) {
    const t = crit.text;
    let m;
    // Words
    if ((m = t.match(/(\d[\d,]*)\s*(?:-|~|–|—|to)\s*(\d[\d,]*)\s*(words?|단어)/i))) {
      const min = num(m[1]), max = num(m[2]);
      return mk(rangeStatus(stats.words, min, max), `현재 ${stats.words}단어 · 기준 ${min}–${max}단어`, "words", stats.words < min ? `${min - stats.words}단어 이상 보충하세요` : `${stats.words - max}단어 이상 줄이세요`);
    }
    if ((m = t.match(/(?:at least|minimum(?: of)?|최소)\s*(\d[\d,]*)\s*(words?|단어)/i)) || (m = t.match(/(\d[\d,]*)\s*(words?|단어)\s*(이상|or more)/i))) {
      const min = num(m[1]);
      return mk(rangeStatus(stats.words, min, null), `현재 ${stats.words}단어 · 기준 ${min}단어 이상`, "words", `${min - stats.words}단어 이상 보충하세요`);
    }
    if ((m = t.match(/(?:no more than|maximum(?: of)?|최대|under|up to)\s*(\d[\d,]*)\s*(words?|단어)/i)) || (m = t.match(/(\d[\d,]*)\s*(단어)\s*(이내|이하)/))) {
      const max = num(m[1]);
      return mk(rangeStatus(stats.words, null, max), `현재 ${stats.words}단어 · 기준 ${max}단어 이하`, "words", `${stats.words - max}단어 이상 줄이세요`);
    }
    // Characters (Korean 자, counted with spaces)
    if ((m = t.match(/(\d[\d,]*)\s*(?:-|~|–|—)\s*(\d[\d,]*)\s*자/))) {
      const min = num(m[1]), max = num(m[2]);
      return mk(rangeStatus(stats.chars, min, max), `현재 ${stats.chars}자(공백 포함) · 기준 ${min}–${max}자`, "chars", stats.chars < min ? `${min - stats.chars}자 이상 보충하세요` : `${stats.chars - max}자 이상 줄이세요`);
    }
    if ((m = t.match(/(\d[\d,]*)\s*자\s*(이상)/))) {
      const min = num(m[1]);
      return mk(rangeStatus(stats.chars, min, null), `현재 ${stats.chars}자(공백 포함) · 기준 ${min}자 이상`, "chars", `${min - stats.chars}자 이상 보충하세요`);
    }
    if ((m = t.match(/(\d[\d,]*)\s*자\s*(이내|이하)/))) {
      const max = num(m[1]);
      return mk(rangeStatus(stats.chars, null, max), `현재 ${stats.chars}자(공백 포함) · 기준 ${max}자 이하`, "chars", `${stats.chars - max}자 이상 줄이세요`);
    }
    // Sources / citations
    if ((m = t.match(/(\d+)\s*(?:개\s*)?(?:이상의?\s*)?(?:(?:scholarly|credible|academic|peer[- ]reviewed|reliable|신뢰할 수 있는|공신력 있는)\s+)?(sources?|citations?|references?|출처|참고\s*문헌|인용)/i))) {
      const need = num(m[1]);
      const have = stats.citations.count;
      const st = have >= need ? "met" : have > 0 ? "partial" : "missing";
      return mk(st, `찾은 출처 ${have}개 · 기준 ${need}개 이상`, "sources", `출처를 ${need - have}개 더 추가하고 본문에 인용 표시를 넣으세요`);
    }
    // Paragraphs
    if ((m = t.match(/(\d+)\s*(?:개\s*)?(?:이상의?\s*)?(paragraphs?|문단|단락)/i))) {
      const need = num(m[1]);
      const atLeast = /at least|minimum|이상|최소/i.test(t);
      const have = stats.paragraphs;
      const ok = atLeast ? have >= need : have === need;
      return mk(ok ? "met" : Math.abs(have - need) === 1 ? "partial" : "missing", `현재 ${have}문단 · 기준 ${need}문단${atLeast ? " 이상" : ""}`, "paragraphs", `문단 수를 ${need}${atLeast ? "개 이상" : "개"}로 맞추세요`);
    }
    return null;

    function mk(status, detail, kind, fixIfBad) {
      return { status, detail, kind, exact: true, evidence: "", fix: status === "met" ? "" : fixIfBad, engine: "code" };
    }
  }

  // ---------- Qualitative estimation (rule fallback) ----------
  const CONCEPTS = [
    { name: "counter", crit: /(counter|opposing|rebut|objection|반론|반대\s*(의견|입장|논거)|한계)/i,
      draft: /(critics|opponents|some (may|might|would) (argue|say|claim)|others argue|counter-?argument|on the other hand|admittedly|it is true that|반면|반론|비판도|반대 의견|물론 .{0,20}(있|수))/i,
      fix: "반대 의견을 한 문단 추가하고, 왜 그 의견이 부족한지 반박하세요" },
    { name: "conclusion", crit: /(conclu|결론|마무리|요약)/i,
      draft: /(in conclusion|to conclude|in summary|overall,|ultimately|결론적으로|요약하면|정리하면|마지막으로)/i, where: "last",
      fix: "마지막 문단에서 주장을 다시 정리하고 의미를 한 문장으로 마무리하세요" },
    { name: "schedule", crit: /(일정|schedule|timeline|deadline|마감|담당|역할|owner|responsib)/i,
      draft: null, fix: "날짜·시간과 함께 각 일을 맡을 담당자 이름을 적으세요" },
    { name: "thesis", crit: /(thesis|main (claim|argument)|central (claim|argument)|주장|논지|핵심 메시지|목표)/i,
      draft: /(this (essay|paper|report) (argues|will argue|claims|contends|shows)|I (will )?argue|I contend|this paper proposes|주장한다|주장하고자|제안한다|목표(는|로)|본 (보고서|제안서)는)/i, where: "first",
      fix: "첫 문단 끝에 글 전체의 주장을 한 문장으로 분명하게 쓰세요" },
    { name: "intro", crit: /(introduc|hook|opening|서론|도입)/i, draft: null, where: "first",
      fix: "첫 문단에서 독자의 관심을 끄는 문장으로 시작하고 배경을 짧게 소개하세요" },
    { name: "flow", crit: /(transition|organiz|structure|coheren|flow|구성|흐름|연결|논리)/i,
      draft: /(however|moreover|furthermore|therefore|in addition|first|second|finally|as a result|그러나|또한|따라서|첫째|둘째|마지막으로|그 결과|이에 따라)/gi,
      fix: "문단 사이에 연결어(However, Therefore 등)를 넣어 흐름을 분명하게 하세요" },
    { name: "citationStyle", crit: /(citation\s*style|reference\s*format|works\s*cited|bibliography|출처\s*형식|인용\s*형식|참고\s*문헌\s*형식)/i,
      draft: /(works cited|references|bibliography|참고\s*문헌|참고\s*자료|\([A-Za-z가-힣]+,?\s*\d{4}\)|\[\d{1,3}\])/i,
      fix: "본문 인용((저자, 연도) 또는 [번호])과 끝부분 참고문헌(Works Cited) 형식을 맞춰 적으세요" },
    { name: "mechanics", crit: /(grammar|spelling|mechanic|punctuation|문법|맞춤법|오탈자|형식|format|MLA|APA|font|폰트)/i, review: true,
      fix: "문법·형식은 직접 한 번 더 확인하세요" },
    { name: "evidence", crit: /(evidence|data|statistic|example|support|근거|사례|데이터|수치|통계)/i,
      draft: /(\d+(\.\d+)?\s*(%|percent|퍼센트|명|개|배|시간|분|원|만원|달러|세트|회|won|dollars?)|for example|for instance|according to|예를 들어|예컨대|조사에 따르면|결과에 따르면)/i,
      fix: "주장마다 구체적인 수치나 사례를 하나 이상 붙이세요" },
    { name: "purpose", crit: /(purpose|objective|aim|목적|취지)/i,
      draft: /(in order to|aims? to|purpose of|objective is|this (proposal|report|paper) (proposes|aims)|목적(은|으로)|취지(는|로)|위해 .{0,30}(제안|기획|작성)|기대 효과)/i, where: "first",
      fix: "첫 문단에 글이나 프로젝트의 목적과 기대 효과를 한 문장으로 분명하게 쓰세요" },
    { name: "audience", crit: /(audience|target\s*(reader|user|group)|readership|독자|대상\s*(독자|사용자)|타깃)/i,
      draft: /(for (students|readers|users|instructors|beginners|non-developers|teams)|target (audience|users)|독자|대상자|대학생|비개발자|직장인|사용자|학생회|참가자)/i,
      fix: "이 글이나 도구를 읽고 쓸 구체적인 대상(독자·사용자)을 본문에 명시하세요" },
    { name: "title", crit: /(clear\s*title|descriptive\s*title|\btitle\b|제목|표제)/i, draft: null, where: "first",
      fix: "글 맨 첫 줄에 내용을 한눈에 보여 주는 제목을 따로 적어 주세요" }
  ];

  const STOP = new Set("the a an and or of to in on for with is are be by as at that this it its from your their has have should must will can 및 의 을 를 이 가 은 는 에 에서 로 으로 와 과 한 있는 하는 했는가 하는가 있는가 되는가 여부 포함 대한 통해 모든 각".split(" "));
  function keywords(s) {
    return (String(s).toLowerCase().match(/[a-z]{3,}|[가-힣]{2,}/g) || [])
      .map((w) => w.replace(/(ing|ed|es|s)$/, "").replace(/(했는가|하는가|되는가|인가|는가|했는지|하는지|되어|하고|하는|되고|되는|했다|한다|된다)$/, "").replace(/(을|를|이|가|은|는|의|에|과|와|으로|로|도|만|나)$/, ""))
      .filter((w) => w.length >= 2 && !STOP.has(w));
  }

  function bestSentence(sentences, crit, filter) {
    const kws = Array.from(new Set(keywords(crit.text)));
    let best = null, score = 0;
    for (const s of sentences) {
      if (filter && !filter(s)) continue;
      const low = s.toLowerCase();
      const sc = kws.filter((k) => low.includes(k)).length;
      if (sc > score) { score = sc; best = s; }
    }
    const ratio = kws.length ? score / kws.length : 0;
    return { sentence: best, score, ratio, strong: score >= 2 && ratio >= 0.35 };
  }

  function ruleCheck(crit, draft, stats) {
    const q = quantCheck(crit, stats);
    if (q) return q;
    const { body } = bodyAndRefs(draft);
    let paras = splitParagraphs(body);
    // A short first line without sentence punctuation is a title, not the opening paragraph.
    if (paras.length > 1 && !paras[0].includes("\n") && paras[0].length <= 40 && !/[.!?。]$/.test(paras[0])) paras = paras.slice(1);
    const sentences = splitSentences(body);
    const concept = CONCEPTS.find((c) => c.crit.test(crit.text));
    if (concept) {
      if (concept.review) return out("review", "", "자동으로 판단하기 어려운 기준이에요", concept.fix);
      let scope = sentences;
      if (concept.where === "first" && paras[0]) scope = splitSentences(paras[0]);
      if (concept.where === "last" && paras.length) scope = splitSentences(paras[paras.length - 1]);
      if (concept.name === "citationStyle") {
        const lines = String(draft || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const hit = lines.find((l) => concept.draft.test(l));
        return hit ? out("met", hit, "인용·참고문헌 표기를 찾았어요", "") : out("missing", "", "인용·참고문헌 표기를 찾지 못했어요", concept.fix);
      }
      if (concept.name === "intro") {
        const first = paras[0] || "";
        return first.length > 80 ? out("met", splitSentences(first)[0] || "", "첫 문단에 도입부가 있어요", "")
          : out("partial", splitSentences(first)[0] || "", "도입부가 짧아요", concept.fix);
      }
      if (concept.name === "title") {
        const firstLine = String(body || "").split(/\r?\n/).map((l) => l.trim()).find(Boolean) || "";
        if (!firstLine) return out("missing", "", "제목을 찾지 못했어요", concept.fix);
        return (firstLine.length >= 4 && firstLine.length <= 70 && !/[.!?。]$/.test(firstLine))
          ? out("met", firstLine, "첫 줄에 제목이 있어요", "")
          : out("partial", splitSentences(firstLine)[0] || firstLine.slice(0, 60), "첫 줄이 독립된 제목 형식인지 확인하세요", concept.fix);
      }
      if (concept.name === "schedule") {
        const dateRe = /(\d{1,2}\s*월\s*\d{1,2}\s*일|\d{1,2}\/\d{1,2}|\d{1,2}\s*시|오전|오후|(mon|tues|wednes|thurs|fri|satur|sun)day|week \d|[월화수목금토일]요일)/i;
        const roleRe = /(담당|책임자|맡(는다|기로|아)|owner|lead|in charge|responsible)/i;
        const d = sentences.find((x) => dateRe.test(x)), r = sentences.find((x) => roleRe.test(x));
        if (d && r) return out("met", r, "날짜와 담당자가 모두 있어요", "");
        if (d || r) return out("partial", d || r, d ? "날짜는 있지만 담당자가 없어요" : "담당자는 있지만 날짜가 없어요", concept.fix);
        const rs = bestSentence(sentences, crit);
        if (rs.score >= 1) return out("partial", rs.sentence, "관련 내용은 있지만 날짜나 담당자가 구체적이지 않아요", concept.fix);
        return out("missing", "", "날짜와 담당자를 찾지 못했어요", concept.fix);
      }
      if (concept.name === "flow") {
        const hits = (body.match(concept.draft) || []).length;
        const ev = sentences.find((s) => new RegExp(concept.draft.source, "i").test(s)) || "";
        return hits >= 4 ? out("met", ev, `연결어 ${hits}개 사용`, "")
          : hits >= 2 ? out("partial", ev, `연결어 ${hits}개 사용`, concept.fix) : out("missing", "", `연결어 ${hits}개 사용`, concept.fix);
      }
      let hits = scope.filter((x) => concept.draft.test(x));
      // "예산 근거와 수치"처럼 기준에 구체적 대상이 있으면, 그 대상과 무관한 숫자 문장은 근거로 치지 않는다.
      if (concept.name === "evidence") {
        const generic = /^(근거|수치|사례|데이터|통계|제시|evidence|data|statistic|exampl|specific|support|claim|each|use|이|있)/;
        const specific = Array.from(new Set(keywords(crit.text))).filter((k) => !generic.test(k) && (/[가-힣]/.test(k) ? k.length >= 2 : k.length >= 5));
        if (specific.length) hits = hits.filter((x) => specific.some((k) => x.toLowerCase().includes(k)));
      }
      if (hits.length) {
        const pick = bestSentence(hits, crit).sentence || hits[0];
        return out("met", pick, "관련 표현을 찾았어요", "");
      }
      const near = sentences.find((s) => concept.draft.test(s));
      if (near) return out("partial", near, concept.where === "first" ? "첫 문단이 아닌 곳에 있어요" : concept.where === "last" ? "마지막 문단이 아닌 곳에 있어요" : "관련 표현이 약해요", concept.fix);
      const rescue = bestSentence(sentences, crit);
      if (rescue.score >= 2 && rescue.ratio >= 0.25) return out("partial", rescue.sentence, "관련 내용은 있지만 기준을 다 채웠는지 확인이 필요해요", concept.fix);
      return out("missing", "", "관련 문장을 찾지 못했어요", concept.fix);
    }
    const { sentence, score, strong } = bestSentence(sentences, crit);
    if (strong) return out("met", sentence, "기준의 핵심어가 들어 있어요", "");
    if (score >= 1) return out("partial", sentence, "기준과 관련된 내용이 약해요", `"${crit.text}" 내용을 더 분명하게 써 주세요`);
    return out("missing", "", "관련 문장을 찾지 못했어요", `"${crit.text}" 내용을 추가하세요`);

    function out(status, evidence, detail, fix) {
      return { status, evidence: evidence || "", detail, fix: status === "met" ? "" : fix, exact: false, engine: "rule" };
    }
  }

  // ---------- Quote verification (used for AI output) ----------
  function quoteInDraft(quote, draft) {
    const q = norm(quote).replace(/[“”"']/g, "");
    if (q.length < 4) return false;
    return norm(draft).replace(/[“”"']/g, "").includes(q);
  }

  function checkAll(rubricText, draft) {
    const criteria = parseRubric(rubricText);
    const stats = analyzeDraft(draft);
    const results = criteria.map((c) => Object.assign({ id: c.id, criterion: c.text, weight: c.weight }, ruleCheck(c, draft, stats)));
    return { criteria, stats, results, summary: summarize(results) };
  }

  // Merge AI judgments into rule results: exact (code) checks always win; AI quotes must exist in the draft.
  function mergeAI(base, aiItems, draft) {
    const byId = new Map((aiItems || []).map((x) => [Number(x.id), x]));
    const results = base.results.map((r) => {
      if (r.exact) return r;
      const a = byId.get(r.id);
      if (!a || !STATUS_LABEL[a.status]) return r;
      let status = a.status, evidence = String(a.quote || "").trim(), detail = String(a.reason || "").trim();
      if (a.quoteRejected || (evidence && !quoteInDraft(evidence, draft))) {
        evidence = "";
        if (status === "met") status = "partial";
        detail = (detail ? detail + " · " : "") + "AI가 제시한 인용문이 원문에 없어 제외했어요";
      }
      if (status === "met" && !evidence) status = "partial";
      const example = status === "met" ? "" : String(a.example || "").trim().slice(0, 400);
      return Object.assign({}, r, { status, evidence, detail, fix: status === "met" ? "" : String(a.fix || r.fix || "").trim(), example, engine: "ai" });
    });
    return Object.assign({}, base, { results, summary: summarize(results) });
  }

  function summarize(results) {
    const counts = { met: 0, partial: 0, missing: 0, review: 0 };
    results.forEach((r) => counts[r.status]++);
    const weighted = results.some((r) => r.weight != null);
    let score = null, total = null;
    if (weighted) {
      const known = results.filter((r) => r.weight != null);
      const avg = known.reduce((s, r) => s + r.weight, 0) / known.length;
      total = 0; score = 0;
      results.forEach((r) => { const w = r.weight != null ? r.weight : avg; total += w; score += w * STATUS_VALUE[r.status]; });
      score = Math.round(score * 10) / 10; total = Math.round(total * 10) / 10;
    }
    return { counts, total: results.length, score, maxScore: total };
  }

  // Fixes ranked by how many points they can recover (weight × missing share); unweighted rubrics rank missing before partial.
  function priorities(report, n) {
    const results = report.results.filter((r) => r.status === "missing" || r.status === "partial");
    const known = report.results.filter((r) => r.weight != null);
    const avg = known.length ? known.reduce((s, r) => s + r.weight, 0) / known.length : null;
    return results.map((r) => {
      const w = r.weight != null ? r.weight : avg;
      const gain = w != null ? Math.round(w * (1 - STATUS_VALUE[r.status]) * 10) / 10 : null;
      return Object.assign({}, r, { gain });
    }).sort((a, b) => (b.gain ?? (b.status === "missing" ? 1 : 0.5)) - (a.gain ?? (a.status === "missing" ? 1 : 0.5)) || a.id - b.id)
      .slice(0, n || 3);
  }

  function checklistText(report) {
    const todo = report.results.filter((r) => r.status !== "met");
    const lines = ["📝 제출 전 수정 체크리스트", `충족 ${report.summary.counts.met}/${report.summary.total}개` + (report.summary.score != null ? ` · 예상 ${report.summary.score}/${report.summary.maxScore}점` : "")];
    if (!todo.length) lines.push("모든 기준을 충족했어요. 마지막으로 오탈자만 확인하세요!");
    todo.forEach((r) => {
      lines.push(`□ [${STATUS_LABEL[r.status]}] ${r.criterion}${r.fix ? " → " + r.fix : ""}`);
      if (r.example) lines.push(`   예시: ${r.example}`);
    });
    return lines.join("\n");
  }

  function buildPrompt(rubricText, draft) {
    const list = parseRubric(rubricText).map((c) => `${c.id}. ${c.text}`).join("\n");
    return `You are a strict but fair grader. Judge the DRAFT against each RUBRIC criterion.
Rules:
- status: "met" (fully satisfied), "partial" (attempted but incomplete), "missing" (not present), or "review" (cannot be judged from text, e.g. formatting/spelling).
- quote: copy ONE sentence from the DRAFT, character for character, that best supports your judgment. If nothing in the draft supports it, use "". Never invent or paraphrase quotes.
- reason: one short sentence in Korean explaining the judgment.
- fix: one short, concrete instruction in Korean for how to fix it ("" if met).
- example: if not met, ONE example sentence the writer could add, written in the same language as the DRAFT ("" if met).
- Do not judge word counts, character counts, paragraph counts, or number of sources; code handles those. For such criteria return status "review".
Return ONLY a JSON array: [{"id":1,"status":"met","quote":"...","reason":"...","fix":"","example":""}]

RUBRIC:
${list}

DRAFT:
${String(draft).slice(0, 20000)}`;
  }

  const api = { parseRubric, analyzeDraft, checkAll, mergeAI, quoteInDraft, checklistText, priorities, buildPrompt, STATUS_LABEL };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.RubricEngine = api;
})(typeof window !== "undefined" ? window : globalThis);
