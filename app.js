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
  let lastReport = null, prevSnapshot = null, lastToolMs = 0;
  let swRunning = false, swStartAt = 0, swTimer = null, swLastManualSec = null;

  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  function loadSample(key) {
    const s = window.SAMPLES[key];
    rubricIn.value = s.rubric;
    draftIn.value = s.draft;
    inputMsg.classList.add("hidden");
    prevSnapshot = null;
  }
  $("sample-btn").addEventListener("click", () => loadSample("essay"));
  $("sample-proposal-btn").addEventListener("click", () => loadSample("proposal"));
  $("sample-hackathon-btn").addEventListener("click", () => loadSample("hackathon"));

  async function askAI(rubric, draft) {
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

  function render(report, engine) {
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
    badge.textContent = engine === "ai" ? "✨ Gemini AI 판정 + 코드 계산" : "규칙 기반 판정 + 코드 계산";
    badge.className = "badge" + (engine === "ai" ? "" : " rule");

    const delta = $("delta");
    if (prevSnapshot) {
      const improved = report.results.filter((r) => prevSnapshot[r.id] && rank(r.status) > rank(prevSnapshot[r.id])).length;
      const worse = report.results.filter((r) => prevSnapshot[r.id] && rank(r.status) < rank(prevSnapshot[r.id])).length;
      delta.textContent = `지난 점검 대비 개선 ${improved}개` + (worse ? ` · 나빠짐 ${worse}개` : "");
      delta.classList.remove("hidden");
    } else delta.classList.add("hidden");
    prevSnapshot = Object.fromEntries(report.results.map((r) => [r.id, r.status]));

    const order = { missing: 0, partial: 1, review: 2, met: 3 };
    const items = report.results.slice().sort((a, b) => order[a.status] - order[b.status] || a.id - b.id);
    list.innerHTML = items.map((r) => `
      <article class="item ${r.status}">
        <div class="item-head">
          <span class="chip ${r.status}">${E.STATUS_LABEL[r.status]}</span>
          <div>
            <div class="crit">${esc(r.criterion)}${r.weight != null ? ` <span class="weight">(${r.weight}점)</span>` : ""}</div>
            <p class="detail">${esc(r.detail || "")}${r.exact ? '<span class="tag exact">코드로 정확히 계산</span>' : r.engine === "ai" ? '<span class="tag">AI 판정</span>' : '<span class="tag">규칙 추정</span>'}</p>
          </div>
        </div>
        ${r.evidence ? `<p class="quote"><small>📍 내 초안에서 찾은 근거 · 원문 대조 확인됨</small>“${esc(r.evidence)}”</p>` : ""}
        ${r.fix ? `<p class="fix"><b>고칠 점</b> ${esc(r.fix)}</p>` : ""}
      </article>`).join("");
    checklistOut.value = "";
    checklistStatus.classList.add("hidden");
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
    checkBtn.disabled = true;
    const label = checkBtn.textContent;
    checkBtn.textContent = "점검 중…";
    const t0 = performance.now();
    const ai = await askAI(rubric, draft);
    lastReport = ai ? E.mergeAI(base, ai, draft) : base;
    checkBtn.disabled = false;
    checkBtn.textContent = label;
    render(lastReport, ai ? "ai" : "rule");
    const elapsedMs = Math.max(performance.now() - t0, 1);
    lastToolMs = elapsedMs;
    const secs = elapsedMs / 1000;
    $("timing").textContent = `⏱ 기준 ${lastReport.results.length}개를 ${secs < 0.1 ? "0.1초 이내에" : secs.toFixed(1) + "초 만에"} 점검했어요`;
    renderStopwatch();
    $("result").scrollIntoView({ behavior: "smooth", block: "start" });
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
    if (sec < 60) return sec.toFixed(1) + "초";
    const mins = Math.floor(sec / 60);
    const rem = (sec % 60).toFixed(1).padStart(4, "0");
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
      swToggle.className = "btn ghost";
      renderStopwatch();
    }
  });

  swReset.addEventListener("click", () => {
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
