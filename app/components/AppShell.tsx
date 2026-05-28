"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ActiveDrinksButton, { type ActiveBebida } from "./ActiveDrinksButton";

function getActiveTab(pathname: string): "grupos" | "grupo" | "perfil" {
  if (pathname.startsWith("/perfil")) return "perfil";
  if (pathname.startsWith("/grupo/")) return "grupo";
  return "grupos";
}

const TABS = [
  { id: "grupos" as const, label: "Grupos",       icon: "🍸" },
  { id: "grupo"  as const, label: "Grupo actual", icon: "📋" },
  { id: "perfil" as const, label: "Perfil",        icon: "📊" },
];

export default function AppShell({
  children,
  activeBebidas,
  grupoActualId,
}: {
  children: React.ReactNode;
  activeBebidas: ActiveBebida[];
  grupoActualId: string | null;
}) {
  const pathname = usePathname();

  if (pathname === "/login" || pathname === "/") {
    return <>{children}</>;
  }

  const activeTab = getActiveTab(pathname);

  return (
    <div className="flex flex-col min-h-screen max-w-sm mx-auto">
      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-5 py-3.5 bg-ct-bg border-b border-ct-border">
        <Link href="/grupo" className="text-xl font-black tracking-tight select-none">
          <span className="text-ct-amber">cuba</span>
          <span className="text-ct-text">track</span>
        </Link>
        <ActiveDrinksButton bebidas={activeBebidas} />
      </header>

      {/* Tab nav */}
      <nav className="sticky top-[57px] z-10 flex bg-ct-bg border-b border-ct-border px-2 py-1.5 gap-1">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const href =
            tab.id === "grupo"
              ? isActive
                ? pathname
                : grupoActualId
                ? `/grupo/${grupoActualId}`
                : "/grupo"
              : tab.id === "grupos"
              ? "/grupo"
              : "/perfil";

          return (
            <Link
              key={tab.id}
              href={href}
              className={`flex items-center gap-1.5 flex-1 justify-center py-2 px-2 rounded-xl text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-ct-elevated text-ct-text"
                  : "text-ct-muted hover:text-ct-text"
              }`}
            >
              <span className="text-sm">{tab.icon}</span>
              <span className="truncate">{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Page content */}
      <main className="flex-1 pb-8">{children}</main>
    </div>
  );
}
