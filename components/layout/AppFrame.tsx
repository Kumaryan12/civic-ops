// components/layout/AppFrame.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { SystemHealth } from "@/types";
import SystemModeBadge from "@/components/shared/SystemModeBadge";

interface AppFrameProps {
  title: string;
  description?: string;
  children: ReactNode;
  dataMode?: "local" | "supabase";
  isLoading?: boolean;
  systemHealth?: SystemHealth | null;
  systemError?: string | null;
  onRefresh?: () => void | Promise<void>;
}

const NAV_ITEMS = [
  { label: "Citizen Portal", href: "/" },
  { label: "Admin Control", href: "/admin" },
  { label: "Field Officer", href: "/officer" },
  { label: "Supervisor", href: "/supervisor" },
  { label: "Intelligence", href: "/intelligence" },
  { label: "Governance", href: "/governance" },
];

export default function AppFrame({
  title,
  description,
  children,
  dataMode = "local",
  isLoading = false,
  systemHealth = null,
  systemError = null,
  onRefresh,
}: AppFrameProps) {
  const pathname = usePathname();

  return (
    <div className="ops-frame">
      <aside className="ops-sidebar">
        <Link className="ops-brand" href="/">
          <span>CO</span>
          <div>
            <strong>CivicOps AI</strong>
            <small>Command Center</small>
          </div>
        </Link>

        <nav className="ops-nav" aria-label="CivicOps Main Navigation">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`ops-nav-link ${isActive ? "active" : ""}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="ops-main">
        <header className="ops-topbar">
          <div className="ops-topbar-title">
            <h1>{title}</h1>
            {description && (
              <p className="text-muted" style={{ margin: "4px 0 0", fontSize: "12px" }}>
                {description}
              </p>
            )}
          </div>

          <div className="ops-topbar-actions">
            <SystemModeBadge
              dataMode={dataMode}
              isLoading={isLoading}
              systemHealth={systemHealth}
              systemError={systemError}
            />

            {onRefresh && (
              <button
                className="btn secondary refresh-btn"
                onClick={() => void onRefresh()}
                type="button"
                aria-label="Refresh Dashboard Data"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}>
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                Refresh
              </button>
            )}
          </div>
        </header>

        <section className="ops-content">
          {children}
        </section>
      </main>
    </div>
  );
}
