// Vercel serverless function: POST { rubric, draft } -> { items:[{id,status,quote,reason,fix}], engine:"gemini" }
// Env: GEMINI_API_KEY (required), GEMINI_MODEL (optional, default gemini-flash-latest).
// The browser merges these judgments with exact code checks (engine.js) and drops any quote not found in the draft.
const E = require("../engine.js");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: "AI not configured" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const rubric = String((body && body.rubric) || "").slice(0, 6000);
  const draft = String((body && body.draft) || "").slice(0, 20000);
  const criteria = E.parseRubric(rubric);
  if (!criteria.length || !draft.trim()) return res.status(400).json({ error: "rubric and draft required" });

  const list = criteria.map((c) => `${c.id}. ${c.text}`).join("\n");
  const prompt = `You are a strict but fair grader. Judge the DRAFT against each RUBRIC criterion.
Rules:
- status: "met" (fully satisfied), "partial" (attempted but incomplete), "missing" (not present), or "review" (cannot be judged from text, e.g. formatting/spelling).
- quote: copy ONE sentence from the DRAFT, character for character, that best supports your judgment. If nothing in the draft supports it, use "". Never invent or paraphrase quotes.
- reason: one short sentence in Korean explaining the judgment.
- fix: one short, concrete instruction in Korean for how to fix it ("" if met).
- Do not judge word counts, character counts, paragraph counts, or number of sources; code handles those. For such criteria just return status "review".
Return ONLY a JSON array: [{"id":1,"status":"met","quote":"...","reason":"...","fix":""}]

RUBRIC:
${list}

DRAFT:
${draft}`;

  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0, responseMimeType: "application/json" }
      }),
      signal: ctrl.signal
    });
    clearTimeout(timer);
    if (!r.ok) return res.status(502).json({ error: "gemini " + r.status });
    const data = await r.json();
    const raw = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts || [])
      .map((p) => p.text || "").join("") || "[]";
    let arr;
    try { arr = JSON.parse(raw.replace(/^```(?:json)?\s*|```\s*$/g, "")); } catch (e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    // Server-side trust guard as well: blank out any quote that is not verbatim in the draft.
    const items = arr.map((x) => ({
      id: Number(x.id),
      status: String(x.status || ""),
      quote: E.quoteInDraft(x.quote || "", draft) ? String(x.quote) : "",
      quoteRejected: !!(x.quote && !E.quoteInDraft(x.quote, draft)),
      reason: String(x.reason || ""),
      fix: String(x.fix || "")
    })).filter((x) => x.id >= 1);
    return res.status(200).json({ items, engine: "gemini", model });
  } catch (e) {
    return res.status(502).json({ error: "gemini failed" });
  }
};
