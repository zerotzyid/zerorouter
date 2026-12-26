"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SetupForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) { setError("Password minimal 8 karakter."); return; }
    if (password !== confirm) { setError("Konfirmasi password tidak sama."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/setup-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Setup gagal."); setBusy(false); return; }
      router.push("/dashboard");
    } catch {
      setError("Gagal menghubungi server.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 14, maxWidth: 380, margin: "0 auto" }}>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, color: "#9fb3d9" }}>Password baru</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          autoFocus
          style={{ padding: "12px 14px", borderRadius: 10, border: "1px solid #2c3c5e", background: "#101a30", color: "#e8eefc", fontSize: 15 }}
        />
      </label>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, color: "#9fb3d9" }}>Ulangi password</span>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          style={{ padding: "12px 14px", borderRadius: 10, border: "1px solid #2c3c5e", background: "#101a30", color: "#e8eefc", fontSize: 15 }}
        />
      </label>
      {error && <p style={{ margin: 0, fontSize: 13, color: "#ff8f8f" }}>{error}</p>}
      <button
        type="submit"
        disabled={busy}
        style={{ padding: "12px 14px", borderRadius: 10, border: 0, background: "#4f8cff", color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer" }}
      >
        {busy ? "Menyimpan…" : "Buat password & mulai"}
      </button>
    </form>
  );
}