'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import './ui.css';

const MORE = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>;

const BRAND_MARK = (
  <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" style={{ flex: 'none', borderRadius: 8 }}>
    <rect x="1" y="1" width="30" height="30" rx="8" fill="#0d182d" stroke="#263754" strokeWidth="1.5" />
    <path d="M6.5 11.5h8.5l-7 9h7" fill="none" stroke="#60a5fa" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M18.5 20.5v-9h4.3a2.8 2.8 0 0 1 0 5.6h-4.3m3.3 0 3.7 3.4" fill="none" stroke="#f8fafc" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// nav = [{ href, label, short?, icon, matchPrefix? }], the first four go to the mobile bottom bar
export default function AppShell({ nav, brand = 'ZR-ROUTER', userInitial = 'U', onAccountClick, children }) {
  const path = usePathname();
  const sheet = useRef(null);
  const active = nav.filter((n) => {
    const prefix = n.matchPrefix || n.href;
    return path === n.href || path === prefix || path.startsWith(prefix + '/');
  }).sort((a, b) => (b.matchPrefix || b.href).length - (a.matchPrefix || a.href).length)[0]?.href;
  const index = nav.findIndex((n) => n.href === active);
  const slot = index < 0 ? 0 : Math.min(index, 4);

  const item = (n, text = n.label) => (
    <Link key={n.href} href={n.href} prefetch={false} className="ui-item" aria-current={n.href === active ? 'page' : undefined}
      onClick={() => sheet.current?.close()}>
      {n.icon}<span>{text}</span>
    </Link>
  );

  return (
    <div className="ui-shell">
      <nav className="ui-side" aria-label="Menu utama"><strong style={{ display: 'flex', alignItems: 'center', gap: 10 }}>{BRAND_MARK}<span>{brand}</span></strong>{nav.map((n) => item(n))}</nav>
      <header className="ui-header">
        <strong style={{ display: 'flex', alignItems: 'center', gap: 10 }}>{BRAND_MARK}<span>{brand}</span></strong>
        <button type="button" className="ui-avatar" aria-label="Akun" onClick={onAccountClick}>{userInitial}</button>
      </header>
      <main className="ui-main" key={path}>{children}</main>
      <nav className="ui-bottom" aria-label="Menu bawah" style={{ '--i': slot }}>
        {index >= 0 && <i className="ui-pill" aria-hidden="true" />}
        {nav.slice(0, 4).map((n) => item(n, n.short))}
        <button type="button" className="ui-item" aria-current={index >= 4 ? 'page' : undefined} onClick={() => sheet.current?.showModal()}>
          {MORE}<span>Lainnya</span>
        </button>
      </nav>
      <dialog ref={sheet} className="ui-sheet" aria-label="Menu lainnya" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        {nav.slice(4).map((n) => item(n))}
      </dialog>
    </div>
  );
}
