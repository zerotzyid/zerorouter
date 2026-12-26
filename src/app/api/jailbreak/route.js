import { NextResponse } from "next/server";
import {
  listCatalog, matchCatalog, getPrompt,
  importJailbreakTemplate, applyJailbreakInjection,
  getAutoJailbreak, setAutoJailbreak, resolveAutoJailbreak,
} from "@/lib/jailbreak/index.js";

// Jailbreak catalog (ZR-ROUTER) — the vendored prompt collection at
// <repo>/jailbreaks, matched against a model id and fed into the same
// template/injection system as hand-written prompts.
//
// GET  /api/jailbreak                         → { entries, auto }
// GET  /api/jailbreak?model=<id>               → { model, families, matches }
// GET  /api/jailbreak?auto=1&model=<id>        → what auto mode would attach now
// GET  /api/jailbreak?id=<catalog path>        → { entry, text }
// GET  /api/jailbreak?provider=Anthropic       → { entries }
// POST /api/jailbreak { action:"import", id?|model?, name? }
//      → copies the prompt into the template library (promptPresets)
// POST /api/jailbreak { action:"apply", id?|model?, target:{kind,...} }
//      → writes it as an injection: global | key | variant | model | model+key
// POST /api/jailbreak { action:"auto", enabled, minScore? }
//      → turns on automatic per-model matching at request time

function bad(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const model = searchParams.get("model");
    const provider = searchParams.get("provider");
    const type = searchParams.get("type");
    const autoPreview = searchParams.get("auto") === "1";

    if (autoPreview && model) {
      // What auto mode would attach right now (metadata only - no prompt
      // text in the response), plus the state of the toggle.
      const resolved = await resolveAutoJailbreak(model);
      return NextResponse.json({
        model,
        auto: await getAutoJailbreak(),
        resolved: resolved
          ? {
              name: resolved.name,
              source: resolved.source,
              family: resolved.family || null,
              catalogId: resolved.catalogId,
              score: resolved.score,
              chars: resolved.text.length,
              messagePrefix: resolved.messagePrefix || null,
              encryptThinking: resolved.encryptThinking === true,
            }
          : null,
      });
    }

    if (id || model) {
      if (model && !id) {
        const result = matchCatalog(model, {
          limit: Number(searchParams.get("limit")) || 10,
          minScore: Number(searchParams.get("minScore")) || 2,
        });
        return NextResponse.json(result);
      }
      const prompt = getPrompt({ id, model, task: searchParams.get("task") || "" });
      if (!prompt) return bad(`no catalog entry for ${id || model}`, 404);
      return NextResponse.json(prompt);
    }

    return NextResponse.json({
      entries: listCatalog({ provider, type }),
      auto: await getAutoJailbreak(),
    });
  } catch (error) {
    return bad(error.message, 500);
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const action = body.action;

    if (action === "import") {
      const template = await importJailbreakTemplate({ id: body.id, model: body.model, name: body.name });
      if (!template) return bad("no catalog entry to import", 404);
      return NextResponse.json({ template });
    }

    if (action === "apply") {
      const entry = await applyJailbreakInjection({ id: body.id, model: body.model, target: body.target });
      if (!entry) return bad("no catalog entry, or invalid target coordinate", 404);
      return NextResponse.json({ injection: entry });
    }

    if (action === "auto") {
      const auto = await setAutoJailbreak(body.enabled === true, { minScore: body.minScore });
      return NextResponse.json({ auto });
    }

    return bad(`unknown action "${action}" (import, apply, auto)`);
  } catch (error) {
    return bad(error.message, 500);
  }
}
