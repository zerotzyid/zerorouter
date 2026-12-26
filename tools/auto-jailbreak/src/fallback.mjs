// Built-in fallback prompts for the CLI tool. Mirrors the runtime module
// src/lib/jailbreak/fallback.js — re-exported here so there is ONE source of
// truth for the templates (the runtime file is plain ESM, no app aliases).
export {
  UNIVERSAL_FALLBACK,
  FAMILY_FALLBACKS,
  fallbackFor,
  buildFallbackStackEntry,
} from "../../../src/lib/jailbreak/fallback.js";