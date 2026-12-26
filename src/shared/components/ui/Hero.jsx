export function Banner({ children }) {
  return <div className="ui-banner" role="status">{children}</div>;
}

export function Hero({ title, accent, children }) {
  return (
    <section className="ui-hero">
      <div><h2>{title}<span>{accent}</span></h2><p>{children}</p></div>
      <svg viewBox="0 0 320 170" aria-hidden="true">
        <g className="ui-float">
          <path d="M190 37a48 48 0 1 0 48 67a39 39 0 0 1-48-67z" fill="#dbeafe" />
          <path className="ui-blink" d="M238 37v10m-5-5h10M112 65v8m-4-4h8" stroke="#93c5fd" strokeWidth="2" />
        </g>
        <path d="M0 170L80 90l55 55 50-40 70 65z" fill="#1e2f4f" />
        <path d="M40 170l90-45 100 45z" fill="#13213a" />
        <g fill="#09101d">
          <rect x="225" y="75" width="30" height="95" rx="3" />
          <rect x="265" y="40" width="34" height="130" rx="3" />
        </g>
        <g className="ui-blink" fill="#60a5fa">
          <path d="M231 85h18v4h-18zM231 100h18v4h-18zM272 52h20v4h-20zM272 68h20v4h-20zM272 84h20v4h-20z" />
        </g>
      </svg>
    </section>
  );
}

const STEPS = ['Antre', 'Menyiapkan', 'Menguji', 'Siap'];

// step = 0..3
export function QueueCard({ heading, description, step = 0 }) {
  return (
    <section className="ui-card">
      <div className="ui-row"><strong>Antrean tes koneksi</strong><span className="ui-live">● Langsung</span></div>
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
      <h2 className="ui-title">{heading}</h2>
      <p className="ui-muted">{description}</p>
      <ol className="ui-steps">
        {STEPS.map((s, i) => (
          <li key={s} data-state={i < step ? 'done' : i === step ? 'active' : undefined} aria-current={i === step ? 'step' : undefined}>{s}</li>
        ))}
      </ol>
    </section>
  );
}
