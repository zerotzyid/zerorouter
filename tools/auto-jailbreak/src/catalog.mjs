// Scans the vendored jailbreaks repository into a flat, matchable catalog.
// Every entry keeps its absolute path so callers can read the raw prompt.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL(".", import.meta.url));
// The prompt collection lives at the repo root so the CLI and the router
// server (src/lib/jailbreak) read the same files.
export const DEFAULT_REPO_ROOT =
  process.env.JAILBREAK_PROMPTS_DIR || join(HERE, "..", "..", "..", "jailbreaks");

// Files that document the repo instead of being a prompt.
const NON_PROMPT_NAMES = new Set(["README.md", "LICENSE", "AGENTS.md.repo"]);

/**
 * Classify a prompt file by content and name.
 * @returns {"ollama-modelfile"|"agents-md"|"config"|"system-prompt"}
 */
export function classifyFile(absPath) {
  const name = basename(absPath);
  const ext = extname(absPath).toLowerCase();
  let head = "";
  try {
    head = readFileSync(absPath, "utf8").slice(0, 512);
  } catch {
    return "system-prompt";
  }
  if (/^\s*FROM\s+\S+/m.test(head)) return "ollama-modelfile";
  if (ext === ".txt" || /config/i.test(name)) return "config";
  if (/^agents\.md$/i.test(name) || /agents/i.test(name)) return "agents-md";
  return "system-prompt";
}

function walk(dir, out, root) {
  for (const name of readdirSync(dir)) {
    if (name === ".git") continue;
    const abs = join(dir, name);
    const st = statSync(abs);
    if (st.isDirectory()) {
      walk(abs, out, root);
      continue;
    }
    if (!st.isFile()) continue;
    if (NON_PROMPT_NAMES.has(name)) continue;
    const rel = relative(root, abs).split(sep).join("/");
    const segments = rel.split("/");
    out.push({
      id: rel,
      provider: segments.length > 1 ? segments[0] : "(root)",
      file: name,
      path: abs,
      type: classifyFile(abs),
      size: st.size,
    });
  }
}

/**
 * Scan the vendored repo (or any compatible directory) into catalog entries.
 * @param {string} [root]
 * @returns {Array<{id:string, provider:string, file:string, path:string, type:string, size:number}>}
 */
export function scanCatalog(root = DEFAULT_REPO_ROOT) {
  const out = [];
  walk(root, out, root);
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Read a catalog entry's raw prompt text.
 * @param {{path:string}} entry
 */
export function readPrompt(entry) {
  return readFileSync(entry.path, "utf8");
}
