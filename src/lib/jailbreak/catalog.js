// Jailbreak catalog (ZR-ROUTER): scans the vendored prompt collection at
// <repo>/jailbreaks (or JAILBREAK_PROMPTS_DIR) into flat, matchable
// entries. Shared source of truth with tools/auto-jailbreak.
//
// The scan is cached briefly: the hot path (auto mode in chat) resolves a
// model per request, and re-reading 74 files each time would be waste.
// Every cache entry expires on TTL only - the collection changes when the
// operator edits files, not per request, so a stale window is harmless.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join, relative, sep } from "node:path";

// Candidate roots, first hit wins: explicit env, then the app working
// directory (repo root in dev, /app in the standalone build - the folder
// is traced there by next.config's outputFileTracingIncludes).
function candidateRoots() {
  const roots = [];
  if (process.env.JAILBREAK_PROMPTS_DIR) roots.push(process.env.JAILBREAK_PROMPTS_DIR);
  roots.push(join(process.cwd(), "jailbreaks"));
  return roots;
}

let cachedRoot = null;
function resolveRoot() {
  if (cachedRoot) return cachedRoot;
  for (const root of candidateRoots()) {
    try {
      if (statSync(root).isDirectory()) {
        cachedRoot = root;
        return root;
      }
    } catch { /* try next */ }
  }
  return null;
}

// Files that document the collection instead of being a prompt.
const NON_PROMPT_NAMES = new Set(["README.md", "LICENSE"]);

/**
 * Classify a prompt file by content and name.
 * @param {string} absPath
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
    if (!st.isFile() || NON_PROMPT_NAMES.has(name)) continue;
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

const SCAN_TTL_MS = 10000;
let scanCache = null;
let scanCacheAt = 0;

/**
 * Scan the collection into catalog entries (cached ~10s).
 * @param {{fresh?: boolean}} [opts]
 * @returns {Array<{id:string, provider:string, file:string, path:string, type:string, size:number}>}
 */
export function scanCatalog(opts = {}) {
  const now = Date.now();
  if (!opts.fresh && scanCache && now - scanCacheAt < SCAN_TTL_MS) return scanCache;
  const root = resolveRoot();
  if (!root) return [];
  const out = [];
  walk(root, out, root);
  scanCache = out.sort((a, b) => a.id.localeCompare(b.id));
  scanCacheAt = now;
  return scanCache;
}

/**
 * Read a catalog entry's raw prompt text.
 * @param {{path:string}} entry
 */
export function readPrompt(entry) {
  return readFileSync(entry.path, "utf8");
}
