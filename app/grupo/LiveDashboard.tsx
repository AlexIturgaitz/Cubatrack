"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const TIPO_EMOJI: Record<string, string> = {
  Combinado:     "🍹",
  Cerveza:       "🍺",
  Chupito:       "🥃",
  Vino:          "🍷",
  "Sin alcohol": "🥤",
};

function timeAgo(iso: string, now: number): string {
  const secs = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  const m = Math.floor(secs / 60);
  if (m < 1)  return "ahora";
  if (m < 60) return `hace ${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0 ? `hace ${h}h ${rem}m` : `hace ${h}h`;
}

export type LiveBebida = {
  id:         string;
  tipo:       string;
  base:       string | null;
  mezcla:     string | null;
  created_at: string;
  profiles:   { nickname: string } | null;
};

export type LiveGrupo = {
  id:      string;
  nombre:  string;
  activas: LiveBebida[];
};

export default function LiveDashboard({
  grupos,
  totalActivas,
  totalHoy,
}: {
  grupos:       LiveGrupo[];
  totalActivas: number;
  totalHoy:     number;
}) {
  const router = useRouter();
  const [now, setNow]         = useState(Date.now());
  const [flash, setFlash]     = useState(false);

  // ── Suscripción real-time ────────────────────────────────
  useEffect(() => {
    const supabase = createClient();
    const channel  = supabase
      .channel("bebidas-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bebidas" },
        () => {
          setFlash(true);
          setTimeout(() => setFlash(false), 600);
          router.refresh();
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [router]);

  // ── Timer para "Xm" ─────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  if (totalActivas === 0 && totalHoy === 0) return null;

  return (
    <div
      className={`bg-ct-surface border rounded-2xl overflow-hidden transition-colors duration-300 ${
        flash ? "border-ct-green/60" : "border-ct-border"
      }`}
    >
      {/* ── Cabecera ──────────────────────────────────────── */}
      <div className="px-4 py-3 flex items-center justify-between border-b border-ct-border">
        <div className="flex items-center gap-2">
          {/* Punto pulsante verde */}
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-ct-green opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-ct-green" />
          </span>
          <p className="text-ct-text font-bold text-sm">En vivo</p>
        </div>

        {/* Stats compactas */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="text-ct-amber font-bold text-sm">{totalActivas}</span>
            <span className="text-ct-muted text-xs">activas</span>
          </div>
          <div className="w-px h-3 bg-ct-border shrink-0" />
          <div className="flex items-center gap-1">
            <span className="text-ct-amber font-bold text-sm">{totalHoy}</span>
            <span className="text-ct-muted text-xs">últimas 24h</span>
          </div>
        </div>
      </div>

      {/* ── Grupos con bebidas activas ─────────────────────── */}
      {grupos.length === 0 ? (
        <div className="px-4 py-6 text-center">
          <p className="text-ct-muted text-sm">Nadie bebiendo ahora mismo 🍃</p>
        </div>
      ) : (
        <div className="divide-y divide-ct-border/40">
          {grupos.map((g) => (
            <div key={g.id} className="px-4 py-3 flex flex-col gap-2">
              {/* Nombre del grupo */}
              <p className="text-ct-muted text-[10px] font-semibold tracking-widest uppercase">
                📍 {g.nombre}
              </p>

              {/* Bebidas activas */}
              <div className="flex flex-col gap-1.5">
                {g.activas.map((b) => (
                  <div key={b.id} className="flex items-center gap-2.5">
                    <span className="text-lg leading-none shrink-0">
                      {TIPO_EMOJI[b.tipo] ?? "🍸"}
                    </span>
                    <span className="text-ct-text text-sm font-semibold flex-1 truncate">
                      {b.profiles?.nickname ?? "?"}
                    </span>
                    <span className="text-ct-amber text-xs font-bold shrink-0">
                      {timeAgo(b.created_at, now)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
