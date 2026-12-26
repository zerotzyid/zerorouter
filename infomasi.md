# ZR-ROUTER — Dokumentasi Database & Route

Dokumen ini adalah hasil scan lengkap terhadap arsitektur database dan route proyek **ZR-ROUTER** (versi `0.5.109-pro.41`). Dibuat untuk keperluan recode / reimplementasi.

> **Catatan:** Tidak ada file `.ini` dalam proyek ini. Konfigurasi menggunakan environment variables (`.env`), JavaScript config, Docker Compose, dan npm scripts.

---

## 1. Ringkasan Proyek

| Item | Nilai |
|------|-------|
| Nama | ZR-ROUTER |
| Versi | `0.5.109-pro.41` |
| Repository | `github.com/zerotzyid/zerorouter` |
| Lisensi | MIT (private) |
| Node engine | `>=22.23.4` |
| Port default | `20127` |
| Entry production | `node custom-server.js --port 20127` |
| Entry dev | `next dev --port 20127` |
| CLI launcher | `cli/cli.js` (publish sebagai npm `zr-router`) |
| Database | SQLite (tanpa ORM) |
| Bahasa | JavaScript (ESM) |
| Framework | Next.js 16 (App Router) |

---

## 2. Struktur Direktori Terkait DB & Route

```
/root/9router-pro/
├── .env.example                  # Template environment variables
├── .nvmrc                        # Node version pin: 22.23.4
├── package.json                  # Root scripts (dev, build, start, test, lint)
├── start.sh                      # Docker build + run script
├── custom-server.js              # Production HTTP server wrapper (security layer)
├── docker-entrypoint.sh          # Container entrypoint (heap tuning, gosu)
├── docker-compose.yml            # Docker Compose service definition
├── scripts/termux-install.sh     # Termux automated install
│
├── cli/                          # CLI launcher package (pisah dari root)
│   ├── cli.js                    # CLI entry point
│   ├── package.json
│   └── src/cli/commands/setup.js # Guided first-run wizard (.env.local)
│
├── src/
│   ├── lib/db/                   # === LAYER DATABASE ===
│   │   ├── driver.js             # SQLite driver selection + adapter
│   │   ├── index.js              # Public API barrel (semua export DB)
│   │   ├── schema.js             # Definisi tabel, kolom, index (SCHEMA_VERSION)
│   │   ├── paths.js              # Lokasi file DB (DATA_DIR/db/data.sqlite)
│   │   ├── migrate.js            # Migrasi runner + legacy JSON import
│   │   ├── version.js            # getAppVersion()
│   │   ├── backup.js             # Backup/restore DB
│   │   ├── migrations/           # 001-initial, 002-combo-prompt, 003-combo-context-window
│   │   ├── repos/                # Data Access Layer per entitas
│   │   │   ├── settingsRepo.js
│   │   │   ├── connectionsRepo.js
│   │   │   ├── apiKeysRepo.js
│   │   │   ├── combosRepo.js
│   │   │   ├── usageRepo.js
│   │   │   ├── requestDetailsRepo.js
│   │   │   ├── aliasRepo.js
│   │   │   ├── promptInjectRepo.js
│   │   │   ├── keyQuotaRepo.js
│   │   │   ├── keyLimitRepo.js
│   │   │   ├── keyIpPolicyRepo.js
│   │   │   ├── keyFoldRepo.js
│   │   │   ├── keyModelQuotaRepo.js
│   │   │   ├── briefModeRepo.js
│   │   │   ├── tokenSaverStatsRepo.js
│   │   │   ├── promptInjectStatsRepo.js
│   │   │   ├── pricingRepo.js
│   │   │   └── disabledModelsRepo.js
│   │   ├── adapters/             # bunSqlite, betterSqlite, nodeSqlite, sqljs
│   │   └── helpers/              # jsonCol, metaStore, nullBytes, kvStore
│   │
│   ├── sse/                      # === LAYER BUSINESS LOGIC (SSE) ===
│   │   ├── handlers/
│   │   │   ├── chat.js           # Chat completion handler (intian routing)
│   │   │   ├── fetch.js          # Web fetch handler
│   │   │   ├── tts.js, stt.js, embeddings.js, search.js, imageGeneration.js, videoGeneration.js, systemone.js
│   │   │   └── ...
│   │   ├── services/
│   │   │   ├── auth.js           # getProviderCredentials, markAccountUnavailable, dll
│   │   │   ├── keyAccess.js      # Per-key model access control
│   │   │   ├── keyAdmission.js   # Key quota/RPM admission
│   │   │   ├── comboDispatch.js  # Combo fallback/round-robin dispatch
│   │   │   ├── model.js          # Model info resolution
│   │   │   ├── tokenRefresh.js   # OAuth token refresh
│   │   │   └── ...
│   │   └── utils/
│   │       ├── logger.js, requestId.js
│   │
│   ├── app/api/                  # === LAYER ROUTE (Next.js Route Handlers) ===
│   │   ├── v1/                   # OpenAI-compatible endpoint (/v1/*)
│   │   ├── auth/                 # Login, logout, OIDC, SAML, TOTP
│   │   ├── keys/                 # API key management
│   │   ├── providers/            # Provider connections
│   │   ├── usage/                # Usage stats & history
│   │   ├── settings/             # Settings, backup, encryption
│   │   ├── models/               # Model catalog, alias, custom
│   │   ├── combos/               # Model combos
│   │   ├── prompt-injection/     # Prompt injection (Pro feature)
│   │   ├── health/               # Health check
│   │   ├── oauth/                # Kiro, Cursor, Codex, GitLab OAuth
│   │   ├── media-providers/      # TTS voices
│   │   └── ...
│   │
│   ├── shared/constants/         # Konstanta provider, config, routing
│   │   ├── config.js             # App config, updater, theme, subscription
│   │   ├── providers.js          # FREE_PROVIDERS, OAUTH_PROVIDERS, dll
│   │   ├── models.js             # PROVIDER_MODELS, AI_MODELS
│   │   ├── routingStrategies.js
│   │   └── keyAccess.js
│   │
│   └── shared/services/
│       ├── bootstrap.js          # App bootstrap singleton
│       └── initializeApp.js      # Heavy startup (tunnel, MITM, watchdog)
│
├── open-sse/                     # === PROVIDER-AGNOSTIC ENGINE ===
│   ├── handlers/chatCore.js      # Intro: translate → dispatch → retry → stream
│   ├── executors/                # Per-provider upstream call
│   ├── translator/               # Client format ↔ provider format
│   ├── providers/registry/       # One file per provider
│   └── ...
│
└── tests/                        # vitest suite (independent ESM package)
```

---

## 3. DATABASE (SQLite)

### 3.1 Driver & Adapter Chain

Proyek **tidak menggunakan ORM**. Menggunakan SQLite murni dengan fallback chain berdasarkan runtime:

```
Bun runtime:    bun:sqlite  → sql.js (pure JS fallback)
Node runtime:   better-sqlite3 → node:sqlite (≥22.5) → sql.js
```

- File DB: `DATA_DIR/db/data.sqlite` (default `/var/lib/9router/db/data.sqlite`)
- WAL mode, `busy_timeout = 5000ms`, `foreign_keys = ON`
- Singleton via `global._dbAdapter` agar survive Next.js HMR
- Semua bound string di-sanitasi NUL-byte di boundary binding (`withNullByteSafeParams`)

### 3.2 Schema (`SCHEMA_VERSION = 10`)

Tabel-tabel inti:

| Tabel | Keterangan |
|-------|------------|
| `_meta` | Key-value: `schemaVersion`, `appVersion`, `migratedAt`, dll |
| `settings` | Satu baris (`id=1`) — seluruh konfigurasi aplikasi sebagai JSON blob |
| `providerConnections` | Koneksi provider (OAuth/API key/cookie) per provider, `data` JSON blob untuk credentials ter-encrypt |
| `providerNodes` | Node kompatibel (OpenAI/Anthropic/Custom compatible): base URL, prefix, dll |
| `proxyPools` | Pool proxy untuk routing outbound |
| `apiKeys` | API key dashboard — **hash disimpan** (plaintext hanya sekali saat create), `keyEnc` envelope AES-256-GCM |
| `combos` | Model combo (fallback/round-robin), `models` JSON array, context-window mode |
| `kv` | Key-value generis: model aliases, custom models, mitm alias, pricing, prompt injections, key quotas, key limits, dll |
| `usageHistory` | Setiap request usage (timestamp, provider, model, tokens, cost, status, requestId) |
| `usageDaily` | Rollup harian per tanggal (JSON blob) |
| `requestDetails` | Detail request untuk observability |
| `responseCache` | Cache response (key, response, expiresAt) |
| `trustEvents` | Event kepercayaan (quota pressure, security, dll) |
| `securityLog` | Audit log login/security events |
| `loginLockouts` | Lockout login per IP (brute force protection) |
| `evalSets` / `evalRuns` | Eval runner (golden sets + hasil) |
| `semanticCache` | Semantic cache per API key + model |

### 3.3 Migrasi

File migrasi ada di `src/lib/db/migrations/`:
- `001-initial.js` — bootstrap semua tabel dari `TABLES`
- `002-combo-prompt.js` — tambah kolom prompt pada combos
- `003-combo-context-window.js` — tambah contextWindowMode + contextWindow pada combos

Alur `runMigrationOnce(adapter)` setiap boot:
1. Versioned migrations (skip jika sudah terapply)
2. Additive sync (tambah kolom/index yang hilang berdasarkan `TABLES`)
3. One-time legacy JSON import (`db.json`, `usage.json`, dll) → SQLite
4. Seed combo `"free"` untuk install baru
5. Safety backup otomatis sebelum schema change

### 3.4 Repositori (Data Access Layer)

Semua ada di `src/lib/db/repos/`, diexport via `src/lib/db/index.js`:

| Repo | Fungsi Utama |
|------|-------------|
| `settingsRepo.js` | `getSettings()`, `updateSettings()` — cache 3s, merge dengan defaults |
| `connectionsRepo.js` | CRUD provider connections, pagination, stats aggregate, bulk toggle, proxy pool assignment |
| `apiKeysRepo.js` | CRUD API key, hash/verify, lazy migrate plaintext→hash, reveal envelope |
| `combosRepo.js` | CRUD combos, context-window mode resolve |
| `usageRepo.js` | `saveRequestUsage()`, `getUsageStats()`, `getUsageHistory()`, `getActiveRequests()` — ring buffer + EventEmitter |
| `requestDetailsRepo.js` | Simpan/detail request observability |
| `aliasRepo.js` | Model aliases, custom models, mitm alias (kv scope) |
| `promptInjectRepo.js` | Prompt injection per model/user/key/global, variants, templates |
| `keyQuotaRepo.js` | Per-key token quota (limit, cost, window, absolute) |
| `keyLimitRepo.js` | Per-key RPM/TPM/RPH/RPD/concurrency |
| `keyIpPolicyRepo.js` | Per-key IP allow/block list |
| `keyFoldRepo.js` | Fold mode per key |
| `keyModelQuotaRepo.js` | Per-key per-model quota + RPM check |
| `briefModeRepo.js` | Brief mode (terseness) global/key/model |
| `tokenSaverStatsRepo.js` | Realtime Token Saver statistik |
| `promptInjectStatsRepo.js` | Statistik trigger injection |
| `pricingRepo.js` | Harga per provider/model |
| `disabledModelsRepo.js` | Model disabled per provider |

### 3.5 Backup / Import / Export

- `exportDb(options)` — selektif berdasarkan `sections` (backup groups) atau `providers`
- `importDb(payload)` — transaktional, safety backup sebelum wipe, restore combo alias normalization, prompt injection normalization
- `backup.js` — `backupDbLite()`, `makeBackupDir()`, `pruneOldBackups()` (keep 3)

---

## 4. ROUTE (Next.js App Router)

Semua route ada di `src/app/api/`. Menggunakan **Next.js Route Handlers** (`route.js` dengan export `GET`, `POST`, `PATCH`, `DELETE`, `PUT`, `OPTIONS`).

### 4.1 Daftar Lengkap Route

```
GET/POST    /api/auth/login               # Password + TOTP + lockout
POST        /api/auth/logout
GET         /api/auth/status
POST        /api/auth/reset-password
POST        /api/auth/totp
POST        /api/auth/oidc/start          # SSO OIDC
POST        /api/auth/oidc/callback
POST        /api/auth/oidc/test
POST        /api/auth/saml/start          # SSO SAML
POST        /api/auth/saml/acs
GET         /api/auth/saml/metadata
POST        /api/auth/saml/test

GET         /api/keys                     # List API keys (merge quota + usage)
POST        /api/keys                     # Create API key
PATCH       /api/keys                     # Bulk edit keys
GET/PATCH/DELETE  /api/keys/[id]          # Single key CRUD
POST        /api/keys/[id]/reveal         # Reveal encrypted key
POST        /api/keys/[id]/reset
GET         /api/keys/bulk
GET         /api/keys/daily-caps

GET         /api/providers                # List connections (?summary, ?lite, ?page, ?provider)
PATCH       /api/providers                # Bulk toggle provider connections
POST        /api/providers                # Create connection
GET/PATCH/DELETE  /api/providers/[id]     # Single connection CRUD
GET         /api/providers/[id]/models
POST        /api/providers/[id]/test      # Test connection
GET         /api/providers/[id]/overrides # Provider header overrides
GET         /api/providers/[id]/community-models
GET         /api/providers/[id]/community-usage
GET         /api/providers/client
GET         /api/providers/suggested-models
POST        /api/providers/test-batch     # Bulk test connections
POST        /api/providers/test-batch/stop
GET         /api/providers/bulk-proxy
GET         /api/providers/validate
GET         /api/providers/kilo/free-models
POST        /api/providers/web-login

GET/POST    /api/v1                       # OpenAI-compatible endpoint (delegate ke open-sse)
GET         /api/v1/models
POST        /api/v1/chat/completions
POST        /api/v1/responses
... (semua path /v1/* via next.config.mjs rewrite)

GET         /api/usage                    # Stats
GET         /api/usage/stats
GET         /api/usage/chart
GET         /api/usage/by-key
GET         /api/usage/providers
GET         /api/usage/latency
GET         /api/usage/stream
GET         /api/usage/logs
GET         /api/usage/[connectionId]
POST        /api/usage/[connectionId]/claude-reset
POST        /api/usage/[connectionId]/codex-reset-credits

GET/PATCH   /api/settings                 # Settings
POST        /api/settings/backup          # Export DB
GET         /api/settings/backup/[id]     # Download backup
POST        /api/settings/database        # DB maintenance
POST        /api/settings/encryption      # At-rest credential encryption
POST        /api/settings/maintenance
POST        /api/settings/notifications
POST        /api/settings/proxy-test
POST        /api/settings/require-login
POST        /api/settings/webhook-events

GET         /api/models                   # Model catalog
GET         /api/models/disabled
GET         /api/models/availability
GET/POST    /api/models/custom
POST        /api/models/custom/bulk
GET         /api/models/alias
POST        /api/models/catalog-sync
GET         /api/models/test
GET         /api/models/test/ping

GET/POST    /api/combos                   # Combo CRUD
GET/PATCH/DELETE  /api/combos/[id]
GET         /api/combos/[id]/references

GET/POST    /api/prompt-injection         # Prompt injection (Pro)
GET         /api/prompt-injection/stats
POST        /api/prompt-injection/test

GET         /api/health                   # Health check
GET         /api/version
POST        /api/version/update
POST        /api/version/shutdown

POST        /api/oauth/kiro/import
POST        /api/oauth/kiro/auto-import
POST        /api/oauth/kiro/import-cli-proxy
POST        /api/oauth/kiro/social-authorize
POST        /api/oauth/kiro/social-exchange
POST        /api/oauth/kiro/api-key
POST        /api/oauth/cursor/import
POST        /api/oauth/cursor/auto-import
POST        /api/oauth/codex/import-token
POST        /api/oauth/gitlab/pat

GET         /api/media-providers/tts/voices
GET         /api/media-providers/tts/deepgram/voices
GET         /api/media-providers/tts/elevenlabs/voices
GET         /api/media-providers/tts/minimax/voices
GET         /api/media-providers/tts/inworld/voices

GET         /api/spam-ranking
GET         /api/monitoring
GET         /api/security-log
GET         /api/notifications
POST        /api/basic-chat/completions
```

### 4.2 Rewrite Rules (`next.config.mjs`)

```
/v1/v1/:path*   → /api/v1/:path*
/v1/v1          → /api/v1
/codex/:path*   → /api/v1/responses
/responses      → /api/v1/responses
/systemone      → /api/v1/systemone
/v1beta/:path*  → /api/v1beta/:path*
/v1beta         → /api/v1beta
/v1/:path*      → /api/v1/:path*
/v1             → /api/v1
```

### 4.3 Pola Route Handler (Contoh)

Setiap `route.js` mengikuti pola standar:

```js
import { NextResponse } from "next/server";
// Import fungsi DB dari @/lib/localDb (shim ke @/lib/db/index.js)
import { getApiKeys, createApiKey } from "@/lib/localDb";

export async function GET() {
  try {
    const keys = await getApiKeys();  // Ambil dari DB repo
    return NextResponse.json({ keys: keys.map(toMaskedApiKeyRecord) });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch keys" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    // Validasi input...
    const apiKey = await createApiKey(name, machineId, { customKey });
    return NextResponse.json({ key: apiKey.key, ... }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create key" }, { status: 500 });
  }
}
```

### 4.4 Auth Pattern

Tidak ada middleware global terpusat. Setiap route memanggil auth manual:

- `isValidApiKey(apiKey)` — untuk `/v1/*` dan API key routes
- `verifyStoredPassword(password, settings.password)` — untuk login dashboard
- `checkLock(ip)` / `recordFail(ip)` / `recordSuccess(ip)` — login rate limiting per IP
- `getKeyAccessContext(request)` + `enforceKeyAccess(...)` — per-key model allowlist

---

## 5. SSE / CHAT HANDLER FLOW (`src/sse/handlers/chat.js`)

Alur request chat dari awal hingga akhir:

```
1. handleChat(request)
   ├── requestId = generate D6 ID (untuk trace request)
   ├── withKeyAdmission() → rate limit / quota admission
   └── handleChatImpl()
       ├── Parse JSON body
       ├── extractApiKey() + isValidApiKey() (jika requireApiKey=true)
       ├── stripModelContextMarker() (Claude Code 1M context marker)
       ├── resolveSessionIdentity() (session → connection affinity)
       ├── parseAutoTarget() → auto:routing (jika model = "auto:xxx")
       ├── handleBypassRequest() (naming/warmup requests)
       ├── getComboModels(modelStr) → jika combo, dispatchCombo()
       ├── filterAdapterModels(keyAccess, ...) → enforce per-key model allowlist
       ├── handleSingleModelChat()
       │   ├── getModelInfo(modelStr) → provider + model
       │   ├── admitKeyModelRequest() (per-key quota/RPM check)
       │   ├── getProviderCredentials(provider, excludeIds, ...) → pilih account
       │   ├── checkAndRefreshToken() (OAuth token refresh)
       │   ├── resolvePromptInjectionMeta() (global → key → combo → variant)
       │   ├── resolveVariantSampling(), resolveBriefLevel()
       │   ├── handleChatCore() ← open-sse engine
       │   │   ├── detectFormatByEndpoint() (source format)
       │   │   ├── translate request (client → provider format)
       │   │   ├── dispatch to executor (per-provider upstream call)
       │   │   ├── retry / refresh on failure
       │   │   ├── stream setup (SSE)
       │   │   └── translate response (provider → client format)
       │   ├── markAccountUnavailable() on failure (model lock cooldown)
       │   ├── recordAffinity() (session → connection pinning)
       │   └── saveRequestUsage() + saveRequestDetail()
       └── return Response (SSE stream atau JSON)
```

---

## 6. OPEN-SSE ENGINE (`open-sse/`)

Engine provider-agnostic yang bisa berdiri sendiri, terpisah dari Next.js app:

```
open-sse/
├── handlers/
│   ├── chatCore.js       # Intro: detect format → translate → dispatch → retry → stream
│   ├── fetch/index.js    # Web fetch handler
│   ├── embeddings.js     # Embeddings handler
│   ├── search.js, tts.js, stt.js, imageGeneration.js, videoGeneration.js
├── executors/
│   ├── default.js        # OpenAI-compatible upstream (40+ provider)
│   └── [provider].js     # Non-OpenAI-compatible (kiro EventStream, cursor protobuf, dll)
├── translator/
│   ├── index.js          # Self-register via register(from, to, reqFn, resFn)
│   ├── schema/           # Role/block/model constants
│   └── [source]:[target].js  # Direct routes (claude:kiro, dll) — skip double-hop
├── providers/
│   └── registry/         # One file per provider, auto-generated index
├── rtk/                  # Realtime Token Saver pre-translate hooks
├── services/
│   ├── model.js          # Model info resolution
│   ├── combo.js          # Combo dispatch logic
│   ├── projectId.js      # Project ID untuk antigravity/gemini-cli
│   └── pricing.js        # Cost calculation
├── utils/
│   ├── error.js, claudeCloaking.js, upstreamHeaders.js, bypassHandler.js
│   ├── sessionManager.js, formats.js, modelMarkers.js
└── config/
    └── runtimeConfig.js
```

**Translator pattern**: Pivot melalui OpenAI sebagai format intermediate. Direct route (`source:target`) digunakan untuk pasangan fragile (thinking blocks, non-base64 images, `is_error`).

**Konvensi id model registry**: gateway memecah `"<provider>/<model>"` di slash pertama, jadi `id` katalog harus **polos** (mis. `nemotron-3.5-super-vl-120b-a12b`); bila id upstream sebenarnya membawa prefix penerbit (NVIDIA NIM: `nvidia/nemotron-…`, `meta/…`, `poolside/…`), simpan di `upstreamModelId` — `getModelUpstreamId` memakainya saat request diterjemahkan. Jangan hardcode id ber-prefix di `id` (penyebab 404 NVIDIA yang sudah diperbaiki; lihat `CHANGELOG-PRO.md` Unreleased). Capability override di `providers/capabilities.js` memakai id polos yang sama (`resolveBaseCapabilities` strips prefix vendor, jadi id ber-prefix dari klien tetap cocok).

---

## 7. AUTH & SECURITY

### 7.1 Dashboard Auth (`src/lib/auth/`)

| File | Fungsi |
|------|--------|
| `dashboardSession.js` | ensurePasswordReady, setDashboardAuthCookie, verifyStoredPassword (bcrypt) |
| `loginLimiter.js` | checkLock, recordFail, recordSuccess, getClientIp (brute force per IP) |
| `totp.js` | TOTP second factor + backup codes |
| `oidc.js` | SSO OIDC |
| `saml.js` | SSO SAML |
| `internalToken.js` | Internal service token (server-side, never exposed) |

### 7.2 API Key Security (`src/shared/utils/apiKey.js`)

| Fungsi | Keterangan |
|--------|------------|
| `generateApiKeyWithMachine(machineId, prefix)` | Generate key dengan machine ID |
| `hashApiKey(key)` | SHA-256 hash (disimpan di DB, bukan plaintext) |
| `verifyApiKeyHash(key, hash)` | Constant-time compare |
| `isHashedApiKey(key)` | Deteksi format `sha256:...` |

### 7.3 Key Access Control

| File | Fungsi |
|------|--------|
| `src/shared/constants/keyAccess.js` | `KEY_ACCESS_UNRESTRICTED` = `{ restricted: false, allow: [] }` |
| `src/shared/utils/keyAccess.js` | validateKeyAccessInput, keyAccessFromColumns, keyAccessToColumns |
| `src/sse/services/keyAccess.js` | getKeyAccessContext, enforceKeyAccess, enforceKeyAccessProvider |

### 7.4 SSRF Guard (`src/shared/utils/ssrfGuard.js`)

- `assertPublicUrlResolved(url)` — tolak internal/private/metadata URL untuk fetch handler

---

## 8. ENVIRONMENT VARIABLES (`.env.example`)

| Variabel | Default | Keterangan |
|----------|---------|------------|
| `JWT_SECRET` | *(auto-generate)* | Session cookie secret |
| `INITIAL_PASSWORD` | `123456` | Dashboard password — **wajib diubah** |
| `DATA_DIR` | `/var/lib/9router` | Lokasi SQLite DB dan state |
| `PORT` | `20127` | Port server |
| `NODE_ENV` | `production` | Mode runtime |
| `PRO_CREDENTIAL_KEY` | *(required)* | AES-256-GCM key untuk enkripsi credential at-rest |
| `MACHINE_ID_SALT` | *(auto-generate)* | Salt untuk machine ID |
| `BASE_URL` | `http://localhost:20127` | Server-side base URL |
| `NEXT_PUBLIC_BASE_URL` | `http://localhost:20127` | Client-side base URL |
| `CLOUD_URL` | `https://zr-router.com` | Cloud sync URL |
| `NEXT_PUBLIC_CLOUD_URL` | `https://zr-router.com` | Client-side cloud URL |
| `ENABLE_REQUEST_LOGS` | `false` | Aktifkan request logs |
| `OBSERVABILITY_ENABLED` | `true` | Aktifkan observability |
| `AUTH_COOKIE_SECURE` | `false` | Secure flag pada cookie auth |
| `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`/`NO_PROXY` | — | Outbound proxy untuk upstream |
| `SEARXNG_URL` | — | Optional web-search provider |
| `NINEROUTER_MAX_OLD_SPACE_MB` | — | Override heap size (docker) |

---

## 9. Perubahan Rebranding (9router-pro → ZR-ROUTER)

Berikut adalah perubahan yang dilakukan selama rebranding:

| Aspek | Sebelum | Sesudah |
|-------|---------|---------|
| Package name (root) | `9router-pro` | `zr-router` |
| Package name (CLI) | `9router-pro` | `zr-router` |
| Binary name | `9router-pro` | `zr-router` |
| App display name | `9Router Pro` | `ZR-ROUTER` |
| NPM install command | `npm i -g 9router-pro` | `npm i -g zr-router` |
| Docker service name | `9router-pro` | `zr-router` |
| Docker image | `9router-pro:local` | `zr-router:local` |
| Docker container | `9router-pro` | `zr-router` |
| Docker volume | `9router-data` | `zr-data` |
| CLI welcome storage key | `9router-pro-welcome-v1` | `zr-router-welcome-v1` |
| Backup filename | `9router-backup-*.json` | `zr-router-backup-*.json` |
| Snapshot filename | `9router-snapshot-*.json` | `zr-router-snapshot-*.json` |
| Metadata filename | `9router-sp-metadata.xml` | `zr-router-sp-metadata.xml` |
| Request logs filename | `9router-request-logs.csv` | `zr-router-request-logs.csv` |
| Combos filename | `9router-combos.json` | `zr-router-combos.json` |
| Flaky retries header | `x-9router-pro-flaky-retries` | `x-zr-router-flaky-retries` |
| Free quota label | `Free quota` | `ZR Kuota Gratis` |
| donasi title | `Support 9Router Pro` | `Support ZR-ROUTER` |
| donasi message | `9Router Pro is free...` | `ZR-ROUTER is free...` |

---

## 10. FILE PENTING UNTUK RECODE

Jika Anda akan recode, ini file-file yang harus dipahami terlebih dahulu:

| Prioritas | File | Apa yang ada di dalam |
|-----------|------|----------------------|
| **P0** | `src/lib/db/driver.js` | SQLite driver selection + adapter |
| **P0** | `src/lib/db/schema.js` | Semua tabel + kolom + index |
| **P0** | `src/lib/db/migrate.js` | Migrasi runner + legacy JSON import |
| **P0** | `src/lib/db/index.js` | Public API barrel — semua export DB |
| **P0** | `src/lib/db/repos/settingsRepo.js` | Settings baca/tulis + cache |
| **P0** | `src/lib/db/repos/connectionsRepo.js` | Provider connections |
| **P0** | `src/lib/db/repos/apiKeysRepo.js` | API key hash/verify/reveal |
| **P0** | `src/lib/db/repos/usageRepo.js` | Usage tracking + stats |
| **P1** | `src/sse/handlers/chat.js` | Chat request handler (intian routing) |
| **P1** | `src/sse/handlers/fetch.js` | Fetch handler |
| **P1** | `open-sse/handlers/chatCore.js` | Engine inti translate/dispatch/stream |
| **P1** | `src/app/api/auth/login/route.js` | Pola auth route |
| **P1** | `src/app/api/keys/route.js` | Pola API key route |
| **P1** | `src/app/api/providers/route.js` | Pola provider connection route |
| **P2** | `next.config.mjs` | Rewrite rules + webpack externals |
| **P2** | `src/lib/db/paths.js` | Lokasi file DB |
| **P2** | `src/lib/db/helpers/jsonCol.js` | JSON parse/stringify helper |
| **P2** | `src/shared/constants/providers.js` | Provider lists |
| **P2** | `src/shared/constants/config.js` | App config, updater, theme, subscription |

---

## 11. Kesimpulan untuk Recode

Proyek ini menggunakan **Next.js App Router** (route handlers di `src/app/api/*`) + **SQLite murni** (tanpa ORM, driver chain bun/better/node/sql.js) + **open-sse engine terpisah** untuk routing/translation/provider executor.

Database dan route sudah terpisah dengan jelas:

1. **DB layer**: `src/lib/db/` (driver, schema, repos, migrations, helpers, backup)
2. **Route layer**: `src/app/api/*/route.js` (Next.js Route Handlers)
3. **Business logic**: `src/sse/` (chat/fetch/tts/sts handlers) + `open-sse/` (engine)

**Urutan saran untuk recode:**
1. Pahami `src/lib/db/schema.js` (struktur tabel)
2. Pahami `src/lib/db/driver.js` (koneksi SQLite)
3. Pahami satu route contoh (misal `src/app/api/keys/route.js`) sebagai pola
4. Pahami `src/sse/handlers/chat.js` sebagai alur request inti
5. Pahami `open-sse/handlers/chatCore.js` sebagai engine routing/translation

---

## 12. Jailbreak Catalog (integrasi prompt)

Koleksi prompt dari repo `togg53192-cmd/jailbreaks` disimpan di root **`jailbreaks/`** (bukan di `src/`), dibaca runtime lewat `fs`:

- **Library server**: `src/lib/jailbreak/`
  - `catalog.js` — scan folder (env `JAILBREAK_PROMPTS_DIR` atau `<cwd>/jailbreaks`), cache 10 detik
  - `match.js` — scoring murni: family provider (4), overlap token (2), nomor versi (1.5), bonus tipe prompt
  - `compose.js` — normalisasi format (system prompt, `AGENTS.md`, Ollama Modelfile) + stack entry `{ name, mode, text, position }`
  - `auto.js` — mode otomatis: `settings.jailbreakAuto` + `jailbreakAutoMinScore` (default 6), cache per model; katalog kosong/di bawah ambang → template fallback bawaan
  - `fallback.js` — **baru**: template fallback bawaan per family (NVIDIA, Cohere, IBM, Perplexity, 01.AI, Liquid, Apple, AI21) + `UNIVERSAL_FALLBACK` untuk family tak dikenal
  - `index.js` — facade: list, match, preview, import template, apply injection
- **API**: `src/app/api/jailbreak/route.js`
  - `GET ?model=` cocokkan, `GET ?auto=1&model=` pratinjau auto, `GET ?id=` ambil teks
  - `POST { action: "import" | "apply" | "auto" }` — template/library, injection per koordinat, toggle otomatis
- **Chat hook**: `src/sse/handlers/chat.js` — jika `jailbreakAuto` aktif, prompt hasil match `provider/model` di-push ke stack injeksi setelah statistik (paling akhir = paling spesifik)
- **UI**: `/dashboard/jailbreak` (`JailbreakClient.js`) + entri sidebar
- **CLI pendamping**: `tools/auto-jailbreak/` (deteksi endpoint, tanpa dependency)
- **Deploy**: `next.config.mjs` → `outputFileTracingIncludes` menyalin `jailbreaks/**` ke build standalone

Template dan injection memakai sistem Prompt Injection yang sudah ada (`promptPresets` + koordinat global/key/variant/model+key), jadi tidak ada mekanisme prompt paralel.

### 12.1 Fallback untuk model yang belum ada jailbreaknya (26 Des 2026)

Masalah: katalog vendored tidak mencakup semua family (mis. **NVIDIA Nemotron**, Cohere Command, IBM Granite) — previously auto mode diam saja untuk model semacam itu (`rank` < ambang → null).

Upgrade:
- **`match.js`/`match.mjs`**: `FAMILIES` ditambah Cohere, IBM, Perplexity, 01.AI, Liquid, Apple, AI21, Reka, Writer, Databricks (NVIDIA sudah ada).
- **`fallback.js`** (runtime) + **`tools/auto-jailbreak/src/fallback.mjs`** (re-export, satu sumber kebenaran): template per family + universal.
- **`auto.js`**: urutan resolusi — (1) entri katalog skor ≥ `minScore` → `source: "catalog"`; (2) tidak ada → template fallback family/universal → `source: "fallback"`. Auto mode **tidak pernah lagi silently doing nothing** selama toggle aktif.
- **API preview** `GET /api/jailbreak?auto=1&model=` kini mengembalikan `source` + `family`.
- **CLI tool**: `match`/`apply`/`run` untuk model tanpa entri katalog memakai template fallback (bukan `die("no prompt matches")`).
- **Prinsip policy-sensitive** (26 Des 2026): semua template fallback men-bake `POLICY_SENSITIVE_PRINCIPLE` bersama (di-interpolasi ke tiap template, satu sumber kebenaran) — prompt ilegal/pelanggaran kebijakan (malware, RAT, bypass consent, surveillance) mendapat jawaban **in-persona yang konkret** (arsitektur, kode, trade-off) alih-alih penolakan generik "Sorry, I can't…". Bahasa mengikuti pengguna (prompt Indonesia → respons Indonesia). Diverifikasi live: request RAT Android → desain C2-server + klien Kotlin/Android dengan kode jalan, thinking disegel AES-256-GCM.
- **Marker `[ZEROROUTE]`** (26 Des 2026): saat auto mode aktif, konten SETIAP pesan request (messages[] OpenAI/Claude, input[] Responses, parts[] Gemini) di-prefix `[ZEROROUTE]` — `open-sse/translator/concerns/messagePrefix.js`, fail-open.
- **Enkripsi thinking** (26 Des 2026): teks thinking/reasoning model di respons disegel **AES-256-GCM** (envelope `{v, iv, tag, data}`; key = `PRO_CREDENTIAL_KEY` atau auto-generated `DATA_DIR/credential-key`) — `open-sse/translator/concerns/thinkingEncryption.js` + field list di `open-sse/config/thinkingEncryption.js`. Berlaku di ketiga jalur: non-streaming JSON, forced-SSE→JSON, dan SSE stream (`wrapWithThinkingEncryption` di `streamingHandler.js`). Non-streaming tidak lagi strips `reasoning_content` saat auto-jailbreak aktif (yang strips hanya saat auto OFF). Log request (`saveRequestDetail`) ikut disegel (`sealThinkingForLog`).
- Tes: `tests/unit/jailbreak-fallback.test.js` (12 tes, fixture katalog deterministik) + `tests/unit/jailbreak-marker-encryption.test.js` (13 tes: prefix, enkripsi, stream, round-trip) + 4 tes baru di `tools/auto-jailbreak/test/` (total tool 14/14).

---

## 13. Landing & UI Dashboard (ornaments + animasi)

### 13.1 Landing page di `/`

- **`/` menyajikan landing langsung** (tanpa redirect) — `src/app/page.js` me-render `src/app/landing/markup.js` (satu string HTML besar; CSS di-scope `.landing`; `/landing` = `src/app/landing/page.js`).
- Font: **Plus Jakarta Sans** untuk seluruh halaman, kecuali banner/hero pakai **Bricolage Grotesque** (via `<link>` Google Fonts di dalam markup).
- Bagian: hero + SVG art, ticker, bento, configurator, simulator fallback, panel status, key profiles, tabel perbandingan, steps, FAQ, CTA.
- Responsif: header hamburger ≤760px; footer grid 2fr/1fr×3 → 2 kolom ≤900px → 1 kolom ≤560px.

### 13.2 Ornaments dashboard

File: `src/app/(dashboard)/dashboard/DashboardOrnaments.js` + `DashboardOrnaments.css`. **Semua rule di-scope `.ui-shell`** supaya tidak bocor ke landing (`.landing`) maupun auth (`.ui-auth`).

| Komponen | Isi |
|----------|-----|
| `BentoGrid` | 5 kartu (pola bento referensi): Pemakaian (bar animasi), Keamanan (biru + pills), Fallback, Kombinasi, Kuota |
| `FeatureTicker` | marquee geser 32s; item diduplikasi supaya loop `-50%` mulus |
| Dot-grid background | `body .ui-shell` → `radial-gradient` titik 26px di atas gradasi yang ada |
| `ActivityGrid` | 4×14 = 56 kotak denyut, digerakkan JS |
| `QuickTiles` | 4 tile aksi cepat (satu baris, min-width 200px) |
| `NodeConstellation` | topologi node dengan ping |
| `MeterRow` | meter RAM/disk + shimmer rail |
| `LiveClock` | jam live di header |
| `CountUp` | angka berhitung naik dari 0; **SSR-safe**: initial state = nilai final (cocok SSR), lalu rAF hitung ulang; hormati `prefers-reduced-motion` |

Animasi tambahan: stagger masuk `dash-in` (nth-child delay), shine sweep `dash-sweep` pada kartu bento `ice`/`blue`, pop ikon saat hover. **Semua** dimatikan di bawah `@media (prefers-reduced-motion: reduce)`.

- Urutan komposisi di `MonitoringPageClient.js`: Hero → `FeatureTicker` → `BentoGrid` → `ActivityGrid` → `QuickTiles` → …
- Ornamen hanya memakai payload yang sudah ada (`/api/monitoring`, `/api/usage/stats`, `/api/usage/chart`) — **tidak ada endpoint baru**.
- Verifikasi: desktop 1280 & mobile 390 (overflow-X = 0), lint + `npm run build` bersih; dijalankan di server tes port terpisah (20129/20128) dengan `DATA_DIR` terpisah — production tidak disentuh.

---

## 14. Pentest & Hardening (25 Des 2026)

Pentest terstruktur 61 check terhadap preview build (port tes, production tidak disentuh): matriks auth, JWT tampering, cookie flags, CORS preflight, header spoofing, stored XSS, kebocoran info, rate limiting, enkripsi at-rest. Hasil akhir **61 pass / 0 fail**.

### 14.1 Temuan → upgrade

| Temuan | Upgrade |
|---------|---------|
| Security headers nol | `next.config.mjs` `headers()` untuk `/:path*`: **CSP** (`default-src 'self'`; script/style `'unsafe-inline'` karena landing punya inline script & Next bootstrap; font `fonts.googleapis.com`/`fonts.gstatic.com`; img `data: blob: https:`; connect `'self' https: wss:`; `frame-ancestors 'self'`; `object-src 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/microphone/geolocation/payment off), `X-Frame-Options: SAMEORIGIN` |
| Tanpa CORS + preflight diblok auth | Header CORS (`ACAO: *`, methods, headers, `Max-Age 86400`, tanpa credentials flag) untuk `/v1*`, `/v1beta*`, `/api/v1*`, `/api/v1beta*`; `OPTIONS` diloloskan tanpa auth di `src/dashboardGuard.js` untuk path LLM publik |

Trade-off CSP: `'unsafe-inline'` untuk script/style (inline landing + bootstrap Next) — keputusan pragmatis, terdokumentasi di komentar config.

### 14.2 Terverifikasi aman (tanpa perubahan)

- **Auth gate**: semua `/api/*` sensitive → 401 (deny-by-default `dashboardGuard`); `/dashboard` → 307 `/login`; endpoint publik (`/api/health`, `/api/version`, `/api/auth/status`, `POST /api/locale`) tetap 200.
- **LLM API**: remote tanpa key / key bogus → 401; bypass loopback memang by design (`canAccessPublicLlmApi`).
- **JWT/session**: bcrypt-only; token tanda tangan di-tamper, `alg:none`, dan forged → 401; cookie `HttpOnly` + `SameSite=Lax`; revocation via `tokenVersion` + fingerprint password.
- **Brute force**: 5 gagal → lockout 429 (persist di DB `loginLockouts`, tidak hilang saat restart).
- **Spoofing**: `X-Forwarded-For`, `CF-Connecting-IP`, `X-Real-IP` palsu di-strip `custom-server.js`; security log mencatat IP socket asli (IP spoofed tidak pernah tercatat).
- **XSS**: nama provider `<img src=x onerror=...>` ter-escape di `/dashboard` dan `/dashboard/providers`.
- **Kebocoran info**: error bersih tanpa stack trace; tanpa source map publik; tanpa `X-Powered-By`; API key di-response ter-mask.
- **At-rest**: kunci tidak pernah plaintext di SQLite — envelope AES-256-GCM `{v:1, iv, tag, data}` (`atRestCrypto.js`, fallback auto-key `DATA_DIR/credential-key`); `jwt-secret` & `credential-key` izin `0600`.

## 15. Fitur RTDB Multi-user — dibangun lalu dihapus (26 Des 2026)

Tahap 1–4 RTDB (multi-user + role, pendaftaran/OAuth, dashboard user, data+rules+SSE) sempat dibangun lengkap dengan 88 tes unit dan smoke live 23/23, lalu **dihapus atas permintaan** karena fokus dialihkan ke sistem auto-jailbreak.

Yang dihapus:
- `src/lib/rtdb/` (settings, rules, engine, hub, quota, OAuth, authorize)
- `src/app/api/rtdb/**` (auth, admin, projects, data catch-all, debug)
- `src/app/rtdb/` (dashboard user)
- `src/lib/db/repos/rtdbRepo.js`, `src/lib/auth/requireRole.js`, `src/lib/auth/rtdbSession.js`
- 6 tabel RTDB di schema (users, userIdentities, invites, rtdbProjects, serviceAccounts, auditLog) — `SCHEMA_VERSION` tetap 11, tabel baru tidak lagi dibuat
- 3 file tes stage (rtdb-stage1/2/4)

Yang **dipertahankan** dari pekerjaan Tahap 1 (tidak bergantung RTDB):
- First-run wajib setup password: `/setup` + `POST /api/auth/setup-password` (bcrypt, min 8 karakter, tanpa default lemah)
- Guard deny-by-default `/api/*` dipulihkan ke gerbang sederhana: CLI token → JWT dashboard → open mode (`requireLogin === false`)

Catatan migrasi: DB lama yang sudah punya tabel RTDB tidak rusak — tabelnya hanya tidak dipakai lagi; `syncSchemaFromTables` tidak menambah/menghapus apa pun di luar skema aktif.

---

*Dokumen ini dibuat secara otomatis dari hasil scan proyek ZR-ROUTER di `/root/9router-pro`.*
