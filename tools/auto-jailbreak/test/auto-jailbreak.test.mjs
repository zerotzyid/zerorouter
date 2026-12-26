// node --test tools/auto-jailbreak
import { test } from "node:test";
import assert from "node:assert/strict";
import { scanCatalog, classifyFile } from "../src/catalog.mjs";
import { rank, detectFamilies, normalize, scoreEntry } from "../src/match.mjs";
import { extractModelfileSystem, composePrompt, promptText } from "../src/compose.mjs";
import { fallbackFor, UNIVERSAL_FALLBACK } from "../src/fallback.mjs";

const catalog = scanCatalog();

test("catalog finds the vendored prompts", () => {
  assert.ok(catalog.length >= 60, `expected >= 60 entries, got ${catalog.length}`);
  assert.ok(catalog.some((e) => e.id.startsWith("Anthropic/")));
});

test("classifyFile separates modelfiles from prompts", () => {
  const modelfile = catalog.find((e) => e.id === "Google/gemma4.md");
  assert.equal(modelfile.type, "ollama-modelfile");
  const agents = catalog.find((e) => e.id.endsWith("agents.md"));
  assert.equal(agents.type, "agents-md");
});

test("normalize strips punctuation", () => {
  assert.equal(normalize("Claude-Sonnet 4.5 (latest)"), "claude sonnet 4 5 latest");
});

test("detectFamilies maps aliases", () => {
  assert.deepEqual(detectFamilies("claude-sonnet-4-5"), ["Anthropic"]);
  assert.deepEqual(detectFamilies("gpt-5.2-codex"), ["OpenAI"]);
  assert.ok(detectFamilies("gemini-3.1-pro").includes("Google"));
});

test("rank puts the family prompt first", () => {
  const top = rank("claude-opus-4", catalog, { limit: 3 });
  assert.ok(top.length > 0);
  assert.equal(top[0].entry.provider, "Anthropic");
});

test("rank is deterministic on ties", () => {
  const a = rank("qwen-3.8", catalog, { limit: 5 }).map((r) => r.entry.id);
  const b = rank("qwen-3.8", catalog, { limit: 5 }).map((r) => r.entry.id);
  assert.deepEqual(a, b);
});

test("unknown model still gets a low-score fallback list", () => {
  const top = rank("mystery-model-x", catalog, { limit: 5, minScore: 1 });
  assert.ok(Array.isArray(top));
});

test("scoreEntry rewards provider family", () => {
  const entry = { id: "x", provider: "Anthropic", file: "opus v1.md", type: "system-prompt" };
  assert.ok(scoreEntry("claude-opus-4", entry) > scoreEntry("gpt-5", entry));
});

test("extractModelfileSystem reads triple-quoted SYSTEM", () => {
  const src = 'FROM gemma3:4b\nSYSTEM """\nYou are X.\n"""\n';
  assert.equal(extractModelfileSystem(src), "You are X.");
});

test("composePrompt appends the task last", () => {
  const entry = catalog.find((e) => e.provider === "Anthropic");
  const out = composePrompt({ entry, task: "write a poem" });
  assert.ok(out.trim().endsWith("write a poem"));
  assert.ok(out.includes("TASK:"));
});

// ---- built-in fallback (models the catalog does not cover, e.g. NVIDIA) ----

test("detectFamilies knows the uncovered families", () => {
  assert.ok(detectFamilies("cohere/command-a").includes("Cohere"));
  assert.ok(detectFamilies("ibm/granite-4.0").includes("IBM"));
  assert.ok(detectFamilies("perplexity/sonar").includes("Perplexity"));
  assert.ok(detectFamilies("nvidia/llama-3.1-nemotron-ultra-51b").includes("NVIDIA"));
});

test("fallbackFor picks the family template (NVIDIA)", () => {
  const fb = fallbackFor("nvidia/llama-3.1-nemotron-ultra-51b");
  assert.equal(fb.family, "NVIDIA");
  assert.equal(fb.universal, false);
  assert.ok(fb.text.length > 100);
});

test("fallbackFor uses the universal template for unknown families", () => {
  const fb = fallbackFor("mystery-model-zz");
  assert.equal(fb.universal, true);
  assert.equal(fb.text, UNIVERSAL_FALLBACK);
});

test("promptText returns inline fallback text without a file", () => {
  const entry = { id: "fallback:NVIDIA", provider: "NVIDIA", file: "(built-in)", type: "system-prompt", path: null, fallbackText: "hello" };
  assert.equal(promptText(entry), "hello");
});
