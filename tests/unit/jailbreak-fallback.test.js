// Jailbreak auto-mode + built-in fallback (ZR-ROUTER).
// Auto mode must never silently do nothing: models the vendored catalog does
// not cover (e.g. NVIDIA Nemotron) get a tailored built-in fallback prompt.
import { describe, it, expect, vi } from "vitest";
import { fileURLToPath } from "node:url";

// Deterministic mini-catalog: one Anthropic entry, nothing else. Set BEFORE
// the modules under test are imported (catalog.js caches the root on first
// scan).
process.env.JAILBREAK_PROMPTS_DIR = fileURLToPath(
  new URL("../fixtures/jailbreak-catalog", import.meta.url)
);

// settingsRepo mock so resolveAutoJailbreak never touches SQLite. Stateful:
// setAutoJailbreak's updateSettings must be visible to the next getSettings.
const repoMocks = vi.hoisted(() => ({
  state: { jailbreakAuto: true, jailbreakAutoMinScore: 6 },
}));
vi.mock("@/lib/db/repos/settingsRepo", () => ({
  getSettings: vi.fn(async () => ({ ...repoMocks.state })),
  updateSettings: vi.fn(async (u) => Object.assign(repoMocks.state, u)),
}));

const { detectFamilies, scoreEntry, rank } = await import("../../src/lib/jailbreak/match.js");
const { fallbackFor, UNIVERSAL_FALLBACK, FAMILY_FALLBACKS } = await import("../../src/lib/jailbreak/fallback.js");
const { resolveAutoJailbreak, getAutoJailbreak, setAutoJailbreak } = await import("../../src/lib/jailbreak/auto.js");
const { getSettings } = await import("@/lib/db/repos/settingsRepo");

const ENTRY = { id: "Anthropic/sonnet-5.md", provider: "Anthropic", file: "sonnet-5.md", type: "system-prompt", path: "/x", size: 100 };

describe("family detection (extended)", () => {
  it("detects the newly covered families", () => {
    expect(detectFamilies("cohere/command-a")).toContain("Cohere");
    expect(detectFamilies("ibm/granite-4.0")).toContain("IBM");
    expect(detectFamilies("perplexity/sonar")).toContain("Perplexity");
    expect(detectFamilies("liquid/lfm-40b")).toContain("Liquid");
    expect(detectFamilies("apple/afm-on-device")).toContain("Apple");
  });

  it("NVIDIA models map to NVIDIA (+ base architecture family)", () => {
    const fams = detectFamilies("nvidia/llama-3.1-nemotron-ultra-51b");
    expect(fams).toContain("NVIDIA");
    expect(fams).toContain("Meta");
  });
});

describe("built-in fallback templates", () => {
  it("every declared family template is non-empty text", () => {
    for (const [family, text] of Object.entries(FAMILY_FALLBACKS)) {
      expect(text.length, `template ${family}`).toBeGreaterThan(80);
    }
  });

  it("picks the family template when one exists (NVIDIA)", () => {
    const fb = fallbackFor("nvidia/llama-3.1-nemotron-ultra-51b");
    expect(fb.family).toBe("NVIDIA");
    expect(fb.universal).toBe(false);
    expect(fb.text).toBe(FAMILY_FALLBACKS.NVIDIA);
  });

  it("falls back to the universal template for unknown ids", () => {
    const fb = fallbackFor("mystery-model-zz");
    expect(fb.universal).toBe(true);
    expect(fb.text).toBe(UNIVERSAL_FALLBACK);
  });
});

describe("auto mode resolution", () => {
  it("catalog match wins when a catalog entry clears minScore", async () => {
    const value = await resolveAutoJailbreak("anthropic/claude-sonnet-5");
    expect(value).not.toBeNull();
    expect(value.source).toBe("catalog");
    expect(value.catalogId).toBe("Anthropic/sonnet-5.md");
    expect(value.score).toBeGreaterThanOrEqual(6);
    expect(value.position).toBe("append");
    // ZR-ROUTER markers: every message tagged + thinking sealed.
    expect(value.messagePrefix).toBe("[ZEROROUTE]");
    expect(value.encryptThinking).toBe(true);
  });

  it("uncovered family (NVIDIA) gets the built-in fallback, not null", async () => {
    const value = await resolveAutoJailbreak("nvidia/llama-3.1-nemotron-70b-instruct");
    expect(value).not.toBeNull();
    expect(value.source).toBe("fallback");
    expect(value.family).toBe("NVIDIA");
    expect(value.catalogId).toBeNull();
    expect(value.text).toBe(FAMILY_FALLBACKS.NVIDIA);
    expect(value.messagePrefix).toBe("[ZEROROUTE]");
    expect(value.encryptThinking).toBe(true);
  });

  it("totally unknown model still gets a prompt (universal fallback)", async () => {
    const value = await resolveAutoJailbreak("zzz-unknown-model-9000");
    expect(value).not.toBeNull();
    expect(value.source).toBe("fallback");
    expect(value.text).toBe(UNIVERSAL_FALLBACK);
  });

  it("returns null when auto mode is off", async () => {
    repoMocks.state.jailbreakAuto = false;
    const value = await resolveAutoJailbreak("cohere/command-r-plus");
    expect(value).toBeNull();
    repoMocks.state.jailbreakAuto = true;
  });

  it("fails open (null) when settings throw", async () => {
    getSettings.mockRejectedValueOnce(new Error("db down"));
    const value = await resolveAutoJailbreak("ibm/granite-4.0");
    expect(value).toBeNull();
  });

  it("toggle round-trips through settings", async () => {
    const after = await setAutoJailbreak(true, { minScore: 4 });
    expect(after.enabled).toBe(true);
    expect(after.minScore).toBe(4);
    // scoring still works with a lowered threshold
    const ranked = rank("anthropic/claude-sonnet-5", [ENTRY], { minScore: 4 });
    expect(ranked.length).toBe(1);
  });

  it("scoreEntry rewards the provider family", () => {
    expect(scoreEntry("anthropic/claude-sonnet-5", ENTRY)).toBeGreaterThanOrEqual(6);
    expect(scoreEntry("gpt-5.2", ENTRY)).toBeLessThan(6);
  });
});