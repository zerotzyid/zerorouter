"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Banner,
  Button,
  Card,
  Hero,
  KeyValueList,
  StatCard,
  StateView,
} from "@/shared/components/ui";
import { fmtCost } from "@/app/(dashboard)/dashboard/usage/components/format";
import {
  ActivityGrid,
  BentoGrid,
  FeatureTicker,
  LiveClock,
  MeterRow,
  NodeConstellation,
  QuickTiles,
} from "./DashboardOrnaments";
import "./DashboardOrnaments.css";

const UsageChart = dynamic(() => import("@/app/(dashboard)/dashboard/usage/components/UsageChart"), { ssr: false });
const TopModelsChart = dynamic(() => import("@/app/(dashboard)/dashboard/usage/components/TopModelsChart"), { ssr: false });
const ProviderBarChart = dynamic(() => import("@/app/(dashboard)/dashboard/usage/components/ProviderBarChart"), { ssr: false });

const PERIOD = "7d";

function fmtInt(n) {
  if (!Number.isFinite(n)) return "—";
  return Math.round(n).toLocaleString("id-ID");
}

function fmtUptime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "—";
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d} hari ${h} jam`;
  if (h > 0) return `${h} jam ${m} mnt`;
  return `${m} mnt`;
}

function isOfflineError() {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export default function MonitoringPageClient() {
  const [stats, setStats] = useState(null);
  const [series, setSeries] = useState(null);
  const [mon, setMon] = useState(null);
  const [monError, setMonError] = useState("");
  const [statsError, setStatsError] = useState("");
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState(null);
  const loadSeqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    setLoading(true);
    setMonError("");
    setStatsError("");
    setOffline(isOfflineError());

    const [sRes, cRes, mRes] = await Promise.allSettled([
      fetch(`/api/usage/stats?period=${PERIOD}`),
      fetch(`/api/usage/chart?period=${PERIOD}`),
      fetch("/api/monitoring"),
    ]);

    if (seq !== loadSeqRef.current) return;

    let anyNetworkError = false;

    if (sRes.status === "fulfilled" && sRes.value.ok) {
      try {
        setStats(await sRes.value.json());
      } catch {
        setStatsError("Gagal membaca statistik penggunaan.");
      }
    } else {
      if (sRes.status === "rejected") anyNetworkError = true;
      setStatsError("Gagal memuat statistik penggunaan.");
    }

    if (seq !== loadSeqRef.current) return;

    if (cRes.status === "fulfilled" && cRes.value.ok) {
      try {
        const buckets = await cRes.value.json();
        if (Array.isArray(buckets)) {
          setSeries({
            requests: buckets.map((b) => b.requests || 0),
            tokens: buckets.map((b) => b.tokens || 0),
            cost: buckets.map((b) => b.cost || 0),
            cached: buckets.map((b) => b.cached || 0),
            completion: buckets.map((b) => b.completion || 0),
          });
        }
      } catch { /* keep previous sparkline data */ }
    } else if (cRes.status === "rejected") {
      anyNetworkError = true;
    }

    if (seq !== loadSeqRef.current) return;

    if (mRes.status === "fulfilled" && mRes.value.ok) {
      try {
        setMon(await mRes.value.json());
      } catch {
        setMonError("Gagal membaca data pemantauan.");
      }
    } else {
      if (mRes.status === "rejected") anyNetworkError = true;
      setMonError("Gagal memuat data pemantauan.");
    }

    if (anyNetworkError && isOfflineError()) setOffline(true);
    setUpdatedAt(new Date());
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const interval = setInterval(() => {
      if (typeof document === "undefined" || !document.hidden) load();
    }, 60000);
    const onOffline = () => setOffline(true);
    const onOnline = () => {
      setOffline(false);
      load();
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(interval);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
      loadSeqRef.current += 1;
    };
  }, [load]);

  const sys = mon?.system || null;
  const ramUsed = sys && sys.memTotalBytes ? sys.memTotalBytes - sys.memFreeBytes : null;
  const ramPct = sys && sys.memTotalBytes ? Math.round((ramUsed / sys.memTotalBytes) * 100) : null;
  const diskPct = sys?.disk && sys.disk.totalBytes
    ? Math.round((sys.disk.usedBytes / sys.disk.totalBytes) * 100)
    : null;

  const isFreshInstall = !loading && !!mon
    && (mon.providers?.total || 0) === 0
    && (mon.keys?.total || 0) === 0;

  const hasIssueBanner = mon?.health && (mon.health.db !== "ok" || mon.health.breakersOpen > 0);

  return (
    <div className="flex min-w-0 flex-col gap-5 pb-4">
      <div className="ui-row" style={{ flexWrap: "wrap" }}>
        <div>
          <h1 className="ui-title" style={{ fontSize: 30 }}>Dasbor</h1>
          <p className="ui-muted">
            {updatedAt ? "Pemantauan 7 hari terakhir" : "Pemantauan 7 hari terakhir"}
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <LiveClock updatedAt={updatedAt} />
          <Button variant="primary" onClick={load} disabled={loading}>
            {loading ? "Memuat…" : "Segarkan"}
          </Button>
        </div>
      </div>

      {offline && (
        <StateView
          type="offline"
          actionLabel="Coba lagi"
          onAction={load}
        />
      )}

      {!offline && hasIssueBanner && (
        <Banner>
          {mon.health.db !== "ok"
            ? "Database sedang bermasalah. Periksa koneksi penyimpanan server."
            : `${fmtInt(mon.health.breakersOpen)} circuit breaker penyedia sedang terbuka. Permintaan dialihkan ke akun cadangan.`}
        </Banner>
      )}

      <Hero title="Satu endpoint." accent="Semua model AI.">
        Format OpenAI, dengan akun cadangan otomatis saat terkena batas kuota ZR-ROUTER atau gangguan node.
      </Hero>

      <FeatureTicker />

      <BentoGrid mon={mon} stats={stats} />

      <ActivityGrid series={series?.requests || []} requests={stats?.totalRequests || 0} />

      <QuickTiles />

      {isFreshInstall && (
        <Card
          title="Mulai dalam 1 menit"
          subtitle="Router sudah siap dipakai lewat jalur gratis tanpa API key penyedia."
          badge="Baru"
        >
          <ol className="m-0 flex list-decimal flex-col gap-2 pl-5 text-sm leading-6 text-[var(--muted)]">
            <li>
              <Link href="/dashboard/basic-chat" className="font-semibold text-[var(--accent-soft)] underline">
                Coba chat gratis di Basic Chat
              </Link>{" "}
              — pilih model OpenCode Free lalu kirim pesan pertama.
            </li>
            <li>
              <Link href="/dashboard/endpoint" className="font-semibold text-[var(--accent-soft)] underline">
                Buat API key
              </Link>{" "}
              — contoh request siap salin ada di Titik akhir &amp; kunci.
            </li>
            <li>
              <Link href="/dashboard/providers" className="font-semibold text-[var(--accent-soft)] underline">
                Hubungkan penyedia
              </Link>{" "}
              — bila ingin memakai model berbayar atau akun sendiri.
            </li>
          </ol>
        </Card>
      )}

      {!offline && loading && !stats ? (
        <StateView type="loading" title="Memuat statistik" text="Mengambil ringkasan pemakaian 7 hari terakhir." />
      ) : !offline && statsError && !stats ? (
        <StateView type="error" title="Gagal memuat statistik" text={statsError} actionLabel="Coba lagi" onAction={load} />
      ) : stats ? (
        <>
          {statsError && (
            <div className="ui-alert" role="status">
              {statsError} Menampilkan data terakhir yang berhasil dimuat.
            </div>
          )}
          <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              hot
              label="Total permintaan (7 hari)"
              value={Number.isFinite(stats.totalRequests) ? Math.round(stats.totalRequests) : 0}
              points={series?.requests || []}
              color="var(--accent)"
            />
            <StatCard
              label="Token masukan (7 hari)"
              value={Number.isFinite(stats.totalPromptTokens) ? Math.round(stats.totalPromptTokens) : 0}
              points={series?.tokens || []}
              color="var(--accent-soft)"
            />
            <StatCard
              label="Token cache (7 hari)"
              value={Number.isFinite(stats.totalCachedTokens) ? Math.round(stats.totalCachedTokens) : 0}
              points={series?.cached || []}
              color="var(--cache)"
            />
            <StatCard
              label="Token keluaran (7 hari)"
              value={Number.isFinite(stats.totalCompletionTokens) ? Math.round(stats.totalCompletionTokens) : 0}
              points={series?.completion || []}
              color="var(--ok)"
            />
          </div>
          <Card title="Estimasi biaya (7 hari)" subtitle="Perkiraan pemakaian, bukan tagihan aktual.">
            <div className="ui-value">~{fmtCost(stats.totalCost)}</div>
          </Card>
        </>
      ) : null}

      {monError && !mon ? (
        <StateView type="error" title="Gagal memuat pemantauan" text={monError} actionLabel="Coba lagi" onAction={load} />
      ) : mon ? (
        <>
          <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total penyedia" value={mon.providers?.total ?? 0} color="var(--accent)" />
            <StatCard label="Total proxy" value={mon.proxies?.totalProxies ?? 0} color="var(--cache)" />
            <StatCard label="Total kombinasi" value={mon.combos?.total ?? 0} color="var(--accent-soft)" />
            <StatCard label="Total API key" value={mon.keys?.total ?? 0} color="var(--ok)" />
          </div>

          <NodeConstellation mon={mon} />

          <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-2">
            <Card
              title="Spesifikasi server"
              subtitle={sys ? `${sys.cpuModel || "CPU tidak diketahui"} (${sys.cpuCores ? `${sys.cpuCores} core` : "—"})` : "Data sistem tidak tersedia."}
              badge={sys?.os || undefined}
            >
              {sys ? (
                <>
                  <div className="grid gap-1.5">
                    <MeterRow
                      label="RAM"
                      used={ramUsed}
                      total={sys.memTotalBytes}
                      pct={ramPct}
                      tone={ramPct !== null && ramPct >= 85 ? "warn" : "accent"}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <MeterRow
                      label="Disk /"
                      used={sys.disk?.usedBytes ?? 0}
                      total={sys.disk?.totalBytes ?? 0}
                      pct={diskPct}
                      tone={diskPct !== null && diskPct >= 85 ? "warn" : "accent"}
                    />
                  </div>
                  <KeyValueList
                    items={[
                      ["Host", sys.hostname || "—"],
                      ["Load", sys.load?.map((v) => v.toFixed(2)).join(" / ") || "—"],
                      ["Uptime server", fmtUptime(sys.uptimeSec)],
                      ["Uptime aplikasi", fmtUptime(sys.appUptimeSec)],
                      ["Database", mon.health?.db === "ok" ? "Sehat" : "Bermasalah"],
                      ["Breaker terbuka", fmtInt(mon.health?.breakersOpen ?? 0)],
                    ]}
                  />
                </>
              ) : (
                <p className="ui-muted">Data sistem tidak tersedia.</p>
              )}
            </Card>

            <Card title="Sorotan 7 hari" subtitle="Ringkasan performa penyedia dan API key.">
              <KeyValueList
                items={[
                  [
                    "Penyedia tercepat",
                    mon.fastest
                      ? `${mon.fastest.name} (${fmtInt(mon.fastest.p50Ms)} ms p50)`
                      : "Belum ada data",
                  ],
                  [
                    "Penyedia tersibuk",
                    mon.mostUsed
                      ? `${mon.mostUsed.name} (${fmtInt(mon.mostUsed.requests)} req${mon.mostUsed.sharePct !== null ? `, ${mon.mostUsed.sharePct}%` : ""})`
                      : "Belum ada data",
                  ],
                  [
                    "API key tersibuk",
                    mon.mostUsedKey
                      ? `${mon.mostUsedKey.name} (${fmtInt(mon.mostUsedKey.requests)} req)`
                      : "Belum ada data",
                  ],
                  [
                    "Koneksi terbanyak",
                    mon.mostKeys
                      ? `${mon.mostKeys.name} (${fmtInt(mon.mostKeys.total)} koneksi, ${fmtInt(mon.mostKeys.active)} aktif)`
                      : "Belum ada data",
                  ],
                  [
                    "Pool proxy aktif",
                    `${fmtInt(mon.proxies?.activePools ?? 0)} / ${fmtInt(mon.proxies?.pools ?? 0)} pool`,
                  ],
                  [
                    "Penyedia aktif",
                    `${fmtInt(mon.providers?.active ?? 0)} / ${fmtInt(mon.providers?.total ?? 0)} koneksi`,
                  ],
                ]}
              />
            </Card>
          </div>
        </>
      ) : null}

      <UsageChart period={PERIOD} />
      <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-2">
        {stats?.byModel ? <TopModelsChart byModel={stats.byModel} /> : null}
        {stats?.byProvider ? (
          <ProviderBarChart byProvider={stats.byProvider} providerNames={mon?.providerNames || {}} />
        ) : null}
      </div>
    </div>
  );
}
