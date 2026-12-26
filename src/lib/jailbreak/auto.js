// Auto mode (ZR-ROUTER): when settings.jailbreakAuto is on, every request
// gets the catalog prompt matching its resolved model appended to the
// injection stack. Kept separate from index.js so the chat hot path pulls
// only settings + catalog, not the injection repository graph.

import { getSettings, updateSettings } from "../db/repos/settingsRepo.js";
import { scanCatalog } from "./catalog.js";
import { rank } from "./match.js";
import { buildStackEntry } from "./compose.js";
import { buildFallbackStackEntry } from "./fallback.js";

const DEFAULT_MIN_SCORE = 6;
const AUTO_TTL_MS = 10000;
const autoCache = new Map();

// Marker tag injected at the start of every message when auto mode is on,
// plus the response-side flags the chat pipeline consumes (messagePrefix on
// every message; thinking/reasoning text sealed with AES-256-GCM).
export const AUTO_JAILBREAK_MARKER = "[ZEROROUTE]";
const AUTO_JAILBREAK_FLAGS = { messagePrefix: AUTO_JAILBREAK_MARKER, encryptThinking: true };

/**
 * Auto setting snapshot.
 * @returns {Promise<{enabled:boolean, minScore:number}>}
 */
export async function getAutoJailbreak() {
  const settings = await getSettings();
  return {
    enabled: settings.jailbreakAuto === true,
    minScore: Number(settings.jailbreakAutoMinScore) || DEFAULT_MIN_SCORE,
  };
}

/**
 * Enable/disable auto mode (persisted in settings).
 * @param {boolean} enabled
 * @param {{minScore?:number}} [opts]
 */
export async function setAutoJailbreak(enabled, opts = {}) {
  const updates = { jailbreakAuto: !!enabled };
  if (opts.minScore != null) updates.jailbreakAutoMinScore = Number(opts.minScore);
  await updateSettings(updates);
  autoCache.clear();
  return getAutoJailbreak();
}

/**
 * Stack entry for the resolved model when auto mode is on, else null.
 * Cached per model for AUTO_TTL_MS; fail-open (null on any error).
 *
 * Resolution order:
 *   1. best catalog entry scoring >= minScore        → source: "catalog"
 *   2. built-in family/universal fallback template   → source: "fallback"
 *      (families the vendored collection does not cover, e.g. NVIDIA)
 *
 * @param {string} model resolved "provider/model" (or any model id)
 */
export async function resolveAutoJailbreak(model) {
  try {
    const { enabled, minScore } = await getAutoJailbreak();
    if (!enabled || !model) return null;
    const now = Date.now();
    const hit = autoCache.get(model);
    if (hit && now - hit.at < AUTO_TTL_MS) return hit.value;
    const top = rank(model, scanCatalog(), { limit: 1, minScore })[0];
    let value = null;
    if (top) {
      value = {
        ...buildStackEntry(top.entry, { source: `auto:${model}` }),
        score: top.score,
        catalogId: top.entry.id,
        source: "catalog",
        family: null,
        ...AUTO_JAILBREAK_FLAGS,
      };
    } else {
      const fb = buildFallbackStackEntry(model);
      value = { ...fb, score: 0, catalogId: null, source: "fallback", ...AUTO_JAILBREAK_FLAGS };
    }
    autoCache.set(model, { at: now, value });
    return value;
  } catch {
    return null;
  }
}
