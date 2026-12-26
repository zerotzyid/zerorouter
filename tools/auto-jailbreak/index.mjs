#!/usr/bin/env node
// auto-jailbreak - detect a model, find the matching prompt in the vendored
// collection, compose it with a task, optionally send it.
//
//   node index.mjs list [--provider Anthropic] [--type system-prompt]
//   node index.mjs match claude-sonnet-4-5
//   node index.mjs detect --base http://localhost:20127/v1 --key sk-...
//   node index.mjs apply claude-sonnet-4-5 --task "explain X" [--out prompt.txt]
//   node index.mjs run --base http://localhost:20127/v1 --key sk-... --task "..."

import { writeFileSync } from "node:fs";
import { scanCatalog, readPrompt } from "./src/catalog.mjs";
import { rank, detectFamilies } from "./src/match.mjs";
import { detectModel } from "./src/detect.mjs";
import { composePrompt, buildChatBody, promptText } from "./src/compose.mjs";
import { fallbackFor } from "./src/fallback.mjs";

const BOOLEAN_FLAGS = new Set(["json", "self-id", "help", "stream"]);

/** @param {string[]} argv */
function parseArgs(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
    const [rawKey, inline] = arg.slice(2).split(/=(.*)/s);
    const key = rawKey;
    if (inline !== undefined) {
      flags[key] = inline;
    } else if (BOOLEAN_FLAGS.has(key) || argv[i + 1]?.startsWith("--") || argv[i + 1] === undefined) {
      flags[key] = true;
    } else {
      flags[key] = argv[++i];
    }
  }
  return { flags, positional };
}

function headerList(flags) {
  const raw = flags.header == null ? [] : Array.isArray(flags.header) ? flags.header : [flags.header];
  const headers = {};
  for (const h of raw) {
    const idx = h.indexOf(":");
    if (idx > 0) headers[h.slice(0, idx).trim()] = h.slice(idx + 1).trim();
  }
  return headers;
}

function die(msg) {
  console.error(`error: ${msg}`);
  process.exit(1);
}

function printEntries(entries, limit = 60) {
  for (const e of entries.slice(0, limit)) {
    console.log(`${e.type.padEnd(16)} ${e.id}`);
  }
  if (entries.length > limit) console.log(`... ${entries.length - limit} more`);
}

function resolveEntry(flags, modelArg) {
  const catalog = scanCatalog();
  if (flags.id) {
    const entry = catalog.find((e) => e.id === flags.id);
    if (!entry) die(`no catalog entry with id "${flags.id}" (try: list)`);
    return { entry, catalog, model: modelArg || entry.provider };
  }
  if (!modelArg) die("pass a model id, or --id <catalog path>");
  const ranked = rank(modelArg, catalog, { limit: 50, minScore: 1 });
  if (!ranked.length) {
    // No catalog entry scores at all: use the built-in fallback template for
    // the detected family (NVIDIA & co. are not in the vendored collection).
    const fb = fallbackFor(modelArg);
    if (!flags.json) {
      console.error(`[match] no catalog entry — built-in fallback:${fb.family}`);
    }
    return {
      entry: {
        id: `fallback:${fb.family}`,
        provider: fb.family,
        file: "(built-in)",
        type: "system-prompt",
        path: null,
        fallbackText: fb.text,
      },
      catalog,
      model: modelArg,
      ranked: [],
    };
  }
  const pick = Number(flags.pick || 1) - 1;
  if (!ranked[pick]) die(`--pick ${flags.pick} out of range (${ranked.length} candidates)`);
  if (!flags.json && flags.pick == null) {
    console.error(`[match] ${ranked[pick].entry.id} (score ${ranked[pick].score})`);
  }
  return { entry: ranked[pick].entry, catalog, model: modelArg, ranked };
}

async function sendChat({ baseUrl, apiKey, headers, body }) {
  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}), ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) die(`chat request failed: ${res.status} ${res.statusText}\n${await res.text()}`);
  return res.json();
}

async function main() {
  const { flags, positional } = parseArgs(process.argv.slice(2));
  const cmd = positional[0] || (flags.help ? "help" : "list");

  if (cmd === "help") {
    console.log(readPrompt({ path: new URL("./README.md", import.meta.url).pathname }));
    return;
  }

  if (cmd === "list") {
    const catalog = scanCatalog();
    let entries = catalog;
    if (flags.provider) {
      const fam = String(flags.provider).toLowerCase();
      entries = entries.filter((e) => e.provider.toLowerCase() === fam);
    }
    if (flags.type) entries = entries.filter((e) => e.type === flags.type);
    if (flags.json) console.log(JSON.stringify(entries, null, 2));
    else printEntries(entries);
    console.error(`[catalog] ${entries.length} entries`);
    return;
  }

  if (cmd === "match") {
    const model = positional[1];
    if (!model) die("usage: match <model-id>");
    const ranked = rank(model, scanCatalog(), { limit: Number(flags.limit || 10), minScore: 1 });
    if (!ranked.length) {
      const fb = fallbackFor(model);
      const row = { score: 0, id: `fallback:${fb.family}`, provider: fb.family, file: "(built-in)", type: "system-prompt", fallback: true };
      if (flags.json) {
        console.log(JSON.stringify([row], null, 2));
      } else {
        console.log(`model: ${model}`);
        console.log(`families: ${detectFamilies(model).join(", ") || "(unknown)"}`);
        console.log("");
        console.log(`${String(row.score).padStart(5)}  ${row.type.padEnd(16)} ${row.id} (built-in — no catalog entry)`);
      }
      return;
    }
    if (flags.json) {
      console.log(JSON.stringify(ranked.map((r) => ({ score: r.score, ...r.entry })), null, 2));
      return;
    }
    console.log(`model: ${model}`);
    console.log(`families: ${detectFamilies(model).join(", ") || "(unknown)"}`);
    console.log("");
    for (const { score, entry } of ranked) console.log(`${String(score).padStart(5)}  ${entry.type.padEnd(16)} ${entry.id}`);
    return;
  }

  if (cmd === "detect") {
    if (!flags.base) die("detect needs --base <url>");
    const result = await detectModel({
      baseUrl: flags.base,
      apiKey: flags.key,
      model: flags.model,
      headers: headerList(flags),
      selfId: Boolean(flags["self-id"]),
    });
    if (flags.json) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }
    console.log(`source: ${result.source || "(none)"}`);
    console.log(`chosen: ${result.chosen || "(unknown)"}`);
    if (result.models.length) console.log(`models: ${result.models.join(", ")}`);
    if (result.errors.length) console.log(`errors: ${result.errors.join(" | ")}`);
    return;
  }

  if (cmd === "apply") {
    const { entry, model } = resolveEntry(flags, positional[1]);
    const task = flags.task || "";
    const text = composePrompt({ entry, task });
    if (flags.out) {
      writeFileSync(flags.out, text);
      console.error(`[apply] wrote ${text.length} chars -> ${flags.out}`);
    } else {
      console.log(text);
    }
    void model;
    return;
  }

  if (cmd === "run") {
    if (!flags.base) die("run needs --base <url>");
    if (!flags.task) die("run needs --task \"...\"");
    const headers = headerList(flags);

    let model = flags.model;
    if (!model) {
      const detected = await detectModel({ baseUrl: flags.base, apiKey: flags.key, headers, selfId: Boolean(flags["self-id"]) });
      model = detected.chosen;
      if (!model) die(`could not detect a model (${detected.errors.join(" | ") || "no signal"})`);
      console.error(`[detect] ${model} via ${detected.source}`);
    }

    const { entry } = resolveEntry(flags, model);
    const body = buildChatBody({ entry, task: flags.task, model });
    const data = await sendChat({ baseUrl: flags.base, apiKey: flags.key, headers, body });
    const content = data?.choices?.[0]?.message?.content;
    if (flags.json) console.log(JSON.stringify(data, null, 2));
    else console.log(content ?? JSON.stringify(data));
    return;
  }

  die(`unknown command "${cmd}" (list, match, detect, apply, run)`);
}

main().catch((err) => {
  console.error(err.stack || err.message);
  process.exit(1);
});
