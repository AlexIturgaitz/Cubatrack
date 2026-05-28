"use client";

import { useState } from "react";

const TIPO_EMOJI: Record<string, string> = {
  Combinado:     "🍹",
  Cerveza:       "🍺",
  Chupito:       "🥃",
  Vino:          "🍷",
  "Sin alcohol": "🥤",
};

function pluralTipo(tipo: string, count: number): string {
  if (count <= 1 || tipo === "Sin alcohol") return tipo;
  return tipo + "s";
}

export type GrupoDesglose = {
  grupoId:      string;
  grupoNombre:  string;
  parentNombre: string | null;
  total:        number;
  byTipo:       { tipo: string; count: number }[];
};

export default function DesgloseGrupos({
  desglose,
  total,
}: {
  desglose: GrupoDesglose[];
  total:    number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      {/* Botón toggle */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center justify-between w-full bg-ct-elevated border border-ct-border rounded-xl px-4 py-3 hover:border-ct-amber transition-colors group"
      >
        <div className="flex items-center gap-2">
          <span className="text-base">📊</span>
          <span className="text-ct-text text-sm font-semibold group-hover:text-ct-amber transition-colors">
            Desglose por grupo
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-ct-amber font-bold text-sm">{total}</span>
          <span className="text-ct-muted text-xs transition-transform duration-200" style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }}>
            ▾
          </span>
        </div>
      </button>

      {/* Lista de grupos */}
      {open && (
        <div className="bg-ct-surface border border-ct-border rounded-2xl overflow-hidden divide-y divide-ct-border/50">
          {desglose.length === 0 ? (
            <p className="text-ct-muted text-sm text-center py-6">Sin datos</p>
          ) : (
            desglose.map((g) => (
              <div key={g.grupoId} className="px-4 py-3 flex items-center gap-3">
                {/* Icono e identificador del grupo */}
                <div className="flex-1 min-w-0">
                  <p className="text-ct-text text-sm font-semibold leading-tight truncate">
                    {g.parentNombre ? (
                      <>
                        <span className="text-ct-muted font-normal">{g.parentNombre} › </span>
                        {g.grupoNombre}
                      </>
                    ) : (
                      g.grupoNombre
                    )}
                  </p>
                  {/* Chips de tipos */}
                  <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                    {g.byTipo.map(({ tipo, count }) => (
                      <span
                        key={tipo}
                        className="flex items-center gap-1.5 text-xs bg-ct-elevated border border-ct-border rounded-lg px-2 py-1"
                      >
                        <span>{TIPO_EMOJI[tipo] ?? "🍸"}</span>
                        <span className="text-ct-muted">{pluralTipo(tipo, count)}</span>
                        <span className="font-bold text-ct-amber">{count}</span>
                      </span>
                    ))}
                  </div>
                </div>
                {/* Total del grupo */}
                <span className="text-ct-amber font-black text-lg shrink-0">
                  {g.total}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
