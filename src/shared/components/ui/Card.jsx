export function Button({ variant = 'default', ...props }) {
  return <button type="button" className="ui-btn" data-variant={variant} {...props} />;
}

export function Card({ title, subtitle, badge, hot = false, children }) {
  return (
    <section className="ui-card" data-hot={hot}>
      {title && (
        <div className="ui-row">
          <h2 className="ui-title">{title}</h2>
          {badge && <span className="ui-badge">{badge}</span>}
        </div>
      )}
      {subtitle && <p className="ui-muted">{subtitle}</p>}
      {children}
    </section>
  );
}

export function KeyValueList({ items }) {
  return (
    <dl className="ui-list">
      {items.map(([k, v]) => (
        <div className="ui-row" key={k}><dt>{k}</dt><dd>{v}</dd></div>
      ))}
    </dl>
  );
}

export function StatCard({ label, value, points = [], color = 'var(--accent)', hot }) {
  const max = Math.max(...points, 1);
  const line = points.map((p, i) => `${(i / (points.length - 1)) * 300},${34 - (p / max) * 30}`).join(' ');
  return (
    <Card hot={hot}>
      <p className="ui-muted">{label}</p>
      <div className="ui-value">{typeof value === 'number' ? value.toLocaleString('id-ID') : value ?? '—'}</div>
      {points.length > 1 && (
        <svg width="100%" height="36" viewBox="0 0 300 36" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={line} fill="none" stroke={color} strokeWidth="3" />
        </svg>
      )}
    </Card>
  );
}

export function EmptyState({ message, actionLabel, onAction }) {
  return (
    <Card>
      <p className="ui-muted">{message}</p>
      {actionLabel && <Button variant="primary" onClick={onAction}>{actionLabel}</Button>}
    </Card>
  );
}
