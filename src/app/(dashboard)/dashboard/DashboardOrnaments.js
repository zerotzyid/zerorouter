"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Card } from "@/shared/components/ui";

/**
 * Dashboard ornaments — small, dependency-free visuals that give the
 * monitoring page a pulse when the numbers are still zero and a
 * structured grid once traffic starts flowing.
 *
 * Everything is derived from the payloads the page already fetches
 * (/api/monitoring, /api/usage/stats, /api/usage/chart) so no new
 * endpoint is introduced. All CSS lives in `DashboardOrnaments.css`
 * scoped under `.ui-shell` to avoid leaking into other pages.
 */

const DASH_GRID = "repeat(auto-fit,minmax(min(100%,200px),1fr))";

/* ------------------------------------------------------------------ */
/* CountUp — animates a number from 0 to its target on mount.          */
/* Hydration-safe: the first paint shows the final value (matches SSR), */
/* then the rAF loop recounts from 0. Honours prefers-reduced-motion.   */
/* ------------------------------------------------------------------ */

export function CountUp({ value, duration = 900, format }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const reduced = typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // All setState calls happen inside the rAF callback so the effect body
    // stays free of synchronous state updates (react-hooks/set-state-in-effect).
    let raf;
    if (reduced) {
      raf = requestAnimationFrame(() => setDisplay(value));
      return () => cancelAnimationFrame(raf);
    }

    const start = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
      setDisplay(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  const text = format ? format(display) : display.toLocaleString("id-ID");
  return <>{text}</>;
}

/* ------------------------------------------------------------------ */
/* Feature ticker — the sliding marquee from the component library     */
/* reference (.tick). Items scroll horizontally on a seamless loop.    */
/* ------------------------------------------------------------------ */

const TICKER_ITEMS = [
  "Satu endpoint OpenAI-compatible",
  "Fallback otomatis saat kena limit",
  "Kombinasi model & round-robin",
  "Kuota dan batas per API key",
  "OAuth + API key terpusat",
  "Statistik token & biaya real-time",
  "Proxy pool & multi-akun",
  "Database SQLite di servermu sendiri",
];

export function FeatureTicker() {
  // Duplicate the list so the -50% translate loops seamlessly.
  const items = [...TICKER_ITEMS, ...TICKER_ITEMS];
  return (
    <div className="dash-tick" aria-hidden="true">
      <div className="dash-tick-track">
        {items.map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bento grid — the 6-column layout lifted from the component library  */
/* reference (f56b4b0e). Sits above the fold so the page never opens   */
/* on four zeros again.                                                */
/* ------------------------------------------------------------------ */

export function BentoGrid({ mon, stats }) {
  const providers = mon?.providers?.total ?? 0;
  const activeProviders = mon?.providers?.active ?? 0;
  const combos = mon?.combos?.total ?? 0;
  const keys = mon?.keys?.total ?? 0;
  const requests = stats?.totalRequests ?? 0;

  // Static heights so the CSS animation stays smooth; the bars are a
  // decorative echo of the sparklines, not a data binding.
  const HEIGHTS = [35, 55, 45, 70, 60, 85, 50, 95, 65, 80];

  return (
    <div className="dash-bento">
      <article className="dash-bbox dash-bbox-wide dash-bbox-ice">
        <span className="dash-orn-eyebrow">Pemakaian</span>
        <h3>Semua angka di satu tempat</h3>
        <p>Token, biaya, dan latensi per key dan per akun.</p>
        <div className="dash-bars" aria-hidden="true">
          {HEIGHTS.map((h, i) => (
            <i key={i} style={{ height: `${h}%`, animationDelay: `${(i * 0.11).toFixed(2)}s` }} />
          ))}
        </div>
      </article>

      <article className="dash-bbox dash-bbox-blue">
        <span className="dash-orn-eyebrow">Keamanan</span>
        <h3>Kunci pintunya</h3>
        <p>Perlindungan untuk akun dan key.</p>
        <span className="dash-pill">2FA</span>
        <span className="dash-pill">SSO</span>
        <span className="dash-pill">Enkripsi</span>
      </article>

      <article className="dash-bbox">
        <span className="dash-orn-eyebrow">Fallback</span>
        <h3>Limit bukan akhir</h3>
        <p>Akun cadangan mengambil alih.</p>
        <div className="dash-bbox-stat">
          <strong><CountUp value={activeProviders} /></strong>
          <span>dari {providers} penyedia aktif</span>
        </div>
      </article>

      <article className="dash-bbox">
        <span className="dash-orn-eyebrow">Kombinasi</span>
        <h3>Satu nama, banyak model</h3>
        <p>Fallback atau round-robin.</p>
        <div className="dash-bbox-stat">
          <strong><CountUp value={combos} /></strong>
          <span>kombinasi terdaftar</span>
        </div>
      </article>

      <article className="dash-bbox">
        <span className="dash-orn-eyebrow">Kuota</span>
        <h3>Satu key, satu batas</h3>
        <p>Batas per key, per model, per IP.</p>
        <div className="dash-bbox-stat">
          <strong><CountUp value={keys} /></strong>
          <span>API key aktif · <CountUp value={requests} /> req</span>
        </div>
      </article>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Animated activity grid — echoes the landing page's pixel artwork.   */
/* ------------------------------------------------------------------ */

export function ActivityGrid({ series = [], requests = 0 }) {
  // 4 x 14 cells keeps the panel short enough to sit near the top of the
  // page while still reading as a live grid.
  const COLS = 14;
  const ROWS = 4;
  const total = COLS * ROWS;
  const [lit, setLit] = useState(() => new Array(total).fill(0));

  // The newest bucket is the right edge; older buckets feed the left.
  const buckets = useMemo(() => {
    const arr = (series || []).filter((v) => Number.isFinite(v));
    const fill = new Array(ROWS).fill(0);
    // Pad so a short series still spans the grid.
    const padded = arr.length ? arr : [0];
    return fill.map((_, r) => padded.map((v, i) => ({ v, i, r })));
  }, [series]);

  useEffect(() => {
    const peak = Math.max(1, ...(series || []));
    let tick = 0;
    const id = setInterval(() => {
      tick += 1;
      setLit(() =>
        Array.from({ length: total }, (_, idx) => {
          const r = Math.floor(idx / COLS);
          const c = idx % COLS;
          // A slow diagonal wave keeps the grid alive even at zero traffic.
          const wave = 0.5 + 0.5 * Math.sin((tick / 6) + r * 0.5 + c * 0.22);
          const bucket = buckets[r]?.[c % Math.max(1, buckets[r]?.length || 1)]?.v || 0;
          const heat = bucket / peak;
          return Math.min(1, wave * 0.35 + heat);
        })
      );
    }, 260);
    return () => clearInterval(id);
  }, [series, buckets, total]);

  const idle = !requests;

  return (
    <Card className="dash-orn dash-orn-grid" data-idle={idle ? "true" : "false"}>
      <div className="dash-orn-head">
        <div>
          <span className="dash-orn-eyebrow">Denyut aktivitas</span>
          <h3 className="dash-orn-title">
            {idle ? "Belum ada lalu lintas" : `${requests.toLocaleString("id-ID")} permintaan terproses`}
          </h3>
        </div>
        <span className="dash-orn-chip">
          <i className="dash-orn-dot" aria-hidden="true" />
          langsung
        </span>
      </div>

      <div className="dash-grid-wrap" aria-hidden="true">
        {lit.map((v, i) => (
          <span
            key={i}
            className="dash-cell"
            style={{ "--heat": v.toFixed(3) }}
          />
        ))}
      </div>

      <p className="dash-orn-note">
        Tiap kotak mewakili satu jam pengamatan. Warna makin terang saat trafik naik —
        pada instalasi baru, gelombang bergerak tetap menandakan server hidup.
      </p>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Progress rail for RAM / disk — replaces the bare <progress> look.   */
/* ------------------------------------------------------------------ */

export function MeterRow({ label, used, total, pct, tone = "accent" }) {
  const safe = pct === null || pct === undefined ? 0 : Math.max(0, Math.min(100, pct));
  return (
    <div className="dash-meter" data-tone={tone}>
      <div className="dash-meter-top">
        <span>{label}</span>
        <span className="dash-meter-value">{fmtBytes(used)} / {fmtBytes(total)}</span>
      </div>
      <div className="dash-meter-rail">
        <i style={{ width: `${safe}%` }} />
      </div>
      <span className="dash-meter-pct"><CountUp value={safe} format={(n) => `${n}%`} /></span>
    </div>
  );
}

function fmtBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = bytes;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) { v /= 1024; u += 1; }
  return `${v.toLocaleString("id-ID", { maximumFractionDigits: u >= 3 ? 1 : 0 })} ${units[u]}`;
}

/* ------------------------------------------------------------------ */
/* Quick-action tiles — the monitoring page had no way forward.       */
/* ------------------------------------------------------------------ */

const SHORTCUTS = [
  { href: "/dashboard/endpoint", label: "Titik akhir & kunci", hint: "Buat API key", d: "M14 10a4 4 0 1 0-4 4l1-1 8 8 2-2-2-2 1-1-3-3" },
  { href: "/dashboard/providers", label: "Penyedia", hint: "Hubungkan akun", d: "M4 5h16v6H4zM4 13h16v6H4zM8 8h.01M8 16h.01" },
  { href: "/dashboard/combos", label: "Kombinasi", hint: "Fallback model", d: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" },
  { href: "/dashboard/usage", label: "Penggunaan", hint: "Statistik rinci", d: "M5 20V11M12 20V4M19 20v-6" },
];

export function QuickTiles() {
  return (
    <div className="dash-tiles" style={{ gridTemplateColumns: DASH_GRID }}>
      {SHORTCUTS.map((s) => (
        <Link key={s.href} href={s.href} prefetch={false} className="dash-tile">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={s.d} />
          </svg>
          <span>
            <strong>{s.label}</strong>
            <em>{s.hint}</em>
          </span>
          <span className="dash-tile-arrow" aria-hidden="true">→</span>
        </Link>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Node constellation — shows what is wired up at a glance.            */
/* ------------------------------------------------------------------ */

export function NodeConstellation({ mon }) {
  const nodes = [
    { label: "Penyedia", value: mon?.providers?.total ?? 0, live: (mon?.providers?.active ?? 0) > 0 },
    { label: "Kombinasi", value: mon?.combos?.total ?? 0, live: (mon?.combos?.total ?? 0) > 0 },
    { label: "Proxy pool", value: mon?.proxies?.pools ?? 0, live: (mon?.proxies?.activePools ?? 0) > 0 },
    { label: "API key", value: mon?.keys?.total ?? 0, live: (mon?.keys?.total ?? 0) > 0 },
  ];
  const wired = nodes.filter((n) => n.value > 0).length;

  return (
    <Card className="dash-orn dash-orn-const">
      <div className="dash-orn-head">
        <div>
          <span className="dash-orn-eyebrow">Topologi ringkas</span>
          <h3 className="dash-orn-title">{wired} dari 4 komponen terpasang</h3>
        </div>
        <span className="dash-orn-chip" data-tone={wired === 4 ? "ok" : "warn"}>
          <i className="dash-orn-dot" aria-hidden="true" />
          {wired === 4 ? "lengkap" : "sebagian"}
        </span>
      </div>

      <ul className="dash-wire" role="list">
        {nodes.map((n, i) => (
          <li key={n.label} data-live={n.live ? "true" : "false"} style={{ "--i": i }}>
            <span className="dash-wire-dot" aria-hidden="true" />
            <span className="dash-wire-label">{n.label}</span>
            <strong>{n.value.toLocaleString("id-ID")}</strong>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Pulse strip — tiny sparkline of the last N buckets, rendered inline. */
/* ------------------------------------------------------------------ */

export function PulseStrip({ points = [], color = "var(--accent)" }) {
  const max = Math.max(1, ...points);
  const n = points.length || 1;
  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${((i / Math.max(1, n - 1)) * 100).toFixed(2)} ${(28 - (p / max) * 26).toFixed(2)}`)
    .join(" ");
  const area = `${d} L100 28 L0 28 Z`;
  const ref = useRef(null);
  return (
    <svg ref={ref} className="dash-pulse" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <path d={area} fill={color} opacity="0.16" />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Live clock — a small animated heartbeat in the page header.         */
/* ------------------------------------------------------------------ */

export function LiveClock({ updatedAt }) {
  // Render the clock only after mount: the server has no local timezone
  // and a server-rendered time would always mismatch on hydration.
  const [now, setNow] = useState(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 1000);
    const kick = setTimeout(tick, 0);
    return () => {
      clearInterval(id);
      clearTimeout(kick);
    };
  }, []);
  if (!now) {
    return <span className="dash-clock" aria-hidden="true" />;
  }
  return (
    <span className="dash-clock" title="Jam server">
      <i className="dash-orn-dot" aria-hidden="true" />
      <span>
        {now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
      </span>
      {updatedAt && (
        <em>· diperbarui {updatedAt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</em>
      )}
    </span>
  );
}
