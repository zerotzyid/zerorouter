import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const projectRoot = dirname(fileURLToPath(import.meta.url));
// CLI bundling needs workspace root so tracing includes hoisted node_modules (slim ~50MB).
// Docker / default uses projectRoot so server.js lands at /app/server.js (not nested).
const tracingRoot = process.env.NEXT_TRACING_ROOT_MODE === "workspace"
  ? join(projectRoot, "..")
  : projectRoot;
const proxyClientMaxBodySize = process.env.NINEROUTER_PROXY_CLIENT_MAX_BODY_SIZE || "128mb";

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  output: "standalone",
  // `open` must stay external. It derives its own directory from `import.meta.url`, and
  // webpack replaces that with the absolute path of the BUILD machine as a string literal.
  // A release built on macOS therefore ships `file:///Users/.../open/index.js`, which
  // `fileURLToPath` rejects on Windows ("File URL path must be absolute" — no drive
  // letter). That throw happens at module scope, so every consumer of `open` dies on
  // import — including xAI/Grok token refresh, which loads the OAuth service that imports
  // it. Keeping it external preserves the real `import.meta.url` at runtime.
  // @aws-sdk/credential-providers must stay external for the same class of reason: it reads
  // ~/.aws/config and the SSO token cache from disk at runtime and resolves its credential
  // plugins by dynamic require, neither of which survives bundling.
  // wreq-js resolves its rust native binding by relative require paths from its own
  // package dir — bundling breaks those paths ("Failed to load native module").
  serverExternalPackages: ["better-sqlite3", "sql.js", "node:sqlite", "bun:sqlite", "open", "@aws-sdk/credential-providers", "wreq-js"],
  turbopack: {
    root: tracingRoot
  },
  outputFileTracingRoot: tracingRoot,
  poweredByHeader: false,
  compress: true,
  async headers() {
    // Public icons/logos are versioned by filename in practice; long cache
    // keeps repeat dashboard loads off the network on slow phones.
    const cache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
    // Baseline security headers on every route (pentest 2026-12-25).
    // CSP keeps 'unsafe-inline' for scripts/styles because the landing page
    // ships inline <script>/<style> and Next injects inline bootstrap scripts;
    // everything else is locked to same-origin + Google Fonts + HTTPS images.
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      {
        key: "Content-Security-Policy",
        value:
          "default-src 'self'; " +
          "script-src 'self' 'unsafe-inline'; " +
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
          "font-src 'self' https://fonts.gstatic.com data:; " +
          "img-src 'self' data: blob: https:; " +
          "connect-src 'self' https: wss:; " +
          "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
      },
    ];
    // CORS for the public OpenAI-compatible LLM API so browser clients can
    // call it cross-origin. Wildcard origin (keys travel in headers, not
    // cookies) — no credentials flag, so no credentialed-CORS exposure.
    const cors = [
      { key: "Access-Control-Allow-Origin", value: "*" },
      { key: "Access-Control-Allow-Methods", value: "GET, POST, PUT, PATCH, DELETE, OPTIONS" },
      { key: "Access-Control-Allow-Headers", value: "authorization, x-api-key, x-goog-api-key, content-type, accept, origin" },
      { key: "Access-Control-Max-Age", value: "86400" },
    ];
    return [
      { source: "/:path*", headers: security },
      { source: "/v1/:path*", headers: cors },
      { source: "/v1", headers: cors },
      { source: "/v1beta/:path*", headers: cors },
      { source: "/v1beta", headers: cors },
      { source: "/api/v1/:path*", headers: cors },
      { source: "/api/v1beta/:path*", headers: cors },
      { source: "/providers/:path*", headers: cache },
      { source: "/icons/:path*", headers: cache },
      { source: "/:file(logo.*|favicon.*|kryzen.*|banner.*)", headers: cache },
    ];
  },
  // Cap the in-memory ISR/fetch cache (Next default 50MB) — Docker users on
  // small VPSes reported 2-3GB RSS; every retained MB counts there.
  cacheMaxMemorySize: 32 * 1024 * 1024,
  outputFileTracingExcludes: {
    // images.unoptimized below: sharp/@img (~19.6MB) never runs at runtime.
    "*": ["./gitbook/**/*", "./node_modules/@img/**/*", "./node_modules/sharp/**/*"]
  },
  // The jailbreak catalog is read from disk at runtime (fs scan), so it is
  // invisible to webpack's dependency graph. Trace it into the standalone
  // build for the API route and every route that runs the chat pipeline
  // (auto mode resolves a catalog prompt per request).
  outputFileTracingIncludes: {
    "/api/jailbreak": ["./jailbreaks/**/*"],
    "/api/v1/chat/completions": ["./jailbreaks/**/*"],
    "/api/v1/responses": ["./jailbreaks/**/*"],
    "/api/v1/responses/compact": ["./jailbreaks/**/*"],
    "/api/v1/messages": ["./jailbreaks/**/*"],
    "/api/v1/api/chat": ["./jailbreaks/**/*"],
    "/api/v1beta/models/[...path]": ["./jailbreaks/**/*"]
  },
  images: {
    unoptimized: true
  },
  env: {},
  experimental: {
    // #1529/#1572: LLM clients can send long context or base64 image payloads through /v1 rewrites.
    proxyClientMaxBodySize,
    // Cache fetch responses across HMR refreshes for faster dev reloads.
    serverComponentsHmrCache: true,
    // Tree-shake heavy barrel imports to cut compile + bundle size
    optimizePackageImports: ["@xyflow/react", "@dnd-kit/core", "@dnd-kit/sortable", "recharts", "marked"],
  },
  webpack: (config, { isServer }) => {
    // Ignore fs/path modules in browser bundle
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
      };
    }
    // Exclude non-source dirs from watcher to reduce inotify load
    config.watchOptions = {
      ...config.watchOptions,
      aggregateTimeout: 300,
      ignored: /[\\/](node_modules|\.git|logs|\.next|\.next-cli-build|gitbook|cli|open-sse\.old|tests|docs)[\\/]/,
    };
    return config;
  },
  async rewrites() {
    return [
      {
        source: "/v1/v1/:path*",
        destination: "/api/v1/:path*"
      },
      {
        source: "/v1/v1",
        destination: "/api/v1"
      },
      {
        source: "/codex/:path*",
        destination: "/api/v1/responses"
      },
      {
        source: "/responses",
        destination: "/api/v1/responses"
      },
      {
        source: "/systemone",
        destination: "/api/v1/systemone"
      },
      {
        source: "/v1beta/:path*",
        destination: "/api/v1beta/:path*"
      },
      {
        source: "/v1beta",
        destination: "/api/v1beta"
      },
      {
        source: "/v1/:path*",
        destination: "/api/v1/:path*"
      },
      {
        source: "/v1",
        destination: "/api/v1"
      }
    ];
  }
};

export default nextConfig;
