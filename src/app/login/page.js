"use client";

import { useState, useEffect, useRef } from "react";
import { AuthForm, StateView } from "@/shared/components/ui";
import ModderSocials from "@/shared/components/ModderSocials";

// SSO routes redirect back here with ?error=<code>. Known codes get a
// human sentence; anything else is shown only as a short code, never as
// raw server/IdP text (which can carry internal detail).
const SSO_ERROR_MESSAGES = {
  oidc_not_configured: "Login OIDC belum dikonfigurasi di server ini. Gunakan password atau selesaikan pengaturan OIDC di Pengaturan.",
  saml_not_configured: "Login SAML SSO belum dikonfigurasi di server ini. Gunakan password atau selesaikan pengaturan SAML di Pengaturan.",
  oidc_missing_code: "Login OIDC tidak mengembalikan kode otorisasi. Coba lagi.",
  oidc_invalid_state: "Sesi login OIDC kedaluwarsa atau dimulai di tab lain. Coba lagi.",
  oidc_start_failed: "Tidak dapat memulai login OIDC. Periksa konfigurasi provider lalu coba lagi.",
  oidc_callback_failed: "Login OIDC gagal. Coba lagi.",
  saml_missing_response: "Login SAML tidak mengembalikan respons. Coba lagi.",
  saml_start_failed: "Tidak dapat memulai login SAML. Periksa konfigurasi provider lalu coba lagi.",
  saml_acs_failed: "Login SAML gagal. Coba lagi.",
  access_denied: "Proses masuk dibatalkan atau ditolak oleh penyedia identitas.",
};

const TOTP_FIELDS = [
  {
    name: "code",
    label: "Kode autentikator atau kode cadangan",
    placeholder: "6 digit atau XXXX-XXXX",
    autoComplete: "one-time-code",
    autoCapitalize: "characters",
    autoCorrect: "off",
    spellCheck: false,
    autoFocus: true,
  },
];

function ssoErrorMessage(raw) {
  if (!raw) return "";
  if (SSO_ERROR_MESSAGES[raw]) return SSO_ERROR_MESSAGES[raw];
  // SAML ACS lockout arrives as a full sentence with the wait time.
  if (/^Too many failed attempts\. Try again in \d+s\.$/.test(raw)) return raw;
  if (/^[a-zA-Z0-9_.-]{1,64}$/.test(raw)) return `Login SSO gagal (${raw}). Coba lagi.`;
  return "Login SSO gagal. Coba lagi.";
}

// res.json() throws on non-JSON bodies (proxy 502 pages, empty bodies).
async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

// Error bodies come in two shapes: { error: "text" } from the auth routes
// and { error: { code, message } } from apiErrorResponse.
function errorMessage(data, fallback, status) {
  const err = data?.error;
  if (typeof err === "string" && err) return err;
  if (err && typeof err.message === "string" && err.message) return err.message;
  return status ? `${fallback} (HTTP ${status})` : fallback;
}

function AuthArt() {
  return (
    <svg className="ui-art" viewBox="0 0 280 150" aria-hidden="true">
      <g className="ui-float">
        <path d="M140 15a50 50 0 1 0 50 70a41 41 0 0 1-50-70z" fill="#dbeafe" />
        <path className="ui-blink" d="M190 15v10m-5-5h10M60 45v8m-4-4h8" stroke="#93c5fd" strokeWidth="2" />
      </g>
      <path d="M20 140l70-50 45 30 55-40 70 60z" fill="#122038" />
      <g className="ui-float">
        <g fill="#080d16" stroke="#4f9cff" strokeWidth="2">
          <rect x="95" y="62" width="90" height="22" rx="6" />
          <rect x="95" y="88" width="90" height="22" rx="6" />
          <rect x="95" y="114" width="90" height="22" rx="6" />
        </g>
        <g className="ui-blink" fill="#60a5fa">
          <circle cx="170" cy="73" r="3" />
          <circle cx="170" cy="99" r="3" />
          <circle cx="170" cy="125" r="3" />
        </g>
      </g>
    </svg>
  );
}

export default function LoginPage() {
  const [step, setStep] = useState("login"); // login | totp | mustChange | forgot
  const [pendingPassword, setPendingPassword] = useState("");
  const [ssoError, setSsoError] = useState("");
  const [resetHint, setResetHint] = useState("");
  const [retryAfter, setRetryAfter] = useState(0);
  const [hasPassword, setHasPassword] = useState(null);
  const [statusCheckFailed, setStatusCheckFailed] = useState(false);
  const [authMode, setAuthMode] = useState("password");
  const [ssoType, setSsoType] = useState("oidc");
  const [oidcConfigured, setOidcConfigured] = useState(false);
  const [oidcLoginLabel, setOidcLoginLabel] = useState("Masuk dengan OIDC");
  const [samlConfigured, setSamlConfigured] = useState(false);
  const [samlLoginLabel, setSamlLoginLabel] = useState("Masuk dengan SAML SSO");
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [ssoRedirecting, setSsoRedirecting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  // State updates are async; a ref blocks a second submit (double Enter,
  // double tap) before the disabled button re-renders.
  const inFlightRef = useRef(false);

  // Countdown for rate-limit lockout
  useEffect(() => {
    if (retryAfter <= 0) return;
    const id = setInterval(() => setRetryAfter((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [retryAfter]);

  // Surface SSO failures redirected back as /login?error=... and strip the
  // parameter so a refresh or shared link does not replay a stale error.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("error");
    if (!raw) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSsoError(ssoErrorMessage(raw));
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  // Revive form after bfcache restore (browser back button).
  useEffect(() => {
    const onPageShow = (e) => {
      if (!e.persisted) return;
      inFlightRef.current = false;
      setSsoRedirecting(false);
      setRedirecting(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function checkAuth() {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      try {
        const res = await fetch("/api/auth/status", {
          signal: controller.signal,
          cache: "no-store",
        });
        const data = res.ok ? await readJson(res) : null;

        if (cancelled) return;
        if (data && data.statusError !== true) {
          if (data.authenticated === true || data.requireLogin === false) {
            window.location.assign("/dashboard");
            return;
          }
          setHasPassword(!!data.hasPassword);
          setAuthMode(data.authMode || "password");
          setTotpEnabled(data.totpEnabled === true);
          setSsoType(data.ssoType || "oidc");
          setOidcConfigured(data.oidcConfigured === true);
          setOidcLoginLabel(data.oidcLoginLabel || "Masuk dengan OIDC");
          setSamlConfigured(data.samlConfigured === true);
          setSamlLoginLabel(data.samlLoginLabel || "Masuk dengan SAML SSO");
        } else {
          // Status unknown: keep password form reachable, but warn user.
          setHasPassword(true);
          setStatusCheckFailed(true);
        }
      } catch {
        if (cancelled) return;
        setHasPassword(true);
        setStatusCheckFailed(true);
      } finally {
        clearTimeout(timeoutId);
      }
    }
    checkAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  async function submitCredentials(password, totpCode) {
    if (inFlightRef.current || retryAfter > 0 || redirecting) return;
    inFlightRef.current = true;
    setSsoError("");
    setResetHint("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password,
          totpCode: totpCode ? String(totpCode).trim() : undefined,
        }),
      });
      const data = await readJson(res);

      if (res.ok && data?.mustChangePassword) {
        setPendingPassword(password);
        setStep("mustChange");
        inFlightRef.current = false;
        return;
      }
      if (res.ok && (data?.success === true || !data)) {
        // Keep form disabled while navigating; re-enabling here would let
        // a second submit fire against the fresh session.
        setPendingPassword("");
        setRedirecting(true);
        window.location.assign("/dashboard");
        return;
      }

      if (typeof data?.resetHint === "string") setResetHint(data.resetHint);
      const retry = Number(data?.retryAfter);
      if (Number.isFinite(retry) && retry > 0) setRetryAfter(Math.ceil(retry));

      const msg = errorMessage(data, "Gagal masuk. Periksa password lalu coba lagi.", res.status);
      // If status check failed earlier and server actually requires TOTP, move to step 2.
      if (data?.totpRequired === true && step === "login") {
        setPendingPassword(password);
        setTotpEnabled(true);
        setSsoError(msg);
        setStep("totp");
        inFlightRef.current = false;
        return;
      }

      inFlightRef.current = false;
      throw new Error(msg);
    } catch (err) {
      inFlightRef.current = false;
      if (err instanceof TypeError) {
        throw new Error("Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.");
      }
      throw err;
    }
  }

  async function handleLoginSubmit(values) {
    const password = String(values.password || "");
    if (totpEnabled) {
      // Hold password in React memory only and move to 2FA step without
      // burning a rate-limit attempt on an incomplete POST.
      setSsoError("");
      setPendingPassword(password);
      setStep("totp");
      return;
    }
    await submitCredentials(password);
  }

  async function handleTotpSubmit(values) {
    const code = String(values.code || "").trim();
    if (!code) throw new Error("Masukkan kode autentikator atau kode cadangan.");
    await submitCredentials(pendingPassword, code);
  }

  async function handleMustChangeSubmit(values) {
    if (inFlightRef.current || redirecting) return;
    const newPassword = String(values.newPassword || "");
    if (newPassword.length < 8) {
      throw new Error("Password baru minimal 8 karakter.");
    }
    if (newPassword === pendingPassword) {
      throw new Error("Password baru harus berbeda dari password saat ini.");
    }
    inFlightRef.current = true;
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: pendingPassword, newPassword }),
      });
      if (res.ok) {
        setPendingPassword("");
        setRedirecting(true);
        window.location.assign("/dashboard");
        return;
      }
      const data = await readJson(res);
      inFlightRef.current = false;
      throw new Error(errorMessage(data, "Gagal menyimpan password baru. Coba lagi.", res.status));
    } catch (err) {
      inFlightRef.current = false;
      if (err instanceof TypeError) {
        throw new Error("Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.");
      }
      throw err;
    }
  }

  const handleOidcLogin = () => {
    if (ssoRedirecting || redirecting) return;
    setSsoRedirecting(true);
    window.location.href = "/api/auth/oidc/start";
  };

  const handleSamlLogin = () => {
    if (ssoRedirecting || redirecting) return;
    setSsoRedirecting(true);
    window.location.href = "/api/auth/saml/start";
  };

  const isSsoEnabled = ["sso", "oidc", "saml", "both"].includes(authMode);
  const activeSsoType = ssoType || (authMode === "saml" ? "saml" : "oidc");
  const samlAvailable = isSsoEnabled && activeSsoType === "saml" && samlConfigured;
  const oidcAvailable = isSsoEnabled && activeSsoType === "oidc" && oidcConfigured;
  const ssoAvailable = samlAvailable || oidcAvailable;
  const passwordAvailable = authMode === "password" || authMode === "both" || !ssoAvailable;

  if (hasPassword === null) {
    return (
      <main className="ui-auth">
        <StateView type="loading" title="Memuat" text="Memeriksa metode masuk yang tersedia." />
      </main>
    );
  }

  const subtitle =
    samlAvailable
      ? "Masuk dengan SAML 2.0 Single Sign-On"
      : oidcAvailable
      ? "Masuk dengan penyedia OIDC untuk membuka dasbor"
      : "Masukkan password untuk membuka dasbor";

  return (
    <main className="ui-auth">
      <AuthArt />
      <div className="ui-auth-brand">
        <strong>ZR-<span>ROUTER</span></strong>
        <p className="ui-muted">{subtitle}</p>
      </div>

      {statusCheckFailed && step !== "mustChange" && (
        <div className="ui-alert" role="status">
          Tidak dapat memverifikasi opsi masuk dari server, sehingga tombol SSO atau 2FA mungkin belum tampil. Login password tetap bisa dicoba.
        </div>
      )}

      {step === "mustChange" ? (
        <AuthForm
          key="mustChange"
          mode="reset"
          title="Buat password baru"
          subtitle="Ganti password bawaan sebelum mengakses dasbor dari jarak jauh. Minimal 8 karakter dan berbeda dari password sebelumnya."
          action="Simpan password"
          submitDisabled={redirecting}
          onSubmit={handleMustChangeSubmit}
        />
      ) : step === "forgot" ? (
        <section className="ui-card" aria-labelledby="forgot-title">
          <h1 id="forgot-title" className="ui-title">Reset password</h1>
          <p className="ui-muted">
            Endpoint reset password hanya tersedia secara lokal melalui host server atau token CLI (tidak mengirim tautan email).
          </p>
          <div className="ui-alert" role="note">
            Jalankan perintah <code>9router</code> di server host, lalu pilih <strong>Settings → Reset Password to Default</strong>. Tindakan ini juga menghapus lockout login.
          </div>
          <button type="button" className="ui-btn" data-variant="primary" onClick={() => { setSsoError(""); setStep("login"); }}>
            Kembali ke masuk
          </button>
        </section>
      ) : step === "totp" ? (
        <AuthForm
          key="totp"
          mode="totp"
          title="Kode verifikasi"
          subtitle="Masukkan kode 6 digit dari aplikasi autentikator atau kode cadangan (XXXX-XXXX)."
          action="Verifikasi"
          fields={TOTP_FIELDS}
          initialError={ssoError}
          submitDisabled={retryAfter > 0 || redirecting}
          submitLabel={retryAfter > 0 ? `Tunggu ${retryAfter} dtk` : undefined}
          onSubmit={handleTotpSubmit}
        >
          {retryAfter > 0 && (
            <p className="ui-note ui-note-warn" role="status">
              Terlalu banyak percobaan gagal. Coba lagi dalam {retryAfter} detik.
            </p>
          )}
          <div className="ui-row" style={{ justifyContent: "center" }}>
            <button
              type="button"
              className="ui-link"
              onClick={() => {
                setPendingPassword("");
                setSsoError("");
                setStep("login");
              }}
            >
              Kembali
            </button>
          </div>
        </AuthForm>
      ) : (
        <>
          {ssoAvailable && (
            <section className="ui-card">
              <h1 className="ui-title">Masuk SSO</h1>
              {!passwordAvailable && ssoError && (
                <p className="ui-error" role="alert">{ssoError}</p>
              )}
              {samlAvailable && (
                <button
                  type="button"
                  className="ui-btn"
                  data-variant="primary"
                  onClick={handleSamlLogin}
                  disabled={ssoRedirecting || redirecting}
                  aria-busy={ssoRedirecting}
                >
                  {ssoRedirecting ? "Mengalihkan…" : samlLoginLabel}
                </button>
              )}
              {oidcAvailable && (
                <button
                  type="button"
                  className="ui-btn"
                  data-variant="primary"
                  onClick={handleOidcLogin}
                  disabled={ssoRedirecting || redirecting}
                  aria-busy={ssoRedirecting}
                >
                  {ssoRedirecting ? "Mengalihkan…" : oidcLoginLabel}
                </button>
              )}
            </section>
          )}

          {passwordAvailable && (
            <AuthForm
              key="login"
              mode="login"
              title="Masuk"
              subtitle={
                authMode === "both" && ssoAvailable
                  ? `Login password dan ${activeSsoType === "saml" ? "SAML SSO" : "OIDC"} sama-sama aktif.`
                  : undefined
              }
              initialError={ssoError}
              submitDisabled={retryAfter > 0 || ssoRedirecting || redirecting}
              submitLabel={retryAfter > 0 ? `Tunggu ${retryAfter} dtk` : totpEnabled ? "Lanjut" : "Masuk"}
              onSubmit={handleLoginSubmit}
            >
              {isSsoEnabled && !ssoAvailable && (
                <p className="ui-note ui-note-warn" role="status">
                  Login {activeSsoType === "saml" ? "SAML SSO" : "OIDC"} aktif, tetapi konfigurasinya belum lengkap. Login password tetap tersedia untuk pemulihan.
                </p>
              )}
              {retryAfter > 0 && (
                <p className="ui-note ui-note-warn" role="status">
                  Terkunci sementara. Coba lagi dalam <code>{retryAfter}s</code>.
                </p>
              )}
              {resetHint && (
                <p className="ui-note">
                  Lupa password? Buka CLI <code>9router</code> di host → <strong>Settings</strong> → <strong>Reset Password to Default</strong>.
                </p>
              )}
              {hasPassword === false && (
                <p className="ui-note ui-note-warn">
                  Instalasi pertama? Masuk dengan password bawaan <code>9routerpro</code>, lalu atur password barumu.
                </p>
              )}
              <hr className="ui-divider" />
              <div className="ui-row" style={{ justifyContent: "center" }}>
                <button
                  type="button"
                  className="ui-link"
                  onClick={() => {
                    setSsoError("");
                    setStep("forgot");
                  }}
                >
                  Lupa password?
                </button>
              </div>
            </AuthForm>
          )}
        </>
      )}

      <div className="ui-note" style={{ display: "grid", gap: 8, justifyItems: "center" }}>
        <span>Modder by <strong style={{ color: "var(--accent-soft)" }}>ZeroTzyID</strong></span>
        <ModderSocials />
      </div>
    </main>
  );
}
