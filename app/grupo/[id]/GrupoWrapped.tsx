import Link from "next/link";

const TIPO_EMOJI: Record<string, string> = {
  Combinado:     "🍹",
  Cerveza:       "🍺",
  Chupito:       "🥃",
  Vino:          "🍷",
  "Sin alcohol": "🥤",
};
const MEDALS = ["🥇", "🥈", "🥉"];

type Bebida = {
  id:         string;
  tipo:       string;
  base:       string | null;
  mezcla:     string | null;
  created_at: string;
  closed_at:  string | null;
  grupo_id:   string;
  autor_id:   string;
  profiles:   { nickname: string } | null;
};

type RankingEntry = {
  nickname: string;
  total:    number;
  byTipo:   { tipo: string; count: number }[];
};

type Subgrupo = { id: string; nombre: string };

// ── Helpers ─────────────────────────────────────────────────

function formatDuracion(ms: number): string {
  const totalMin = Math.floor(ms / 60000);
  if (totalMin < 60) return `${totalMin}m`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function horaPico(bebidas: Bebida[]): { hora: string; count: number } | null {
  if (bebidas.length === 0) return null;
  const counts: Record<number, number> = {};
  bebidas.forEach((b) => {
    const h = new Date(b.created_at).getHours();
    counts[h] = (counts[h] ?? 0) + 1;
  });
  const [hora, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return { hora: `${hora}:00`, count };
}

function bebidaEstrella(bebidas: Bebida[]): { label: string; count: number } | null {
  if (bebidas.length === 0) return null;
  const counts: Record<string, number> = {};
  bebidas.forEach((b) => {
    const key = b.base
      ? b.mezcla
        ? `${b.base} & ${b.mezcla}`
        : b.base
      : b.tipo;
    counts[key] = (counts[key] ?? 0) + 1;
  });
  const [label, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return { label, count };
}

function pluralTipo(tipo: string, count: number): string {
  if (count <= 1 || tipo === "Sin alcohol") return tipo;
  return tipo + "s";
}

// ── Component ───────────────────────────────────────────────

export default function GrupoWrapped({
  grupoId,
  grupoNombre,
  parentData,
  bebidas,
  miembrosCount,
  subgrupos,
  ranking,
  nombreSubgrupo,
}: {
  grupoId:        string;
  grupoNombre:    string;
  parentData:     { id: string; nombre: string } | null;
  bebidas:        Bebida[];
  miembrosCount:  number;
  subgrupos:      Subgrupo[];
  ranking:        RankingEntry[];
  nombreSubgrupo: Record<string, string>;
}) {
  const total      = bebidas.length;
  const topTres    = ranking.slice(0, 3);
  const estrella   = bebidaEstrella(bebidas);
  const pico       = horaPico(bebidas);

  // Duración: de la primera bebida a la última cerrada
  const timestamps = bebidas.map((b) => new Date(b.created_at).getTime());
  const closes     = bebidas.map((b) => b.closed_at ? new Date(b.closed_at).getTime() : 0);
  const inicio     = timestamps.length > 0 ? Math.min(...timestamps) : null;
  const fin        = closes.filter(Boolean).length > 0 ? Math.max(...closes) : null;
  const duracion   = inicio && fin ? formatDuracion(fin - inicio) : null;

  // Conteo por subgrupo
  const countBySubgrupo: Record<string, number> = {};
  bebidas.forEach((b) => {
    if (b.grupo_id !== grupoId) {
      countBySubgrupo[b.grupo_id] = (countBySubgrupo[b.grupo_id] ?? 0) + 1;
    }
  });
  const subgruposConData = subgrupos.filter((s) => (countBySubgrupo[s.id] ?? 0) > 0);

  return (
    <div className="flex flex-col gap-5">

      {/* Breadcrumb subgrupo */}
      {parentData && (
        <Link
          href={`/grupo/${parentData.id}`}
          className="flex items-center gap-2.5 w-fit bg-ct-elevated border border-ct-border rounded-xl px-3 py-2 hover:border-ct-amber hover:text-ct-amber transition-colors group"
        >
          <span className="text-ct-muted group-hover:text-ct-amber transition-colors text-base leading-none">←</span>
          <div className="flex flex-col leading-tight">
            <span className="text-ct-muted text-[10px] font-semibold tracking-widest uppercase group-hover:text-ct-amber transition-colors">Volver a</span>
            <span className="text-ct-text text-sm font-bold group-hover:text-ct-amber transition-colors">{parentData.nombre}</span>
          </div>
        </Link>
      )}

      {/* Header celebratorio */}
      <div className="bg-gradient-to-b from-ct-amber/15 to-ct-surface border border-ct-amber/40 rounded-2xl p-5 flex flex-col gap-1 text-center">
        <span className="text-4xl">🎊</span>
        <p className="text-ct-amber font-black text-xl tracking-tight mt-1">{grupoNombre}</p>
        <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase mt-0.5">
          Resumen de la noche
        </p>
      </div>

      {/* Stats principales */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { value: String(total),         label: "🍹 COPAS"    },
          { value: duracion ?? "—",        label: "⏱ DURACIÓN" },
          { value: String(miembrosCount),  label: "👥 PERSONAS" },
        ].map((s) => (
          <div key={s.label} className="bg-ct-elevated rounded-xl py-4 text-center">
            <p className="text-ct-amber font-black text-xl leading-none">{s.value}</p>
            <p className="text-ct-muted text-[10px] mt-1.5 font-semibold tracking-wider">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Ranking top 3 */}
      {topTres.length > 0 && (
        <div className="bg-ct-surface border border-ct-border rounded-2xl p-5 flex flex-col gap-4">
          <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase">🏆 Ranking</p>
          <div className="flex flex-col gap-3">
            {topTres.map((entry, i) => (
              <div key={entry.nickname} className="flex items-center gap-3">
                <span className="text-xl leading-none shrink-0">{MEDALS[i]}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-ct-text font-bold text-sm truncate">{entry.nickname}</p>
                  <div className="flex gap-1.5 mt-1 flex-wrap">
                    {entry.byTipo.map(({ tipo, count }) => (
                      <span
                        key={tipo}
                        className="flex items-center gap-1 text-xs bg-ct-elevated border border-ct-border rounded-lg px-2 py-0.5"
                      >
                        <span>{TIPO_EMOJI[tipo]}</span>
                        <span className="text-ct-muted">{pluralTipo(tipo, count)}</span>
                        <span className="font-bold text-ct-amber">{count}</span>
                      </span>
                    ))}
                  </div>
                </div>
                <span className="text-ct-amber font-black text-lg shrink-0">{entry.total}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bebida estrella + Hora pico */}
      <div className="grid grid-cols-2 gap-3">
        {estrella && (
          <div className="bg-ct-surface border border-ct-border rounded-2xl p-4 flex flex-col gap-2">
            <p className="text-ct-muted text-[10px] font-semibold tracking-widest uppercase">
              🍹 Más pedida
            </p>
            <p className="text-ct-text font-bold text-sm leading-tight">{estrella.label}</p>
            <p className="text-ct-amber font-black text-2xl leading-none">{estrella.count}
              <span className="text-ct-muted text-xs font-normal ml-1">veces</span>
            </p>
          </div>
        )}
        {pico && (
          <div className="bg-ct-surface border border-ct-border rounded-2xl p-4 flex flex-col gap-2">
            <p className="text-ct-muted text-[10px] font-semibold tracking-widest uppercase">
              ⏰ Hora pico
            </p>
            <p className="text-ct-text font-bold text-sm leading-tight">Las {pico.hora}</p>
            <p className="text-ct-amber font-black text-2xl leading-none">{pico.count}
              <span className="text-ct-muted text-xs font-normal ml-1">copas</span>
            </p>
          </div>
        )}
      </div>

      {/* Por subgrupo (solo si hay) */}
      {subgruposConData.length > 0 && (
        <div className="bg-ct-surface border border-ct-border rounded-2xl p-5 flex flex-col gap-4">
          <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase">
            📍 Por subgrupo
          </p>
          <div className="flex flex-col gap-2">
            {subgruposConData.map((s) => (
              <Link
                key={s.id}
                href={`/grupo/${s.id}`}
                className="flex items-center justify-between hover:text-ct-amber transition-colors group"
              >
                <span className="text-ct-text text-sm font-semibold group-hover:text-ct-amber transition-colors">
                  {s.nombre}
                </span>
                <span className="text-ct-amber font-black text-lg">
                  {countBySubgrupo[s.id]}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
