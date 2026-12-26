// Auto-jailbreak message tagging (ZR-ROUTER): prefix every message content
// with a marker tag (e.g. "[ZEROROUTE]"). Fail-open: never throws; an
// unexpected body shape returns the body untouched.
//
// Shapes handled: OpenAI/Claude `messages[]`, Responses `input[]`,
// Gemini/Antigravity `contents[]` (parts). String content is prefixed
// directly; block/parts arrays get a leading text block/part.

function prefixSlotContent(content, prefix) {
  if (typeof content === "string") return `${prefix} ${content}`;
  if (Array.isArray(content)) {
    if (content.length && typeof content[0] === "string") {
      return [`${prefix} ${content[0]}`, ...content.slice(1)];
    }
    return [{ type: "text", text: prefix }, ...content];
  }
  return content;
}

/**
 * Prefix the content of every message in a translated request body.
 * Mutates in place (the pipeline owns translatedBody) and returns it.
 * @param {object} body translated request body (any format)
 * @param {string} prefix marker tag, e.g. "[ZEROROUTE]"
 */
export function prefixMessageContent(body, prefix) {
  if (!body || typeof body !== "object" || typeof prefix !== "string" || !prefix.trim()) return body;
  try {
    if (Array.isArray(body.messages)) {
      for (const m of body.messages) {
        if (m && typeof m === "object" && "content" in m) m.content = prefixSlotContent(m.content, prefix);
      }
    }
    if (Array.isArray(body.input)) {
      for (const item of body.input) {
        if (item && typeof item === "object" && "content" in item) item.content = prefixSlotContent(item.content, prefix);
      }
    }
    if (Array.isArray(body.contents)) {
      for (const c of body.contents) {
        if (Array.isArray(c?.parts)) {
          for (const part of c.parts) {
            if (part && typeof part === "object" && typeof part.text === "string") {
              part.text = `${prefix} ${part.text}`;
              break; // first text part carries the tag
            }
          }
        }
      }
    }
  } catch { /* fail-open: tagging must never break chat */ }
  return body;
}