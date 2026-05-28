"use client";

import { useState } from "react";
import LocalTime from "./LocalTime";

const PREVIEW_COUNT = 3;

const TIPO_EMOJI: Record<string, string> = {
  Combinado:     "🍹",
  Cerveza:       "🍺",
  Chupito:       "🥃",
  Vino:          "🍷",
  "Sin alcohol": "🥤",
};

function drinkName(b: BebidaHistorial): string {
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

function duration(from: string, to: string): string {
  const totalSecs = Math.floor(
    (new Date(to).getTime() - new Date(from).getTime()) / 1000
  );
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  if (m < 60) return `${m}m ${s}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

export type BebidaHistorial = {
  id:         string;
  tipo:       string;
  base:       string | null;
  mezcla:     string | null;
  notas:      string | null;
  created_at: string;
  closed_at:  string | null;
  grupo_id:   string;
  profiles:   { nickname: string } | null;
};

function BebidaRow({
  b,
  isSubgrupo,
  nombreSubgrupo,
  grupoId,
}: {
  b:              BebidaHistorial;
  isSubgrupo:     boolean;
  nombreSubgrupo: Record<string, string>;
  grupoId:        string;
}) {
  return (
    <div className="px-4 py-3 flex items-center gap-3 opacity-70">
      <span className="text-lg leading-none shrink-0">
        {TIPO_EMOJI[b.tipo] ?? "🍸"}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <p className="text-ct-text font-semibold text-sm leading-tight">
            {drinkName(b)}
          </p>
          {b.created_at !== b.closed_at && (
            <span className="text-xs text-ct-green font-medium">
              ✓ {duration(b.created_at, b.closed_at!)}
            </span>
          )}
          {!isSubgrupo && b.grupo_id !== grupoId && nombreSubgrupo[b.grupo_id] && (
            <span className="text-xs bg-ct-blue/10 text-ct-blue px-1.5 py-0.5 rounded-full font-medium">
              {nombreSubgrupo[b.grupo_id]}
            </span>
          )}
        </div>
        <p className="text-ct-muted text-[11px] mt-0.5 flex items-center gap-1">
          <span>{b.profiles?.nickname ?? "?"}</span>
          <span className="text-ct-border">·</span>
          <LocalTime iso={b.created_at} full />
          {b.notas && (
            <>
              <span className="text-ct-border">·</span>
              <span className="truncate">{b.notas}</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

export default function HistorialBebidas({
  historial,
  isSubgrupo,
  nombreSubgrupo,
  grupoId,
}: {
  historial:      BebidaHistorial[];
  isSubgrupo:     boolean;
  nombreSubgrupo: Record<string, string>;
  grupoId:        string;
}) {
  const [expanded, setExpanded] = useState(false);

  if (historial.length === 0) return null;

  const preview  = historial.slice(0, PREVIEW_COUNT);
  const rest     = historial.slice(PREVIEW_COUNT);
  const hasMore  = rest.length > 0;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase px-1">
        Terminadas · {historial.length}
      </p>

      <div className="bg-ct-surface border border-ct-border rounded-2xl overflow-hidden divide-y divide-ct-border/50">
        {/* Siempre visibles: las 3 más recientes */}
        {preview.map((b) => (
          <BebidaRow
            key={b.id}
            b={b}
            isSubgrupo={isSubgrupo}
            nombreSubgrupo={nombreSubgrupo}
            grupoId={grupoId}
          />
        ))}

        {/* Resto: oculto hasta expandir */}
        {hasMore && expanded && rest.map((b) => (
          <BebidaRow
            key={b.id}
            b={b}
            isSubgrupo={isSubgrupo}
            nombreSubgrupo={nombreSubgrupo}
            grupoId={grupoId}
          />
        ))}

        {/* Botón ver más / ver menos */}
        {hasMore && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-center gap-2 text-ct-muted text-xs font-semibold hover:text-ct-amber hover:bg-ct-elevated transition-colors"
          >
            {expanded ? (
              <>
                <span className="inline-block rotate-180">▾</span>
                Ver menos
              </>
            ) : (
              <>
                <span>▾</span>
                Ver {rest.length} más
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
