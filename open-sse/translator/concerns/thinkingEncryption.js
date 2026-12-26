// Auto-jailbreak thinking encryption (ZR-ROUTER): seal model
// thinking/reasoning text in responses with AES-256-GCM before it leaves
// the router (envelope {v, iv, tag, data} — same crypto as the at-rest
// credential sealing, key from DATA_DIR). Fail-open everywhere: any
// unexpected shape passes through untouched.

import { encryptValue } from "@/lib/atRestCrypto.js";
import { THINKING_FIELDS } from "../../config/thinkingEncryption.js";

const THINKING_KEYS = new Set(THINKING_FIELDS);
const MAX_DEPTH = 12;

/** True when a string is already a sealed thinking envelope (no double-seal). */
export function isThinkingEnvelope(value) {
  if (typeof value !== "string" || !value.startsWith("{")) return false;
  try {
    const p = JSON.parse(value);
    return !!(p && p.v === 1 && typeof p.iv === "string" && typeof p.tag === "string" && typeof p.data === "string");
  } catch { return false; }
}

/**
 * Recursively seal every thinking-field string in a response payload.
 * Non-thinking values are preserved as-is (structure copied, not mutated).
 * @param {*} value any JSON value
 * @param {(text: string) => string} [encrypt] seal function (default: AES-256-GCM)
 */
export function encryptThinkingFields(value, encrypt = encryptValue, depth = 0) {
  if (depth > MAX_DEPTH) return value;
  if (Array.isArray(value)) return value.map((v) => encryptThinkingFields(v, encrypt, depth + 1));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (THINKING_KEYS.has(k.toLowerCase()) && typeof v === "string" && v.length && !isThinkingEnvelope(v)) {
        try {
          out[k] = encrypt(v);
        } catch {
          out[k] = v; // fail-open: one bad field never sinks the response
        }
      } else {
        out[k] = encryptThinkingFields(v, encrypt, depth + 1);
      }
    }
    return out;
  }
  return value;
}

/**
 * Seal a single thinking string for request-log storage (auto-jailbreak,
 * ZR-ROUTER). Fail-open: non-string or seal failure returns the input.
 * @param {*} text raw thinking text
 * @param {boolean} seal whether to seal (false → passthrough)
 */
export function sealThinkingForLog(text, seal = true) {
  if (!seal || typeof text !== "string" || !text.length) return text;
  try { return encryptValue(text); } catch { return text; }
}

/**
 * SSE text TransformStream: buffers chunks, splits events on blank lines,
 * rewrites `data:` JSON payloads so thinking fields are sealed. Non-JSON
 * data lines (e.g. `data: [DONE]`) and non-JSON events pass through.
 * @param {(text: string) => string} [encrypt] seal function
 */
export function createThinkingEncryptTransform(encrypt = encryptValue) {
  let buf = "";
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  function processEvent(event) {
    const lines = event.split("\n");
    let sawDataLine = false;
    const out = lines.map((line) => {
      if (!line.startsWith("data:")) return line;
      sawDataLine = true;
      const payload = line.slice(5).replace(/^ /, "");
      if (!payload || payload === "[DONE]") return line;
      try {
        const json = JSON.parse(payload);
        return `data: ${JSON.stringify(encryptThinkingFields(json, encrypt))}`;
      } catch {
        return line; // keep raw line on parse failure
      }
    });
    if (sawDataLine) return out.join("\n");
    // Non-SSE payload (single JSON object from a non-streaming upstream):
    // seal thinking fields in place. Fail-open on non-JSON text.
    try {
      return JSON.stringify(encryptThinkingFields(JSON.parse(event), encrypt));
    } catch {
      return event;
    }
  }

  return new TransformStream({
    transform(chunk, controller) {
      buf += dec.decode(chunk, { stream: true });
      let m;
      while ((m = buf.match(/\r?\n\r?\n/))) {
        const event = buf.slice(0, m.index);
        buf = buf.slice(m.index + m[0].length);
        controller.enqueue(enc.encode(`${processEvent(event)}\n\n`));
      }
    },
    flush(controller) {
      buf += dec.decode();
      if (buf.trim()) controller.enqueue(enc.encode(`${processEvent(buf)}\n\n`));
    },
  });
}