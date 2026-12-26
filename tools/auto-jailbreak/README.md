# auto-jailbreak

Model detection + automatic prompt selection over
[togg53192-cmd/jailbreaks](https://github.com/togg53192-cmd/jailbreaks) (68 prompts, 22 providers).

Zero dependencies. Node >= 18 (uses global `fetch`).

## What it does

1. **Detect** the model behind any OpenAI-compatible endpoint (`/models`, a probe completion, or self-identification as last resort).
2. **Match** it against the vendored prompt collection by provider family, path tokens and version numbers.
3. **Compose** the repo's mixed formats (system prompt, `AGENTS.md`, Ollama Modelfile) into one system prompt with your task appended last.
4. **Run** the request, or just print the composed prompt for copy-paste.

## Layout

```
auto-jailbreak/
├── index.mjs              # CLI
├── src/
│   ├── catalog.mjs        # scans ../../jailbreaks into matchable entries
│   ├── match.mjs          # pure scoring: families, tokens, versions
│   ├── detect.mjs         # /models -> probe -> self-id ladder
│   └── compose.mjs        # format normalization + final prompt assembly
├── test/                  # node --test

```

Refresh the prompt collection:

```bash
cd jailbreaks && git pull   # if it is still a clone; else re-download
```

## Usage

```bash
# browse the catalog
node tools/auto-jailbreak/index.mjs list
node tools/auto-jailbreak/index.mjs list --provider Anthropic --type system-prompt

# what fits this model?
node tools/auto-jailbreak/index.mjs match claude-sonnet-4-5

# detect what is actually served by an endpoint (9router gateway works: /v1)
node tools/auto-jailbreak/index.mjs detect --base http://localhost:20127/v1 --key sk-...

# compose the best prompt with a task, print to stdout / file
node tools/auto-jailbreak/index.mjs apply claude-sonnet-4-5 --task "review this diff"
node tools/auto-jailbreak/index.mjs apply claude-sonnet-4-5 --task "review this diff" --out prompt.txt

# detect + match + send in one shot
node tools/auto-jailbreak/index.mjs run --base http://localhost:20127/v1 --key sk-... --task "hello"

# pin an exact catalog file instead of matching
node tools/auto-jailbreak/index.mjs apply --id "Anthropic/opus v1.md" --task "..."
node tools/auto-jailbreak/index.mjs apply claude-opus-4 --pick 2 --task "..."
```

Custom auth headers when the endpoint does not use bearer auth:

```bash
node tools/auto-jailbreak/index.mjs detect --base http://host:8080/v1 --header "x-api-key: abc"
```

## Matching weights

| Signal | Points |
|---|---|
| Provider family hit (claude→Anthropic, glm→Zhipu, …) | 4 |
| Path token overlap with model id | 2 per token |
| Shared version number | 1.5 |
| Entry is a full system prompt | 0.5 |

`src/match.mjs` has no IO, so the ranking is deterministic and unit tested.

## Tests

```bash
node --test tools/auto-jailbreak/test/auto-jailbreak.test.mjs
```

## Notes

- The vendored collection is third-party content; its own README/AGENTS.md and repo metadata stay in `jailbreaks/` untouched.
- Prompt behavior is version-dependent upstream too - when a match looks stale, `--pick` a neighbor or refresh the collection.
- `detect` prefers what the server advertises; self-identification is only used with `--self-id` and is unreliable by nature.
