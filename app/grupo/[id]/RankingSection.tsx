"use client";

import { useState } from "react";

const TIPO_EMOJI: Record<string, string> = {
  Combinado:    "🍹",
  Cerveza:      "🍺",
  Chupito:      "🥃",
  Vino:         "🍷",
  "Sin alcohol":"🥤",
};

const MEDALS = ["🥇", "🥈", "🥉"];

function pluralTipo(tipo: string, count: number): string {
  if (count <= 1 || tipo === "Sin alcohol") return tipo;
  return tipo + "s";
}

export type RankingEntry = {
  nickname: string;
  total:    number;
  byTipo:   { tipo: string; count: number }[];
  tMedio:   string | null;
};

export default function RankingSection({ entries }: { entries: RankingEntry[] }) {
  const [open, setOpen] = useState(false);

  if (entries.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      {/* Header toggle */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full bg-ct-elevated border border-ct-border rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 hover:border-ct-amber transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <span className="text-xl">🏆</span>
          <div className="text-left">
            <p className="text-ct-text font-bold text-sm leading-tight">Ranking</p>
            <p className="text-ct-muted text-xs mt-0.5">{entries.length} personas</p>
          </div>
        </div>
        <span className={`text-ct-muted text-base transition-transform duration-200 shrink-0 ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>

      {open && (
        <div className="flex flex-col gap-2">
          {entries.map((entry, i) => (
            <div
              key={entry.nickname}
              className="bg-ct-surface border border-ct-border rounded-2xl p-3.5 flex flex-col gap-2.5"
            >
              {/* Cabecera: posición + nombre + total */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-lg leading-none shrink-0">
                    {i < 3 ? MEDALS[i] : `${i + 1}.`}
                  </span>
                  <p className="text-ct-text font-bold text-sm truncate">
                    {entry.nickname}
                  </p>
                </div>
                <span className="text-ct-amber font-bold text-sm shrink-0">
                  {entry.total} {entry.total === 1 ? "bebida" : "bebidas"}
                </span>
              </div>

              {/* Desglose por tipo + tiempo medio */}
              {entry.byTipo.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {entry.byTipo.map(({ tipo, count }) => (
                    <span
                      key={tipo}
                      className="flex items-center gap-1.5 text-xs bg-ct-elevated border border-ct-border rounded-lg px-2 py-1"
                    >
                      <span>{TIPO_EMOJI[tipo]}</span>
                      <span className="text-ct-muted">{pluralTipo(tipo, count)}</span>
                      <span className="font-bold text-ct-amber">{count}</span>
                    </span>
                  ))}
                  {entry.tMedio && (
                    <span className="flex items-center gap-1 text-xs bg-ct-elevated border border-ct-border rounded-lg px-2 py-1 text-ct-muted">
                      <span>⏱</span>
                      <span className="font-medium text-ct-text">{entry.tMedio}</span>
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-ct-muted text-xs">Sin bebidas aún</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
