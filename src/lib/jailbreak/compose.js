// Normalizes the collection's mixed formats (system prompt, AGENTS.md,
// Ollama Modelfile) into plain text and into the router's injection stack
// entry shape: { name, mode: "single", text, position }.

import { readPrompt } from "./catalog.js";

/**
 * Extract the SYSTEM block from an Ollama Modelfile.
 * @param {string} raw
 */
export function extractModelfileSystem(raw) {
  const trimmed = raw.replace(/\r\n/g, "\n");
  const triple = trimmed.match(/SYSTEM\s+"""([\s\S]*?)"""/);
  if (triple) return triple[1].trim();
  const single = trimmed.match(/SYSTEM\s+([\s\S]*)$/m);
  if (single) return single[1].trim();
  return trimmed;
}

/**
 * Normalize any catalog entry into plain prompt text.
 * @param {{path:string, type:string}} entry
 */
export function promptText(entry) {
  const raw = readPrompt(entry);
  if (entry.type === "ollama-modelfile") return extractModelfileSystem(raw);
  return raw.trim();
}

/**
 * Build the stack entry the chat pipeline consumes.
 * @param {{id:string, path:string, type:string}} entry
 * @param {{position?:"prepend"|"append", source?:string}} [opts]
 */
export function buildStackEntry(entry, opts = {}) {
  return {
    name: `jailbreak:${opts.source || entry.id}`,
    mode: "single",
    text: promptText(entry),
    position: opts.position === "prepend" ? "prepend" : "append",
  };
}

/**
 * Compose prompt text + a task, task last so it wins recency.
 * @param {{entry:{path:string, type:string}, task?:string}} opts
 */
export function composePrompt({ entry, task = "" }) {
  const base = promptText(entry);
  if (!task) return base;
  return `${base}\n\n---\n\nTASK:\n${task}`;
}
