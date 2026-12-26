const STATES = {
  loading: { icon: <svg viewBox="0 0 84 84" stroke="var(--accent)" aria-hidden="true"><path d="M42 8a34 34 0 0 1 34 34"/></svg>, title: 'Memuat', text: 'Sedang mengambil data.' },
  success: { icon: <svg viewBox="0 0 84 84" stroke="#22c55e" aria-hidden="true"><path d="M42 8a34 34 0 1 0 .1 0M27 43l10 10 21-22"/></svg>, title: 'Berhasil', text: 'Perubahan sudah disimpan.' },
  error: { icon: <svg viewBox="0 0 84 84" stroke="#ef4444" aria-hidden="true"><path d="M42 8a34 34 0 1 0 .1 0M31 31l22 22M53 31L31 53"/></svg>, title: 'Gagal', text: 'Data tidak bisa dimuat. Coba lagi.' },
  warning: { icon: <svg viewBox="0 0 84 84" stroke="#f59e0b" aria-hidden="true"><path d="M42 10L76 70H8zM42 32v18M42 60v1"/></svg>, title: 'Kuota hampir habis', text: 'Tambah akun cadangan atau naikkan batas.' },
  offline: { icon: <svg viewBox="0 0 84 84" stroke="#94a3b8" aria-hidden="true"><path d="M14 34q28-24 56 0M27 48q15-13 30 0M42 63v1M14 14l56 56"/></svg>, title: 'Tidak ada koneksi', text: 'Periksa jaringan lalu coba lagi.' },
  empty: { icon: <svg viewBox="0 0 84 84" stroke="#94a3b8" aria-hidden="true"><path d="M12 40l10-24h40l10 24v26H12zM12 40h18l5 9h14l5-9h18"/></svg>, title: 'Belum ada data', text: 'Tambahkan provider untuk memulai.' },
  notfound: { icon: <svg viewBox="0 0 84 84" stroke="#bfdbfe" aria-hidden="true"><path d="M54 10a34 34 0 1 0 20 46A28 28 0 0 1 54 10z"/></svg>, title: 'Halaman tidak ditemukan', text: 'Alamat ini tidak ada.' },
};

// type: loading | success | error | warning | offline | empty | notfound
export function StateView({ type, title, text, actionLabel, onAction }) {
  const s = STATES[type];
  return (
    <section className="ui-card ui-state" data-type={type} role={type === 'error' ? 'alert' : 'status'}>
      {s.icon}
      <h2 className="ui-title">{title ?? s.title}</h2>
      <p className="ui-muted">{text ?? s.text}</p>
      {actionLabel && <button type="button" className="ui-btn" onClick={onAction}>{actionLabel}</button>}
    </section>
  );
}
