(function () {
  const E = window.RubricEngine;
  const $ = (id) => document.getElementById(id);
  const rubricIn = $("rubric-input"), draftIn = $("draft-input"), checkBtn = $("check-btn");
  const inputMsg = $("input-msg"), result = $("result"), list = $("result-list");
  const checklistOut = $("checklist-output"), checklistStatus = $("checklist-status");
  const swClock = $("sw-clock"), swToggle = $("sw-toggle-btn"), swReset = $("sw-reset-btn");
  const swCompare = $("sw-compare"), swManualVal = $("sw-manual-val"), swToolVal = $("sw-tool-val");
  const swSpeedup = $("sw-speedup"), swAvg = $("sw-avg");
  const SW_KEY = "rubric_check_manual_times_v1";
  let lastReport = null, prevSnapshot = null, lastToolMs = 0, runCounter = 0;
  const snapshot = (report) => Object.fromEntries(report.results.map((r) => [r.id, r.status]));
  let swRunning = false, swStartAt = 0, swTimer = null, swLastManualSec = null;

  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  function loadSample(key) {
    const s = window.SAMPLES[key];
    rubricIn.value = s.rubric;
    draftIn.value = s.draft;
    inputMsg.classList.add("hidden");
    prevSnapshot = null;
    updateMeta();
  }
  function updateMeta() {
    const n = rubricIn.value.trim() ? E.parseRubric(rubricIn.value).length : 0;
    const st = E.analyzeDraft(draftIn.value);
    const rm = $("rubric-meta"), dm = $("draft-meta");
    if (rm) { rm.textContent = `기준 ${n}개 인식`; rm.classList.toggle("ok", n > 0); }
    if (dm) { dm.textContent = `${st.words}단어 · ${st.chars}자 · 출처 ${st.citations.count}개`; dm.classList.toggle("ok", st.words > 0); }
    checkBtn.classList.toggle("ready", n > 0 && st.words > 0);
  }
  rubricIn.addEventListener("input", updateMeta);
  draftIn.addEventListener("input", updateMeta);
  $("sample-btn").addEventListener("click", () => loadSample("essay"));
  $("sample-proposal-btn").addEventListener("click", () => loadSample("proposal"));
  $("sample-hackathon-btn").addEventListener("click", () => loadSample("hackathon"));
  $("sample-resume-btn").addEventListener("click", () => loadSample("resume"));
  $("sample-report-btn").addEventListener("click", () => loadSample("report"));

  let samplePromise = null;
  function getSample() {
    if (!samplePromise) {
      samplePromise = (window.claude && typeof window.claude.use === "function")
        ? window.claude.use("sample").catch(() => null)
        : Promise.resolve(null);
    }
    return samplePromise;
  }

  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(null), ms))]);
  }

  async function askClaude(rubric, draft) {
    const sample = await withTimeout(getSample(), 4000);
    if (!sample) return null;
    try {
      const value = await withTimeout(sample.json(E.buildPrompt(rubric, draft), { modelTier: "quick" }), 30000);
      const arr = Array.isArray(value) ? value : (value && Array.isArray(value.items) ? value.items : null);
      return arr && arr.length ? arr : null;
    } catch (e) { return null; }
  }

  async function askServer(rubric, draft) {
    if (location.protocol === "file:") return null;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 25000);
      const r = await fetch("/api/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rubric, draft }), signal: ctrl.signal });
      clearTimeout(t);
      if (!r.ok) return null;
      const d = await r.json();
      return Array.isArray(d.items) && d.items.length ? d.items : null;
    } catch (e) { return null; }
  }

  async function askAI(rubric, draft) {
    return (await askClaude(rubric, draft)) || (await askServer(rubric, draft));
  }

  function render(report, engine, baseline, aiPending) {
    const sum = report.summary, c = sum.counts, st = report.stats;
    result.classList.remove("hidden");
    if (sum.score != null) {
      $("score-main").textContent = `${sum.score} / ${sum.maxScore}점`;
      $("score-sub").textContent = "예상 점수 (부분 충족은 절반으로 계산)";
    } else {
      $("score-main").textContent = `${c.met} / ${sum.total}`;
      $("score-sub").textContent = "충족한 기준 수";
    }
    $("counts").textContent = `✅ 충족 ${c.met} · ⚠️ 부분 ${c.partial} · ❌ 미충족 ${c.missing}` + (c.review ? ` · 👀 직접 확인 ${c.review}` : "");
    $("stats").textContent = `초안: ${st.words}단어 · ${st.chars}자(공백 포함) · ${st.paragraphs}문단 · 출처 ${st.citations.count}개`;
    const badge = $("engine-badge");
    badge.textContent = engine === "ai" ? "✨ AI 판정 + 코드 계산" : aiPending ? "규칙 판정 완료 · AI가 더 정밀하게 보는 중…" : "규칙 기반 판정 + 코드 계산";
    badge.className = "badge" + (engine === "ai" ? "" : " rule") + (aiPending ? " pending" : "");

    const delta = $("delta");
    if (baseline) {
      const improved = report.results.filter((r) => baseline[r.id] && rank(r.status) > rank(baseline[r.id])).length;
      const worse = report.results.filter((r) => baseline[r.id] && rank(r.status) < rank(baseline[r.id])).length;
      delta.textContent = `지난 점검 대비 개선 ${improved}개` + (worse ? ` · 나빠짐 ${worse}개` : "");
      delta.classList.remove("hidden");
    } else delta.classList.add("hidden");
    renderPriorities(report);

    const order = { missing: 0, partial: 1, review: 2, met: 3 };
    const items = report.results.slice().sort((a, b) => order[a.status] - order[b.status] || a.id - b.id);
    const card = (r, idx) => `
      <article class="item ${r.status}">
        <div class="item-head">
          <span class="chip ${r.status}">${E.STATUS_LABEL[r.status]}</span>
          <div>
            <div class="crit">${esc(r.criterion)}${r.weight != null ? ` <span class="weight">(${r.weight}점)</span>` : ""}</div>
            <p class="detail">${esc(r.detail || "")}${r.exact ? '<span class="tag exact">코드로 정확히 계산</span>' : r.engine === "ai" ? '<span class="tag">AI 판정</span>' : '<span class="tag">규칙 추정</span>'}</p>
          </div>
        </div>
        ${r.evidence ? `<div class="quote"><div class="quote-head"><small>📍 내 초안에서 찾은 근거 · 원문 대조 확인됨</small><button type="button" class="btn-jump" data-idx="${idx}" aria-label="${esc(r.criterion)} 근거 문장을 초안에서 보기">초안에서 보기</button></div>“${esc(r.evidence)}”</div>` : ""}
        ${r.fix ? `<p class="fix"><b>고칠 점</b> ${esc(r.fix)}</p>` : ""}
        ${r.example ? `<p class="example"><b>이렇게 써 보세요</b> ${esc(r.example)}</p>` : ""}
      </article>`;
    const todo = items.map((r, idx) => [r, idx]).filter(([r]) => r.status !== "met");
    const done = items.map((r, idx) => [r, idx]).filter(([r]) => r.status === "met");
    list.innerHTML = todo.map(([r, idx]) => card(r, idx)).join("") +
      (done.length ? `<details class="met-group"><summary>✅ 충족한 기준 ${done.length}개 보기 (근거 문장 포함)</summary>${done.map(([r, idx]) => card(r, idx)).join("")}</details>` : "");
    list.querySelectorAll(".btn-jump").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = items[Number(btn.getAttribute("data-idx"))];
        if (item && item.evidence) jumpToDraftQuote(item.evidence);
      });
    });
    checklistOut.value = "";
    checklistStatus.classList.add("hidden");
  }

  function renderPriorities(report) {
    const box = $("priority-box"), ol = $("priority-list");
    const top = E.priorities(report, 3);
    if (!top.length) {
      ol.innerHTML = "";
      $("priority-title").textContent = "🎉 모든 기준을 충족했어요. 오탈자만 확인하고 제출하세요";
      box.classList.remove("hidden");
      return;
    }
    $("priority-title").textContent = "점수를 가장 많이 올리는 수정";
    ol.innerHTML = top.map((r) => `<li><span class="gain">${r.gain != null ? "+" + r.gain + "점" : E.STATUS_LABEL[r.status]}</span><span><b>${esc(r.criterion)}</b>${r.fix ? `<br><span class="pfix">${esc(r.fix)}</span>` : ""}</span></li>`).join("");
    box.classList.remove("hidden");
  }

  function findQuoteRange(draftText, quote) {
    const cleanQ = String(quote || "").trim();
    if (!cleanQ) return null;
    const exactIdx = draftText.indexOf(cleanQ);
    if (exactIdx !== -1) return { start: exactIdx, end: exactIdx + cleanQ.length };
    const tokens = cleanQ
      .split(/\s+/)
      .filter(Boolean)
      .map((t) =>
        t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[“”"']/g, "[“”\"']")
      );
    if (!tokens.length) return null;
    const re = new RegExp(tokens.join("\\s+"));
    const m = re.exec(draftText);
    return m ? { start: m.index, end: m.index + m[0].length } : null;
  }

  function jumpToDraftQuote(quote) {
    const text = draftIn.value;
    const range = findQuoteRange(text, quote);
    if (!range) return;
    draftIn.scrollIntoView({ behavior: "smooth", block: "center" });
    draftIn.focus();
    draftIn.setSelectionRange(range.start, range.end);

    // Measure pixel offset inside textarea using a hidden mirror div
    const cs = getComputedStyle(draftIn);
    const mirror = document.createElement("div");
    mirror.style.position = "absolute";
    mirror.style.visibility = "hidden";
    mirror.style.pointerEvents = "none";
    mirror.style.whiteSpace = "pre-wrap";
    mirror.style.wordWrap = "break-word";
    mirror.style.boxSizing = cs.boxSizing;
    mirror.style.width = draftIn.offsetWidth + "px";
    mirror.style.border = cs.border;
    mirror.style.font = cs.font;
    mirror.style.padding = cs.padding;
    mirror.style.lineHeight = cs.lineHeight;
    mirror.textContent = text.slice(0, range.start);
    const marker = document.createElement("span");
    marker.textContent = "\u200b";
    mirror.appendChild(marker);
    document.body.appendChild(mirror);
    const targetTop = Math.max(0, marker.offsetTop - draftIn.clientHeight / 3);
    document.body.removeChild(mirror);
    draftIn.scrollTop = targetTop;
  }
  function rank(s) { return { missing: 0, partial: 1, review: 1, met: 2 }[s]; }

  checkBtn.addEventListener("click", async () => {
    const rubric = rubricIn.value, draft = draftIn.value;
    if (!rubric.trim() || !draft.trim()) {
      inputMsg.textContent = "채점 기준표와 초안을 모두 넣어 주세요. 처음이라면 '샘플로 체험하기'를 눌러 보세요";
      inputMsg.classList.remove("hidden");
      return;
    }
    const base = E.checkAll(rubric, draft);
    if (!base.criteria.length) {
      inputMsg.textContent = "기준을 찾지 못했어요. 기준을 한 줄에 하나씩 적어 주세요";
      inputMsg.classList.remove("hidden");
      return;
    }
    inputMsg.classList.add("hidden");
    const runId = ++runCounter;
    const baseline = prevSnapshot;
    const t0 = performance.now();
    lastReport = base;
    render(base, "rule", baseline, true);
    const codeMs = Math.max(performance.now() - t0, 1);
    lastToolMs = codeMs;
    $("timing").textContent = `⏱ 기준 ${base.results.length}개를 ${codeMs < 100 ? "0.1초 이내에" : (codeMs / 1000).toFixed(1) + "초 만에"} 점검했어요`;
    prevSnapshot = snapshot(base);
    renderStopwatch();
    $("result").scrollIntoView({ behavior: "smooth", block: "start" });

    const ai = await askAI(rubric, draft);
    if (runId !== runCounter) return; // a newer check started meanwhile
    if (ai) {
      lastReport = E.mergeAI(base, ai, draft);
      render(lastReport, "ai", baseline, false);
      prevSnapshot = snapshot(lastReport);
      const aiSecs = (performance.now() - t0) / 1000;
      $("timing").textContent = `⏱ 코드 점검 0.1초 이내 · AI 정밀 판정까지 ${aiSecs.toFixed(1)}초`;
    } else {
      const badge = $("engine-badge");
      badge.textContent = "규칙 기반 판정 + 코드 계산";
      badge.className = "badge rule";
    }
  });


  function loadManualRecords() {
    try {
      const raw = localStorage.getItem(SW_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "number" && x > 0) : [];
    } catch (e) { return []; }
  }

  function saveManualRecords(arr) {
    try { localStorage.setItem(SW_KEY, JSON.stringify(arr)); } catch (e) { /* storage unavailable */ }
  }

  function fmtDuration(sec) {
    const rounded = Math.round(sec * 10) / 10;
    if (rounded < 60) return rounded.toFixed(1) + "초";
    const mins = Math.floor(rounded / 60);
    const rem = (rounded % 60).toFixed(1).padStart(4, "0");
    return `${mins}분 ${rem}초`;
  }

  function fmtClock(ms) {
    const totalTenths = Math.floor(ms / 100);
    const tenths = totalTenths % 10;
    const totalSec = Math.floor(totalTenths / 10);
    const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    return `${mins}:${secs}.${tenths}`;
  }

  function renderStopwatch() {
    const records = loadManualRecords();
    const displayManual = swLastManualSec != null ? swLastManualSec : (records.length ? records[records.length - 1] : null);
    if (displayManual != null && lastToolMs > 0) {
      const toolSec = Math.max(lastToolMs / 1000, 0.01);
      const ratio = displayManual / toolSec;
      const ratioText = ratio >= 10 ? `${Math.round(ratio)}배 빠름` : `${ratio.toFixed(1)}배 빠름`;
      swManualVal.textContent = fmtDuration(displayManual);
      swToolVal.textContent = toolSec < 0.1 ? `${toolSec.toFixed(2)}초` : `${toolSec.toFixed(1)}초`;
      swSpeedup.textContent = ratioText;
      swCompare.classList.remove("hidden");
    } else {
      swCompare.classList.add("hidden");
    }

    if (records.length > 0) {
      const avgSec = records.reduce((a, b) => a + b, 0) / records.length;
      const toolSec = Math.max(lastToolMs / 1000, 0.01);
      const avgRatio = lastToolMs > 0 ? (avgSec / toolSec) : null;
      const avgRatioLabel = avgRatio != null ? ` (도구 대비 평균 ${avgRatio >= 10 ? Math.round(avgRatio) : avgRatio.toFixed(1)}배 빠름)` : "";
      swAvg.textContent = `저장된 직접 점검 평균 (${records.length}회): ${fmtDuration(avgSec)}${avgRatioLabel}`;
      swAvg.classList.remove("hidden");
      swReset.classList.remove("hidden");
    } else {
      swAvg.classList.add("hidden");
      swReset.classList.add("hidden");
    }
  }

  swToggle.addEventListener("click", () => {
    if (!swRunning) {
      swRunning = true;
      swStartAt = performance.now();
      swToggle.textContent = "정지";
      swToggle.setAttribute("aria-label", "직접 점검 시간 스톱워치 정지");
      swToggle.className = "btn primary";
      swTimer = setInterval(() => {
        swClock.textContent = fmtClock(performance.now() - swStartAt);
      }, 100);
    } else {
      swRunning = false;
      clearInterval(swTimer);
      swTimer = null;
      const elapsedMs = Math.max(performance.now() - swStartAt, 100);
      swClock.textContent = fmtClock(elapsedMs);
      const sec = Math.max(0.1, Math.round((elapsedMs / 1000) * 10) / 10);
      swLastManualSec = sec;
      const records = loadManualRecords();
      records.push(sec);
      saveManualRecords(records);
      swToggle.textContent = "다시 재기";
      swToggle.setAttribute("aria-label", "직접 점검 시간 스톱워치 다시 측정 시작");
      swToggle.className = "btn ghost";
      renderStopwatch();
    }
  });

  swReset.addEventListener("click", () => {
    if (swTimer) {
      clearInterval(swTimer);
      swTimer = null;
    }
    swRunning = false;
    swToggle.textContent = "시작";
    swToggle.setAttribute("aria-label", "직접 점검 시간 스톱워치 시작");
    swToggle.className = "btn ghost";
    swLastManualSec = null;
    swClock.textContent = "00:00.0";
    saveManualRecords([]);
    renderStopwatch();
  });

  renderStopwatch();

  $("checklist-btn").addEventListener("click", () => {
    if (!lastReport) return;
    checklistOut.value = E.checklistText(lastReport);
    checklistStatus.textContent = "체크리스트 완성! 복사해서 메모장이나 할 일 앱에 붙여넣으세요";
    checklistStatus.classList.remove("hidden");
    try { if (navigator.clipboard) navigator.clipboard.writeText(checklistOut.value).catch(() => {}); } catch (e) { /* shown in textarea anyway */ }
  });
})();
