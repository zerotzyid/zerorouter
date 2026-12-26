'use client';
import { useState } from 'react';
import './ui.css';

const PASSWORD = { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false };
const NEW = { ...PASSWORD, autoComplete: 'new-password', minLength: 8 };
const EMAIL = { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' };

export const AUTH_MODES = {
  login: { title: 'Masuk', action: 'Masuk', fields: [PASSWORD] },
  register: { title: 'Buat akun', action: 'Daftar', fields: [{ name: 'name', label: 'Nama', autoComplete: 'name' }, EMAIL, NEW, { ...NEW, name: 'confirm', label: 'Ulangi password' }] },
  forgot: { title: 'Lupa password', action: 'Kirim tautan', fields: [EMAIL] },
  totp: { title: 'Kode verifikasi', action: 'Verifikasi', fields: [{ name: 'code', label: 'Kode 6 digit', inputMode: 'numeric', autoComplete: 'one-time-code', pattern: '[0-9]{6}', maxLength: 6 }] },
  reset: { title: 'Password baru', action: 'Simpan password', fields: [{ ...NEW, name: 'newPassword', label: 'Password baru' }, { ...NEW, name: 'confirm', label: 'Ulangi password baru' }] },
};

// onSubmit(values) must throw an Error with a user-facing message on failure
export function AuthForm({
  mode = 'login',
  title: titleOverride,
  subtitle,
  action: actionOverride,
  fields: fieldsOverride,
  submitLabel,
  submitDisabled = false,
  initialError = '',
  header,
  children,
  onSubmit,
}) {
  const cfg = AUTH_MODES[mode];
  const title = titleOverride ?? cfg.title;
  const action = actionOverride ?? cfg.action;
  const fields = fieldsOverride ?? cfg.fields;
  const [error, setError] = useState(initialError);
  const [prevInitialError, setPrevInitialError] = useState(initialError);
  const [busy, setBusy] = useState(false);

  if (initialError !== prevInitialError) {
    setPrevInitialError(initialError);
    setError(initialError);
  }

  async function submit(event) {
    event.preventDefault();
    if (submitDisabled || busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      await new Promise(requestAnimationFrame); // lets the shake restart
      if ((mode === 'register' || mode === 'reset') && values.confirm !== undefined) {
        const primary = values.newPassword ?? values.password;
        if (primary !== values.confirm) throw new Error('Password tidak sama.');
      }
      await onSubmit(values);
    } catch (e) {
      setError(e?.message || 'Terjadi kesalahan. Coba lagi.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={`ui-card ${error ? 'ui-shake' : ''}`} onSubmit={submit}>
      <h1 className="ui-title">{title}</h1>
      {subtitle && <p className="ui-muted">{subtitle}</p>}
      {header}
      {fields.map(({ label, ...props }) => (
        <label className="ui-field" key={props.name}>{label}
          <input className="ui-input" required aria-invalid={!!error} {...props} />
        </label>
      ))}
      {error && <p className="ui-error" role="alert">{error}</p>}
      <button type="submit" className="ui-btn" data-variant="primary" disabled={busy || submitDisabled}>
        {busy ? 'Memproses…' : submitLabel ?? action}
      </button>
      {children}
    </form>
  );
}
