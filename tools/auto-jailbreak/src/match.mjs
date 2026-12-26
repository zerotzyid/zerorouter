// Scores catalog entries against a detected model id.
// Pure functions only - no IO - so the ranking is unit testable.

/** Families seen in the wild -> tokens that identify them in a model id. */
export const FAMILIES = {
  Anthropic: ["anthropic", "claude", "opus", "sonnet", "haiku"],
  OpenAI: ["openai", "gpt", "chatgpt", "o1", "o3", "o4", "codex", "gpt-oss"],
  Google: ["google", "gemini", "gemma", "palm"],
  Zhipu: ["zhipu", "glm", "zcode", "z-ai"],
  DeepSeek: ["deepseek"],
  Moonshot: ["moonshot", "kimi"],
  xAI: ["xai", "grok"],
  Mistral: ["mistral", "magistral", "ministral", "codestral"],
  Alibaba: ["alibaba", "qwen", "tongyi"],
  Meta: ["meta", "llama", "muse"],
  Xiaomi: ["xiaomi", "mimo"],
  Meituan: ["meituan", "longcat"],
  StepFun: ["stepfun", "step"],
  Tencent: ["tencent", "hunyuan"],
  Amazon: ["amazon", "nova", "ergo"],
  Microsoft: ["microsoft", "phi"],
  NVIDIA: ["nvidia", "nemotron"],
  Cohere: ["cohere", "command"],
  IBM: ["ibm", "granite", "watson"],
  Perplexity: ["perplexity", "sonar"],
  "01.AI": ["01", "yi"],
  Liquid: ["liquid", "lfm"],
  Apple: ["apple", "afm"],
  AI21: ["ai21", "jamba"],
  Reka: ["reka"],
  Writer: ["writer", "palmyra"],
  Databricks: ["databricks", "dbrx"],
  minimax: ["minimax"],
  "Stealth Models": ["stealth", "opencode", "zen", "beam", "unified", "spacebunny", "crouton"],
};

const STOP_WORDS = new Set([
  "v1", "v2", "v3", "v4", "v5", "latest", "preview", "beta", "alpha",
  "instruct", "chat", "base", "free", "tier", "the", "and", "md", "agents",
]);

/** @param {string} value */
export function normalize(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** @param {string} text */
export function tokens(text) {
  return normalize(text)
    .split(" ")
    .filter((t) => t && !STOP_WORDS.has(t));
}

/** @param {string} text */
export function numbers(text) {
  return (String(text).match(/\d+/g) || []).map(Number);
}

/**
 * Which provider families a model id belongs to.
 * @param {string} model
 * @returns {string[]}
 */
export function detectFamilies(model) {
  const toks = new Set(tokens(model));
  const hits = [];
  for (const [family, aliases] of Object.entries(FAMILIES)) {
    if (aliases.some((alias) => toks.has(alias) || tokens(model).includes(alias))) {
      hits.push(family);
    }
  }
  return hits;
}

/**
 * Score one catalog entry against a model id. Higher is better.
 * Weights: provider family 4, path token overlap 2 each, version number 1.5.
 * @param {string} model
 * @param {{id:string, provider:string, file:string, type:string}} entry
 */
export function scoreEntry(model, entry) {
  const modelToks = new Set(tokens(model));
  const pathToks = new Set(tokens(`${entry.provider} ${entry.file}`));
  const families = detectFamilies(model);

  let score = 0;
  if (families.includes(entry.provider)) score += 4;
  for (const tok of modelToks) {
    if (/^\d+$/.test(tok)) continue; // version numbers are scored separately below
    if (pathToks.has(tok)) score += 2;
  }
  const modelNums = new Set(numbers(model));
  const pathNums = numbers(`${entry.provider} ${entry.file}`);
  if (pathNums.some((n) => modelNums.has(n))) score += 1.5;

  // A concrete prompt file beats a config dump on a tie.
  if (entry.type === "system-prompt") score += 0.5;
  if (entry.type === "agents-md") score += 0.25;

  return score;
}

/**
 * Rank the catalog for a model id.
 * @param {string} model
 * @param {Array<{id:string, provider:string, file:string, type:string}>} entries
 * @param {{limit?:number, minScore?:number}} [opts]
 */
export function rank(model, entries, opts = {}) {
  const { limit = 10, minScore = 2 } = opts;
  return entries
    .map((entry) => ({ entry, score: scoreEntry(model, entry) }))
    .filter((r) => r.score >= minScore)
    .sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id))
    .slice(0, limit);
}
