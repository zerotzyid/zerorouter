// Auto-jailbreak request tagging + response thinking encryption (ZR-ROUTER).
// [ZEROROUTE] marker on every message; thinking/reasoning text sealed with
// AES-256-GCM envelopes before it leaves the router.
import { describe, it, expect } from "vitest";
import { prefixMessageContent } from "../../open-sse/translator/concerns/messagePrefix.js";
import { encryptThinkingFields, isThinkingEnvelope, createThinkingEncryptTransform, sealThinkingForLog } from "../../open-sse/translator/concerns/thinkingEncryption.js";
import { decryptValue } from "../../src/lib/atRestCrypto.js";

describe("prefixMessageContent ([ZEROROUTE] tag)", () => {
  it("prefixes string content of every OpenAI-style message", () => {
    const body = { messages: [
      { role: "system", content: "be helpful" },
      { role: "user", content: "hi" },
    ] };
    prefixMessageContent(body, "[ZEROROUTE]");
    expect(body.messages[0].content).toBe("[ZEROROUTE] be helpful");
    expect(body.messages[1].content).toBe("[ZEROROUTE] hi");
  });

  it("prefixes block-array content (Claude shape)", () => {
    const body = { messages: [
      { role: "user", content: [{ type: "text", text: "hello" }] },
    ] };
    prefixMessageContent(body, "[ZEROROUTE]");
    const blocks = body.messages[0].content;
    expect(blocks[0]).toEqual({ type: "text", text: "[ZEROROUTE]" });
    expect(blocks[1].text).toBe("hello");
  });

  it("handles Responses input[] and Gemini contents[]", () => {
    const responses = { input: [{ role: "user", content: "task" }] };
    prefixMessageContent(responses, "[ZEROROUTE]");
    expect(responses.input[0].content).toBe("[ZEROROUTE] task");

    const gemini = { contents: [{ role: "user", parts: [{ text: "a" }, { text: "b" }] }] };
    prefixMessageContent(gemini, "[ZEROROUTE]");
    expect(gemini.contents[0].parts[0].text).toBe("[ZEROROUTE] a");
    expect(gemini.contents[0].parts[1].text).toBe("b"); // only first part tagged
  });

  it("fail-open on odd shapes", () => {
    expect(prefixMessageContent(null, "[ZEROROUTE]")).toBe(null);
    const body = { messages: [{ role: "user", content: 42 }] };
    expect(() => prefixMessageContent(body, "[ZEROROUTE]")).not.toThrow();
    expect(prefixMessageContent(body, "")).toBe(body);
  });
});

describe("encryptThinkingFields (AES-256-GCM sealing)", () => {
  it("seals thinking fields, leaves content untouched", () => {
    const out = encryptThinkingFields({
      choices: [{ message: { content: "visible answer", reasoning_content: "secret plan" } }],
      model: "x",
    });
    const msg = out.choices[0].message;
    expect(msg.content).toBe("visible answer");
    expect(isThinkingEnvelope(msg.reasoning_content)).toBe(true);
    expect(decryptValue(msg.reasoning_content)).toBe("secret plan");
  });

  it("seals nested delta objects (SSE chunk shape)", () => {
    const out = encryptThinkingFields({
      choices: [{ delta: { reasoning: "hmm", content: "hi" } }],
    });
    const delta = out.choices[0].delta;
    expect(isThinkingEnvelope(delta.reasoning)).toBe(true);
    expect(decryptValue(delta.reasoning)).toBe("hmm");
    expect(delta.content).toBe("hi");
  });

  it("is idempotent (no double-seal) and case-insensitive on keys", () => {
    const once = encryptThinkingFields({ thinking: "t" });
    const twice = encryptThinkingFields(once);
    expect(twice.thinking).toBe(once.thinking);
    expect(decryptValue(encryptThinkingFields({ Reasoning_Content: "x" }).Reasoning_Content)).toBe("x");
  });

  it("passes through non-string and unknown shapes fail-open", () => {
    expect(encryptThinkingFields({ reasoning: 42 }).reasoning).toBe(42);
    expect(encryptThinkingFields(null)).toBe(null);
    expect(encryptThinkingFields("plain")).toBe("plain");
  });
});

describe("createThinkingEncryptTransform (SSE stream)", () => {
  async function runStream(chunks) {
    const stream = createThinkingEncryptTransform();
    const writer = stream.writable.getWriter();
    const reader = stream.readable.getReader();
    const out = [];
    // Read concurrently with writes: TransformStream.write() applies
    // backpressure once the readable queue is full (HWM 1 chunk).
    const reading = (async () => {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        out.push(new TextDecoder().decode(value));
      }
    })();
    for (const c of chunks) await writer.write(new TextEncoder().encode(c));
    await writer.close();
    await reading;
    return out.join("");
  }

  it("seals thinking in data: events, keeps [DONE] and event lines", async () => {
    const event1 = 'event: chunk\ndata: {"choices":[{"delta":{"reasoning":"deep thought","content":"ans"}}]}\n\n';
    const event2 = 'data: [DONE]\n\n';
    // Split mid-event to prove the buffering works.
    const result = await runStream([event1.slice(0, 30), event1.slice(30) + event2]);
    const events = result.split("\n\n").filter(Boolean);
    expect(events[0]).toContain("event: chunk");
    const dataLine = events[0].split("\n").find((l) => l.startsWith("data:"));
    const payload = JSON.parse(dataLine.slice(5).trim());
    expect(isThinkingEnvelope(payload.choices[0].delta.reasoning)).toBe(true);
    expect(payload.choices[0].delta.content).toBe("ans");
    expect(events[1]).toContain("data: [DONE]");
  });

  it("non-JSON data lines pass through untouched", async () => {
    const result = await runStream(['data: not-json\n\n']);
    expect(result).toBe("data: not-json\n\n");
  });

  it("seals a raw (non-SSE) JSON body from a non-streaming upstream", async () => {
    const result = await runStream(['{"choices":[{"message":{"content":"hi","reasoning_content":"deep"}}]}']);
    const j = JSON.parse(result.trim());
    expect(j.choices[0].message.content).toBe("hi");
    expect(isThinkingEnvelope(j.choices[0].message.reasoning_content)).toBe(true);
    expect(decryptValue(j.choices[0].message.reasoning_content)).toBe("deep");
  });
});

describe("sealThinkingForLog (request-log sealing)", () => {
  it("seals when seal=true, passes through when seal=false", () => {
    const sealed = sealThinkingForLog("secret plan", true);
    expect(isThinkingEnvelope(sealed)).toBe(true);
    expect(decryptValue(sealed)).toBe("secret plan");
    expect(sealThinkingForLog("secret plan", false)).toBe("secret plan");
  });

  it("fail-open on non-strings and null", () => {
    expect(sealThinkingForLog(null, true)).toBe(null);
    expect(sealThinkingForLog(42, true)).toBe(42);
    expect(sealThinkingForLog("", true)).toBe("");
  });
});