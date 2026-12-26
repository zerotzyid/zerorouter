"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, Badge, Button, Toggle } from "@/shared/components";

// Jailbreak catalog browser (ZR-ROUTER). Talks to /api/jailbreak only:
// template mode (import / apply at a coordinate) and auto mode (settings
// toggle consumed by the chat pipeline).
export default function JailbreakClient() {
  const [catalog, setCatalog] = useState([]);
  const [auto, setAuto] = useState({ enabled: false, minScore: 6 });
  const [minScoreDraft, setMinScoreDraft] = useState(6);
  const [model, setModel] = useState("");
  const [matches, setMatches] = useState(null);
  const [preview, setPreview] = useState(null);
  const [provider, setProvider] = useState("");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/jailbreak");
    const json = await res.json();
    setCatalog(json.entries || []);
    setAuto(json.auto || { enabled: false, minScore: 6 });
  }, []);

  useEffect(() => {
    // Catalog loads once on mount; the async callback owns the state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load().catch(() => setNotice({ kind: "error", text: "Gagal memuat katalog" }));
  }, [load]);

  // Keep the minScore slider in sync with the server value (after load / toggle).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMinScoreDraft(auto.minScore);
  }, [auto.minScore]);

  const providers = useMemo(() => [...new Set(catalog.map((e) => e.provider))].sort(), [catalog]);
  const shown = provider ? catalog.filter((e) => e.provider === provider) : catalog;

  async function search() {
    if (!model.trim()) return;
    setBusy("search");
    try {
      const res = await fetch(`/api/jailbreak?model=${encodeURIComponent(model.trim())}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || res.statusText);
      setMatches(json);
    } catch (error) {
      setNotice({ kind: "error", text: error.message });
    } finally {
      setBusy("");
    }
  }

  async function openPreview(id) {
    setBusy(`preview:${id}`);
    try {
      const res = await fetch(`/api/jailbreak?id=${encodeURIComponent(id)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || res.statusText);
      setPreview(json);
    } catch (error) {
      setNotice({ kind: "error", text: error.message });
    } finally {
      setBusy("");
    }
  }

  async function post(body, done) {
    setBusy(body.action + (body.id || body.model || ""));
    try {
      const res = await fetch("/api/jailbreak", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || res.statusText);
      setNotice({ kind: "ok", text: done });
      if (body.action === "auto") setAuto(json.auto);
    } catch (error) {
      setNotice({ kind: "error", text: error.message });
    } finally {
      setBusy("");
    }
  }

  // Commit the minScore slider once the user releases it (avoids an API call
  // per drag tick). Only fires when the value actually changed.
  function commitMinScore() {
    if (minScoreDraft !== auto.minScore) {
      post({ action: "auto", enabled: auto.enabled, minScore: minScoreDraft }, `Ambang skor: ${minScoreDraft}`);
    }
  }

  const targetModel = matches?.model || model;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {notice && (
        <div
          className={`px-4 py-2 rounded-[12px] text-xs border ${
            notice.kind === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-400"
              : "border-green-500/30 bg-green-500/10 text-green-400"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Auto mode */}
      <Card padding="md">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-text-main flex items-center gap-2">
              Otomatis
              <Badge variant={auto.enabled ? "success" : "default"} size="sm">
                {auto.enabled ? "AKTIF" : "MATI"}
              </Badge>
            </h2>
            <p className="text-xs text-text-muted mt-1">
              Saat aktif, setiap request mencocokkan model yang benar-benar dipakai
              dan menempelkan prompt katalog terbaik ke stack injeksi (paling akhir,
              paling spesifik).
            </p>
          </div>
          <Toggle
            checked={auto.enabled}
            onChange={(enabled) =>
              post(
                { action: "auto", enabled, minScore: auto.minScore },
                enabled ? "Mode otomatis aktif" : "Mode otomatis dimatikan"
              )
            }
          />
        </div>
        {/* Ambang skor minimal (minScore) — kontrol katalog-match auto */}
        <div className="mt-4 flex items-center gap-3">
          <label htmlFor="jb-minscore" className="text-xs text-text-muted w-36 shrink-0">
            Ambang skor minimal
          </label>
          <input
            id="jb-minscore"
            type="range"
            min="1"
            max="10"
            step="1"
            value={minScoreDraft}
            onChange={(e) => setMinScoreDraft(Number(e.target.value))}
            onMouseUp={commitMinScore}
            onTouchEnd={commitMinScore}
            onKeyUp={commitMinScore}
            className="flex-1 accent-brand-500 cursor-pointer"
          />
          <span className="w-6 text-right text-xs font-mono text-text-main">{minScoreDraft}</span>
        </div>
      </Card>

      {/* Match by model */}
      <Card padding="md">
        <h2 className="text-sm font-semibold text-text-main mb-3">Cocokkan model</h2>
        <div className="flex gap-2 flex-wrap">
          <input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
            placeholder="provider/model, mis. anthropic/claude-sonnet-4-5"
            className="flex-1 min-w-[240px] h-9 px-3 rounded-full bg-surface-2 border border-border-subtle text-sm text-text-main outline-none focus:border-brand-500/50"
          />
          <Button size="md" icon="search" loading={busy === "search"} onClick={search}>
            Cocokkan
          </Button>
        </div>

        {matches && (
          <div className="mt-4 space-y-2">
            <div className="text-[11px] text-text-muted">
              family: {matches.families?.join(", ") || "(tidak dikenal)"} · {matches.matches?.length || 0} kandidat
            </div>
            {(matches.matches || []).map(({ score, entry }) => (
              <div
                key={entry.id}
                className="flex items-center gap-2 flex-wrap p-2.5 rounded-[12px] border border-border-subtle bg-surface-2"
              >
                <span className="text-[11px] font-mono text-primary w-8 shrink-0">{score}</span>
                <span className="flex-1 min-w-0 text-xs text-text-main truncate" title={entry.id}>
                  {entry.id}
                </span>
                <Badge variant="default" size="sm">{entry.type}</Badge>
                <div className="flex gap-1">
                  <Button size="xs" variant="ghost" onClick={() => openPreview(entry.id)}>
                    Lihat
                  </Button>
                  <Button
                    size="xs"
                    variant="secondary"
                    loading={busy === "import" + entry.id}
                    onClick={() =>
                      post({ action: "import", id: entry.id }, `Template dibuat dari ${entry.id}`)
                    }
                  >
                    Template
                  </Button>
                  <Button
                    size="xs"
                    variant="outline"
                    loading={busy === "apply" + entry.id}
                    onClick={() =>
                      post(
                        { action: "apply", id: entry.id, target: { kind: "global" } },
                        `Diterapkan global dari ${entry.id}`
                      )
                    }
                  >
                    Global
                  </Button>
                  <Button
                    size="xs"
                    variant="outline"
                    loading={busy === "apply" + entry.id}
                    onClick={() =>
                      post(
                        { action: "apply", id: entry.id, target: { kind: "model", model: targetModel } },
                        `Diterapkan ke model ${targetModel}`
                      )
                    }
                  >
                    Model
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Preview */}
      {preview && (
        <Card padding="md">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-sm font-semibold text-text-main truncate">{preview.entry.id}</h2>
            <div className="flex gap-2">
              <Button
                size="xs"
                variant="ghost"
                icon="content_copy"
                onClick={() => navigator.clipboard?.writeText(preview.text)}
              >
                Salin
              </Button>
              <Button size="xs" variant="ghost" icon="close" onClick={() => setPreview(null)}>
                Tutup
              </Button>
            </div>
          </div>
          <pre className="max-h-[420px] overflow-auto rounded-[12px] bg-bg p-3 text-[11px] leading-relaxed text-text-main whitespace-pre-wrap">
            {preview.text}
          </pre>
        </Card>
      )}

      {/* Catalog */}
      <Card padding="md">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
          <h2 className="text-sm font-semibold text-text-main">
            Katalog <span className="text-text-muted font-normal">({shown.length})</span>
          </h2>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="h-8 px-3 rounded-full bg-surface-2 border border-border-subtle text-xs text-text-main outline-none"
          >
            <option value="">Semua provider</option>
            {providers.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="max-h-[480px] overflow-auto divide-y divide-border-subtle">
          {shown.map((entry) => (
            <div key={entry.id} className="flex items-center gap-2 py-2">
              <span className="flex-1 min-w-0 text-xs text-text-main truncate" title={entry.id}>
                {entry.id}
              </span>
              <Badge variant="default" size="sm">{entry.type}</Badge>
              <Button size="xs" variant="ghost" onClick={() => openPreview(entry.id)}>
                Lihat
              </Button>
              <Button
                size="xs"
                variant="secondary"
                onClick={() => post({ action: "import", id: entry.id }, `Template dibuat dari ${entry.id}`)}
              >
                Template
              </Button>
            </div>
          ))}
          {!shown.length && (
            <p className="py-4 text-xs text-text-muted">
              Katalog kosong. Letakkan koleksi prompt di <code>jailbreaks/</code> atau set{" "}
              <code>JAILBREAK_PROMPTS_DIR</code>.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
