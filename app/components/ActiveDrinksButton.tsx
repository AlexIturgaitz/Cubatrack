"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cerrarBebida } from "@/app/actions/bebidas";

export type ActiveBebida = {
  id: string;
  tipo: string;
  base: string | null;
  mezcla: string | null;
  carga: string | null;
  hielo: boolean | null;
  created_at: string;
  grupo_id: string;
  grupos: {
    id: string;
    nombre: string;
    parent_id: string | null;
    parent_grupo: { id: string; nombre: string } | null;
  } | null;
};

const TIPO_EMOJI: Record<string, string> = {
  Combinado:     "🍹",
  Cerveza:       "🍺",
  Chupito:       "🥃",
  Vino:          "🍷",
  "Sin alcohol": "🥤",
};

function drinkName(b: ActiveBebida): string {
  if (b.tipo === "Combinado") {
    if (b.base && b.mezcla) return `${b.base} & ${b.mezcla}`;
    if (b.base)   return b.base;
    if (b.mezcla) return b.mezcla;
    return "Combinado";
  }
  if (b.tipo === "Cerveza") return b.base ?? "Cerveza";
  if (b.tipo === "Chupito") return b.base ? `Chupito de ${b.base}` : "Chupito";
  if (b.tipo === "Vino")    return b.base ?? "Vino";
  return b.tipo;
}

function elapsed(createdAt: string, now: number): string {
  const totalSecs = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 1000));
  const m = Math.floor(totalSecs / 60);
  if (m === 0) return `${totalSecs}s`;
  if (m < 60)  return `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

export default function ActiveDrinksButton({ bebidas }: { bebidas: ActiveBebida[] }) {
  const [open, setOpen]         = useState(false);
  const [now, setNow]           = useState(Date.now());
  const [pendingId, setPending] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const count = bebidas.length;

  // Refresca el timer cada 5 s cuando el modal está abierto
  useEffect(() => {
    if (!open) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, [open]);

  function handleFin(bebidaId: string) {
    setPending(bebidaId);
    startTransition(async () => {
      await cerrarBebida(bebidaId);
      router.refresh();
      setOpen(false);
      setPending(null);
    });
  }

  return (
    <>
      {/* Botón del header */}
      <button
        onClick={() => setOpen(true)}
        aria-label="Ver bebidas activas"
        className={`w-9 h-9 rounded-full bg-ct-amber flex items-center justify-center text-black font-black text-sm shrink-0 hover:opacity-90 transition-opacity${count > 0 ? " pulse-soft" : ""}`}
      >
        <span className={count > 0 ? "pulse-scale" : ""}>
          {count}
        </span>
      </button>

      {/* Bottom sheet overlay */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex flex-col justify-end"
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
        >
          <div className="bg-ct-bg rounded-t-2xl w-full max-w-sm mx-auto flex flex-col overflow-hidden"
               style={{ maxHeight: "85dvh" }}>

            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1 shrink-0">
              <div className="w-10 h-1 rounded-full bg-ct-border" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-ct-border shrink-0">
              <div>
                <p className="text-ct-text font-bold">Bebidas activas</p>
                <p className="text-ct-muted text-xs mt-0.5">
                  {count === 0 ? "Ninguna en curso" : `${count} en curso`}
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-ct-elevated flex items-center justify-center text-ct-muted hover:text-ct-text transition-colors text-xl leading-none"
              >
                ×
              </button>
            </div>

            {/* Lista */}
            <div className="overflow-y-auto flex-1 px-4 py-4 flex flex-col gap-3"
                 style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
              {count === 0 ? (
                <p className="text-ct-muted text-sm text-center py-10">
                  No tienes bebidas activas ahora mismo 🍃
                </p>
              ) : (
                bebidas.map((b) => {
                  const grupo = b.grupos;
                  const padre = grupo?.parent_grupo;
                  const grupoLabel = padre
                    ? `${padre.nombre} › ${grupo?.nombre}`
                    : grupo?.nombre ?? "—";

                  return (
                    <div
                      key={b.id}
                      className="bg-ct-surface border border-ct-border rounded-2xl p-4 flex items-center gap-3"
                    >
                      <div className="w-11 h-11 rounded-xl bg-ct-elevated flex items-center justify-center text-2xl shrink-0">
                        {TIPO_EMOJI[b.tipo] ?? "🍸"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-ct-text font-semibold text-sm leading-tight">
                          {drinkName(b)}{b.hielo ? " 🧊" : ""}
                          {b.carga && (
                            <span className="text-ct-amber text-xs font-normal ml-1.5">
                              {b.carga === "Mucho" ? "🔥" : b.carga === "Poco" ? "💧" : "🏔️"} {b.carga}
                            </span>
                          )}
                        </p>
                        <p className="text-ct-muted text-xs mt-0.5 truncate">
                          📍 {grupoLabel}
                        </p>
                        <div className="flex items-center gap-x-1.5 gap-y-0.5 mt-1 flex-wrap">
                          <span className="text-xs text-ct-amber font-bold">
                            ⏱ {elapsed(b.created_at, now)}
                          </span>
                          <span className="text-ct-border text-xs">·</span>
                          <span className="text-ct-muted text-xs">
                            desde las{" "}
                            {new Date(b.created_at).toLocaleTimeString("es-ES", {
                              hour:   "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isPending && pendingId === b.id}
                        onClick={() => handleFin(b.id)}
                        className="flex items-center gap-1 text-xs font-semibold bg-ct-green/20 text-ct-green border border-ct-green/40 rounded-xl px-3 py-2 hover:bg-ct-green hover:text-black transition-colors shrink-0 disabled:opacity-40"
                      >
                        {isPending && pendingId === b.id ? "..." : "✓ Fin"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

          </div>
        </div>
      )}
    </>
  );
}
