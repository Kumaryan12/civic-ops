"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { SystemHealth } from "@/types";
import SystemModeBadge from "@/components/shared/SystemModeBadge";

interface AppFrameProps {
  title: string;
  description: string;
  children: ReactNode;
  dataMode?: "local" | "supabase";
  isLoading?: boolean;
  systemHealth?: SystemHealth | null;
  onRefresh?: () => void | Promise<void>;
}

const NAV_ITEMS = [
  { label: "Overview", href: "/" },
  { label: "Citizen", href: "/citizen" },
  { label: "Admin", href: "/admin" },
  { label: "Officer", href: "/officer" },
  { label: "Supervisor", href: "/supervisor" },
  { label: "Intelligence", href: "/intelligence" },
  { label: "Reports", href: "/governance" },
];

export default function AppFrame({
  title,
  children,
  dataMode = "local",
  isLoading = false,
  systemHealth = null,
  onRefresh,
}: AppFrameProps) {
  const pathname = usePathname();

  return (
    <main className="ops-frame">
      <aside className="ops-sidebar">
        <Link className="ops-brand" href="/">
          <span>CO</span>
          <div>
            <strong>CivicOps AI</strong>
            <small>City Operations</small>
          </div>
        </Link>

        <nav className="ops-nav" aria-label="CivicOps navigation">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`ops-nav-link ${active ? "active" : ""}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <section className="ops-main">
        <header className="ops-topbar">
          <div>
            <h1>{title}</h1>
          </div>

          <div className="ops-topbar-actions">
            <SystemModeBadge
              dataMode={dataMode}
              isLoading={isLoading}
              systemHealth={systemHealth}
            />

            {onRefresh && (
              <button
                className="btn secondary refresh-btn"
                onClick={() => void onRefresh()}
                type="button"
              >
                Refresh
              </button>
            )}
          </div>
        </header>

        {children}
      </section>
    </main>
  );
}