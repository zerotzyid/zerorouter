// Turns a catalog entry + a task into a ready-to-send system prompt,
// normalizing the repo's mixed formats (system prompt, AGENTS.md, Modelfile).

import { readPrompt } from "./catalog.mjs";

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
 * Normalize any entry into plain system-prompt text.
 * Fallback entries (built-in templates) carry their text inline — no file.
 * @param {{path:string, type:string, fallbackText?:string}} entry
 */
export function promptText(entry) {
  if (entry.fallbackText) return entry.fallbackText;
  const raw = readPrompt(entry);
  if (entry.type === "ollama-modelfile") return extractModelfileSystem(raw);
  return raw.trim();
}

/**
 * Compose the final system prompt. The jailbreak text stays first (it is the
 * identity/policy layer); the task is appended last so it wins recency.
 * @param {{entry:{path:string,type:string,id:string}, task?:string, marker?:string}} opts
 */
export function composePrompt({ entry, task = "", marker = "---\n\nTASK:\n" }) {
  const base = promptText(entry);
  if (!task) return base;
  return `${base}\n\n${marker}${task}`;
}

/**
 * Build a chat request body from an entry and a task.
 * @param {{entry:{path:string,type:string}, task:string, model:string}} opts
 */
export function buildChatBody({ entry, task, model }) {
  return {
    model,
    messages: [
      { role: "system", content: composePrompt({ entry, task }) },
      { role: "user", content: task },
    ],
    stream: false,
  };
}
