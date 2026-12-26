// Auto-jailbreak thinking encryption (ZR-ROUTER): field names that carry
// model "thinking"/reasoning text in response payloads. Matched
// case-insensitively against response JSON; only string values are sealed.
// Keep this list config-driven so translators/executors never hardcode it.
export const THINKING_FIELDS = [
  "reasoning",
  "reasoning_content",
  "thinking",
  "thinking_content",
  "reasoning_text",
];