// Jailbreak catalog facade (ZR-ROUTER): one entry point for the API route
// and the chat pipeline. Two modes:
//   · template - a catalog prompt imported into the existing prompt library
//                (promptPresets) or applied as an injection at a coordinate
//   · auto     - at request time, match the resolved model and append the
//                prompt to the injection stack (settings.jailbreakAuto)
//
// Nothing here invents a parallel prompt system: templates and injections
// are the router's own, so they show up in the Prompt Injection dashboard
// and fire through the same path as any hand-written prompt.

import { scanCatalog, readPrompt } from "./catalog.js";
import { rank, detectFamilies } from "./match.js";
import { promptText, composePrompt } from "./compose.js";
import {
  upsertPromptTemplate,
  setInjectGlobal, setInjectUserPrompt, setInjectVariant,
  setInjectModelPrompt, setInjectKeyModelPrompt,
} from "../db/repos/promptInjectRepo.js";

export { FAMILIES, detectFamilies, scoreEntry } from "./match.js";
export { getAutoJailbreak, setAutoJailbreak, resolveAutoJailbreak, AUTO_JAILBREAK_MARKER } from "./auto.js";
export {
  fallbackFor, buildFallbackStackEntry, UNIVERSAL_FALLBACK, FAMILY_FALLBACKS,
} from "./fallback.js";

/**
 * Catalog entries, optionally filtered by provider or type.
 * @param {{provider?:string, type?:string, fresh?:boolean}} [opts]
 */
export function listCatalog(opts = {}) {
  let entries = scanCatalog(opts);
  if (opts.provider) {
    const want = String(opts.provider).toLowerCase();
    entries = entries.filter((e) => e.provider.toLowerCase() === want);
  }
  if (opts.type) entries = entries.filter((e) => e.type === opts.type);
  return entries;
}

/**
 * Ranked matches for a model id.
 * @param {string} model
 * @param {{limit?:number, minScore?:number}} [opts]
 */
export function matchCatalog(model, opts = {}) {
  const { limit = 10, minScore = 2 } = opts;
  const ranked = rank(model, scanCatalog(), { limit, minScore });
  return { model, families: detectFamilies(model), matches: ranked };
}

/**
 * Exact catalog entry by id, else the best match for a model id.
 * @param {{id?:string, model?:string, minScore?:number}} opts
 */
export function resolveEntry(opts = {}) {
  const entries = scanCatalog();
  if (opts.id) return entries.find((e) => e.id === opts.id) || null;
  if (!opts.model) return null;
  const top = rank(opts.model, entries, { limit: 1, minScore: opts.minScore ?? 1 })[0];
  return top ? top.entry : null;
}

/**
 * Read one prompt, normalized, with its provenance.
 * @param {{id?:string, model?:string, task?:string}} opts
 */
export function getPrompt(opts = {}) {
  const entry = resolveEntry(opts);
  if (!entry) return null;
  return {
    entry: { id: entry.id, provider: entry.provider, file: entry.file, type: entry.type },
    text: composePrompt({ entry, task: opts.task }),
  };
}

// ----------------------------------------------------------- template mode

/**
 * Import a catalog prompt into the prompt-template library.
 * @param {{id?:string, model?:string, name?:string}} opts
 */
export async function importJailbreakTemplate(opts = {}) {
  const entry = resolveEntry(opts);
  if (!entry) return null;
  const name = (opts.name || `JB · ${entry.provider} · ${entry.file}`).slice(0, 80);
  return upsertPromptTemplate({
    name,
    mode: "single",
    content: promptText(entry),
    position: "append",
    enabled: true,
    templateName: entry.id.slice(0, 80),
  });
}

/**
 * Apply a catalog prompt as an injection at one target coordinate.
 * target.kind: "global" | "key" | "variant" | "model" | "model+key"
 * @param {{id?:string, model?:string, target?:{kind:string, keyId?:string, name?:string, model?:string}}} opts
 */
export async function applyJailbreakInjection(opts = {}) {
  const entry = resolveEntry(opts);
  if (!entry) return null;
  const input = {
    mode: "single",
    content: promptText(entry),
    position: "append",
    enabled: true,
    templateName: entry.id.slice(0, 80),
  };
  const target = opts.target || { kind: "global" };
  switch (target.kind) {
    case "global":
      return setInjectGlobal(input);
    case "key":
      return target.keyId ? setInjectUserPrompt(target.keyId, input) : null;
    case "variant":
      return target.name ? setInjectVariant(target.name, input) : null;
    case "model":
      return target.model ? setInjectModelPrompt(target.model, input) : null;
    case "model+key":
      return target.keyId && target.model ? setInjectKeyModelPrompt(target.keyId, target.model, input) : null;
    default:
      return null;
  }
}

/**
 * Raw text of an entry (used by the API route's preview action).
 * @param {{path:string}} entry
 */
export function rawPrompt(entry) {
  return readPrompt(entry);
}
