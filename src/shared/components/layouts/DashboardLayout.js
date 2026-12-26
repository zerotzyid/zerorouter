"use client";

import { useState, useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useNotificationStore } from "@/store/notificationStore";
import { AppShell } from "@/shared/components/ui";
import WelcomeModal, { WELCOME_STORAGE_KEY } from "../WelcomeModal";

function NavIcon({ d }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

const BASE_NAV = [
  { href: "/dashboard", label: "Dasbor", short: "Dasbor", icon: <NavIcon d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z" /> },
  { href: "/dashboard/endpoint", label: "Titik akhir & kunci", short: "Kunci", icon: <NavIcon d="M14 10a4 4 0 1 0-4 4l1-1 8 8 2-2-2-2 1-1-3-3" /> },
  { href: "/dashboard/providers", label: "Penyedia", short: "Penyedia", icon: <NavIcon d="M4 5h16v6H4zM4 13h16v6H4zM8 8h.01M8 16h.01" /> },
  { href: "/dashboard/combos", label: "Kombinasi", short: "Kombo", icon: <NavIcon d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" /> },
  { href: "/dashboard/usage", label: "Penggunaan", icon: <NavIcon d="M5 20V11M12 20V4M19 20v-6" /> },
  { href: "/dashboard/admin", label: "Admin", icon: <NavIcon d="M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z" /> },
  { href: "/dashboard/quota", label: "Kuota penyedia", icon: <NavIcon d="M12 3a9 9 0 1 0 9 9h-9V3zM15 3.5A9 9 0 0 1 20.5 9H15V3.5z" /> },
  { href: "/dashboard/token-saver", label: "Penghemat token", icon: <NavIcon d="M5 12a7 6 0 1 0 14 0 7 6 0 1 0-14 0M9 17v3M15 17v3" /> },
  { href: "/dashboard/prompt-injection", label: "Injeksi prompt", icon: <NavIcon d="M4 20l6-6M8 10l6 6M11 13l8-8M16 3l5 5" /> },
  { href: "/dashboard/jailbreak", label: "Katalog jailbreak", icon: <NavIcon d="M12 3l8 4v5c0 5-4 8-8 9-4-1-8-4-8-9V7zM12 8v5M12 16h.01" /> },
  { href: "/dashboard/cli-tools", label: "Alat CLI", icon: <NavIcon d="M4 5h16v14H4zM7 9l3 3-3 3M13 15h4" /> },
  { href: "/dashboard/media-providers/web", matchPrefix: "/dashboard/media-providers", label: "Penyedia media", icon: <NavIcon d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4" /> },
  { href: "/dashboard/proxy-pools", label: "Proxy pool", icon: <NavIcon d="M6 6h4v4H6zM14 14h4v4h-4zM14 6h4v4h-4zM10 8h4M8 10v6h6" /> },
  { href: "/dashboard/automation", label: "Otomasi", icon: <NavIcon d="M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4" /> },
  { href: "/dashboard/skills", label: "Skill", icon: <NavIcon d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.5-.8z" /> },
  { href: "/dashboard/console-log", label: "Log konsol", icon: <NavIcon d="M4 5h16v12H4zM8 21h8M12 17v4" /> },
];

const TRANSLATOR_NAV = {
  href: "/dashboard/translator",
  label: "Penerjemah (debug)",
  icon: <NavIcon d="M5 8h10M10 5v3M7 8c0 4 2.5 7 6 8M13 19l3-7 3 7M14 17h4" />,
};

const FOOTER_NAV = [
  { href: "/dashboard/profile", label: "Profil & pengaturan", icon: <NavIcon d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /> },
  { href: "/dashboard/about", label: "Tentang", icon: <NavIcon d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /> },
];

function getToastStyle(type) {
  if (type === "success") {
    return {
      wrapper: "border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400",
      icon: "check_circle",
    };
  }
  if (type === "error") {
    return {
      wrapper: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
      icon: "error",
    };
  }
  if (type === "warning") {
    return {
      wrapper: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
      icon: "warning",
    };
  }
  return {
    wrapper: "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
    icon: "info",
  };
}

export default function DashboardLayout({ children }) {
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [userInitial, setUserInitial] = useState("U");
  const [enableTranslator, setEnableTranslator] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const notifications = useNotificationStore((state) => state.notifications);
  const removeNotification = useNotificationStore((state) => state.removeNotification);

  const nav = useMemo(
    () => [
      ...BASE_NAV,
      ...(enableTranslator ? [TRANSLATOR_NAV] : []),
      ...FOOTER_NAV,
    ],
    [enableTranslator]
  );

  // Welcome popup — shown once on first dashboard open. The seen flag is
  // versioned (WELCOME_STORAGE_KEY) so a future release can re-show it
  // by bumping the version.
  useEffect(() => {
    try {
      if (typeof window !== "undefined" && !window.localStorage.getItem(WELCOME_STORAGE_KEY)) {
        setWelcomeOpen(true);
      }
    } catch {
      // Storage unavailable (private mode, blocked cookies) — still show it.
      setWelcomeOpen(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (typeof data.profileName === "string" && data.profileName.trim()) {
          setUserInitial(data.profileName.trim().slice(0, 1).toUpperCase());
        }
        if (data.enableTranslator) setEnableTranslator(true);
      })
      .catch(() => { /* keep defaults */ });
    return () => { cancelled = true; };
  }, []);

  const closeWelcome = () => {
    try {
      window.localStorage.setItem(WELCOME_STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures — the modal still closes.
    }
    setWelcomeOpen(false);
  };

  return (
    <div className="dashboard-shell">
      <div className="fixed top-4 right-4 z-[80] flex w-[min(92vw,380px)] flex-col gap-2">
        {notifications.map((n) => {
          const style = getToastStyle(n.type);
          return (
            <div
              key={n.id}
              className={`rounded-lg border px-3 py-2 shadow-lg backdrop-blur-sm ${style.wrapper}`}
            >
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[18px] leading-5">{style.icon}</span>
                <div className="min-w-0 flex-1">
                  {n.title ? <p className="text-xs font-semibold mb-0.5">{n.title}</p> : null}
                  <p className="text-xs whitespace-pre-wrap break-words">{n.message}</p>
                </div>
                {n.dismissible ? (
                  <button
                    type="button"
                    onClick={() => removeNotification(n.id)}
                    className="flex size-8 shrink-0 items-center justify-center rounded text-current/70 hover:text-current"
                    aria-label="Tutup notifikasi"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      <AppShell
        nav={nav}
        userInitial={userInitial}
        onAccountClick={() => router.push("/dashboard/profile")}
      >
        <div
          className={
            pathname === "/dashboard/basic-chat"
              ? "ui-full flex flex-col min-h-[calc(100dvh-180px)]"
              : "ui-full min-w-0"
          }
        >
          {children}
        </div>
      </AppShell>
      <WelcomeModal isOpen={welcomeOpen} onClose={closeWelcome} />
    </div>
  );
}
