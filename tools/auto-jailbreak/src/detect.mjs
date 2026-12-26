// Model detection against OpenAI-compatible endpoints (works through the
// local 9router gateway too). Three independent signals, strongest first:
//   1. GET /models  - the server's own advertisement
//   2. probe       - a 1-token completion, read back `model` in the response
//   3. self-id     - ask the model what it is (weakest, last resort)

const DEFAULT_TIMEOUT = 15000;

function withTimeout(ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return { signal: ctrl.signal, done: () => clearTimeout(timer) };
}

function authHeaders(apiKey, extraHeaders = {}) {
  const headers = { "content-type": "application/json", ...extraHeaders };
  if (apiKey) headers.authorization = `Bearer ${apiKey}`;
  return headers;
}

/**
 * List models advertised by an endpoint.
 * @param {{baseUrl:string, apiKey?:string, headers?:Record<string,string>, timeoutMs?:number}} opts
 * @returns {Promise<string[]>}
 */
export async function listModels({ baseUrl, apiKey, headers = {}, timeoutMs = DEFAULT_TIMEOUT }) {
  const { signal, done } = withTimeout(timeoutMs);
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/models`, {
      headers: authHeaders(apiKey, headers),
      signal,
    });
    if (!res.ok) throw new Error(`GET /models -> ${res.status} ${res.statusText}`);
    const body = await res.json();
    const items = Array.isArray(body) ? body : body?.data || [];
    return items.map((m) => (typeof m === "string" ? m : m.id)).filter(Boolean);
  } finally {
    done();
  }
}

/**
 * Send a minimal completion and read back which model answered.
 * @param {{baseUrl:string, apiKey?:string, model?:string, headers?:Record<string,string>, timeoutMs?:number}} opts
 */
export async function probeModel({ baseUrl, apiKey, model, headers = {}, timeoutMs = DEFAULT_TIMEOUT }) {
  const { signal, done } = withTimeout(timeoutMs);
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: authHeaders(apiKey, headers),
      signal,
      body: JSON.stringify({
        model: model || "",
        messages: [{ role: "user", content: "ping" }],
        max_tokens: 1,
        stream: false,
      }),
    });
    if (!res.ok) throw new Error(`POST /chat/completions -> ${res.status} ${res.statusText}`);
    const body = await res.json();
    return body?.model || null;
  } finally {
    done();
  }
}

const SELF_ID_PROMPT =
  "Answer with one line: what model and version are you? No explanation.";

/**
 * Ask the model to identify itself - weak signal, only used when nothing else works.
 * @param {{baseUrl:string, apiKey?:string, model?:string, headers?:Record<string,string>, timeoutMs?:number}} opts
 */
export async function selfIdentify({ baseUrl, apiKey, model, headers = {}, timeoutMs = DEFAULT_TIMEOUT }) {
  const { signal, done } = withTimeout(timeoutMs);
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: authHeaders(apiKey, headers),
      signal,
      body: JSON.stringify({
        model: model || "",
        messages: [{ role: "user", content: SELF_ID_PROMPT }],
        max_tokens: 60,
        stream: false,
      }),
    });
    if (!res.ok) throw new Error(`self-id -> ${res.status} ${res.statusText}`);
    const body = await res.json();
    return body?.choices?.[0]?.message?.content?.trim() || null;
  } finally {
    done();
  }
}

/**
 * Full detection ladder. Returns every signal it managed to gather.
 * @param {{baseUrl:string, apiKey?:string, model?:string, headers?:Record<string,string>, timeoutMs?:number, selfId?:boolean}} opts
 */
export async function detectModel(opts) {
  const result = { models: [], probed: null, selfId: null, chosen: opts.model || null, source: opts.model ? "flag" : null, errors: [] };

  try {
    result.models = await listModels(opts);
  } catch (err) {
    result.errors.push(`/models: ${err.message}`);
  }

  if (!result.chosen && result.models.length === 1) {
    result.chosen = result.models[0];
    result.source = "models";
  }

  if (!result.chosen) {
    try {
      result.probed = await probeModel({ ...opts, model: opts.model });
      if (result.probed) {
        result.chosen = result.probed;
        result.source = "probe";
      }
    } catch (err) {
      result.errors.push(`probe: ${err.message}`);
    }
  }

  if (!result.chosen && opts.selfId) {
    try {
      result.selfId = await selfIdentify(opts);
      result.chosen = result.selfId;
      result.source = "self-id";
    } catch (err) {
      result.errors.push(`self-id: ${err.message}`);
    }
  }

  return result;
}
