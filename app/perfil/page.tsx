import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { logout } from "@/app/actions/auth";
import DesgloseGrupos, { type GrupoDesglose } from "./DesgloseGrupos";

const TIPO_EMOJI: Record<string, string> = {
  Combinado: "🍹",
  Cerveza: "🍺",
  Chupito: "🥃",
  Vino: "🍷",
  "Sin alcohol": "🥤",
};

function getInitials(nickname: string): string {
  const parts = nickname.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return nickname.slice(0, 2).toUpperCase();
}

function pluralTipo(tipo: string, count: number): string {
  if (count <= 1 || tipo === "Sin alcohol") return tipo;
  return tipo + "s";
}

function formatMedio(mins: number): string {
  const m = Math.floor(mins);
  const s = Math.round((mins - m) * 60);
  if (m < 60) return `${m}m ${s}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

function formatDuracion(startIso: string, endIso: string): string {
  const mins = (new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000;
  if (mins < 1) return "<1m";
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function formatFecha(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

export default async function PerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [profileRes, bebidasRes, membershipsRes] = await Promise.all([
    supabase.from("profiles").select("nickname").eq("id", user.id).single(),
    supabase
      .from("bebidas")
      .select("tipo, created_at, closed_at, grupo_id, grupos(id, nombre, parent_id)")
      .eq("autor_id", user.id),
    supabase
      .from("grupo_miembros")
      .select("grupo_id")
      .eq("user_id", user.id),
  ]);

  const nickname    = profileRes.data?.nickname ?? "?";
  const memberIds   = (membershipsRes.data ?? []).map((m) => m.grupo_id);
  const mesaCount   = memberIds.length;

  // Grupos cerrados o eliminados (soft delete) en los que el usuario es miembro
  type GrupoCerrado = {
    id: string; nombre: string; parent_id: string | null;
    created_at: string; closed_at: string | null; deleted_at: string | null;
  };
  let gruposCerrados: GrupoCerrado[] = [];
  if (memberIds.length > 0) {
    const { data } = await supabase
      .from("grupos")
      .select("id, nombre, parent_id, created_at, closed_at, deleted_at, abierta")
      .in("id", memberIds);
    gruposCerrados = ((data ?? []) as (GrupoCerrado & { abierta: boolean })[])
      .filter((g) => !g.abierta || g.deleted_at)
      .sort((a, b) => {
        const da = a.deleted_at ?? a.closed_at ?? a.created_at;
        const db = b.deleted_at ?? b.closed_at ?? b.created_at;
        return db.localeCompare(da);
      });
  }

  type RawBebida = {
    tipo: string; created_at: string; closed_at: string | null;
    grupo_id: string;
    grupos: { id: string; nombre: string; parent_id: string | null } | null;
  };
  const bebidas = (bebidasRes.data ?? []) as RawBebida[];

  // ── Stats por grupo (para el historial) ──────────────────
  type GrupoStats = { count: number; first: string; last: string };
  const statsPorGrupo = new Map<string, GrupoStats>();
  bebidas.forEach((b) => {
    if (!b.grupo_id) return;
    const s = statsPorGrupo.get(b.grupo_id) ?? { count: 0, first: b.created_at, last: b.created_at };
    s.count++;
    if (b.created_at < s.first) s.first = b.created_at;
    const end = b.closed_at ?? b.created_at;
    if (end > s.last) s.last = end;
    statsPorGrupo.set(b.grupo_id, s);
  });

  // ── Desglose por grupo ────────────────────────────────────
  const TIPOS_ORDER = ["Combinado", "Cerveza", "Chupito", "Vino", "Sin alcohol"];
  const grupoMap = new Map<string, { nombre: string; parentId: string | null; byTipo: Record<string, number> }>();

  bebidas.forEach((b) => {
    const g = b.grupos;
    if (!g) return;
    if (!grupoMap.has(b.grupo_id)) {
      grupoMap.set(b.grupo_id, { nombre: g.nombre, parentId: g.parent_id, byTipo: {} });
    }
    const entry = grupoMap.get(b.grupo_id)!;
    entry.byTipo[b.tipo] = (entry.byTipo[b.tipo] ?? 0) + 1;
  });

  const parentIds = [...new Set([...grupoMap.values()].map((g) => g.parentId).filter((x): x is string => !!x))];
  const parentNames: Record<string, string> = {};
  if (parentIds.length > 0) {
    const { data: parents } = await supabase.from("grupos").select("id, nombre").in("id", parentIds);
    parents?.forEach((p) => { parentNames[p.id] = p.nombre; });
  }

  const desglose: GrupoDesglose[] = [...grupoMap.entries()]
    .map(([grupoId, { nombre, parentId, byTipo }]) => ({
      grupoId,
      grupoNombre:  nombre,
      parentNombre: parentId ? (parentNames[parentId] ?? null) : null,
      total:        Object.values(byTipo).reduce((a, b) => a + b, 0),
      byTipo:       TIPOS_ORDER.filter((t) => (byTipo[t] ?? 0) > 0).map((t) => ({ tipo: t, count: byTipo[t] })),
    }))
    .sort((a, b) => b.total - a.total);

  const total = bebidas.length;
  const closed = bebidas.filter((b) => b.closed_at);
  const avgMins =
    closed.length > 0
      ? closed.reduce((sum, b) => {
          return (
            sum +
            (new Date(b.closed_at!).getTime() -
              new Date(b.created_at).getTime()) /
              60000
          );
        }, 0) / closed.length
      : null;

  const byTipo: Record<string, number> = {};
  bebidas.forEach((b) => {
    byTipo[b.tipo] = (byTipo[b.tipo] ?? 0) + 1;
  });
  const maxCount = Math.max(1, ...Object.values(byTipo));
  const tiposSorted = Object.entries(byTipo).sort((a, b) => b[1] - a[1]);

  return (
    <div className="px-4 py-6 flex flex-col gap-5">
      {/* Profile header */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-ct-amber/20 border border-ct-amber/30 flex items-center justify-center text-3xl shrink-0">
          🍸
        </div>
        <div>
          <p className="text-ct-text font-bold text-lg leading-tight">
            {nickname}
          </p>
          <p className="text-ct-muted text-xs mt-0.5">Estadísticas globales</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { value: String(total), label: "TOTAL" },
          { value: avgMins != null ? formatMedio(avgMins) : "—", label: "T. MEDIO" },
          { value: String(mesaCount), label: "GRUPOS" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-ct-elevated rounded-xl py-3 text-center"
          >
            <p className="text-ct-amber font-bold text-xl leading-none">
              {stat.value}
            </p>
            <p className="text-ct-muted text-[10px] mt-1 font-semibold tracking-wider">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* Desglose por grupo */}
      {total > 0 && <DesgloseGrupos desglose={desglose} total={total} />}

      {/* Por tipo */}
      {tiposSorted.length > 0 && (
        <div className="bg-ct-surface border border-ct-border rounded-2xl p-5 flex flex-col gap-4">
          <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase">
            Por tipo
          </p>
          <div className="flex flex-col gap-3">
            {tiposSorted.map(([tipo, count]) => (
              <div key={tipo} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{TIPO_EMOJI[tipo] ?? "🍸"}</span>
                    <span className="text-ct-text text-sm font-medium">{pluralTipo(tipo, count)}</span>
                  </div>
                  <span className="text-ct-amber font-bold text-sm">{count}</span>
                </div>
                <div className="h-1.5 bg-ct-elevated rounded-full overflow-hidden">
                  <div
                    className="h-full bg-ct-amber rounded-full transition-all"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {total === 0 && (
        <div className="flex flex-col items-center py-8 gap-3">
          <span className="text-4xl">📊</span>
          <p className="text-ct-muted text-sm text-center">
            Aún no has registrado bebidas.
            <br />
            ¡Empieza en una mesa!
          </p>
        </div>
      )}

      {/* Historial de sesiones */}
      {gruposCerrados.length > 0 && (
        <div className="bg-ct-surface border border-ct-border rounded-2xl overflow-hidden">
          <div className="px-5 py-3 border-b border-ct-border">
            <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase">
              Sesiones pasadas
            </p>
          </div>
          <div className="divide-y divide-ct-border/40">
            {gruposCerrados.map((g) => {
              const stats = statsPorGrupo.get(g.id);
              const fecha = formatFecha(g.closed_at ?? g.created_at);
              const duracion = stats ? formatDuracion(stats.first, stats.last) : null;
              return (
                <a
                  key={g.id}
                  href={`/grupo/${g.id}`}
                  className="flex items-center gap-3 px-5 py-3.5 hover:bg-ct-elevated transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-ct-elevated flex items-center justify-center text-xl shrink-0">
                    🍸
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="text-ct-text font-semibold text-sm leading-tight truncate">
                        {g.nombre}
                      </p>
                      {g.deleted_at && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-500/15 text-red-400 font-semibold shrink-0">
                          Eliminado
                        </span>
                      )}
                    </div>
                    <p className="text-ct-muted text-xs mt-0.5">
                      {stats
                        ? `${stats.count} bebida${stats.count !== 1 ? "s" : ""}${duracion ? ` · ${duracion}` : ""}`
                        : "Sin bebidas registradas"}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-ct-muted text-xs">{fecha}</p>
                    <p className="text-ct-amber text-xs font-bold mt-0.5">Ver resumen →</p>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      )}

      {/* Próximamente */}
      <div className="bg-ct-surface border border-ct-border rounded-2xl p-5 flex items-center gap-3">
        <span className="text-2xl">🚀</span>
        <p className="text-ct-muted text-xs leading-relaxed">
          Análisis de patrones semanales, tendencias y predicciones —{" "}
          <span className="text-ct-amber font-semibold">próximamente</span>
        </p>
      </div>

      {/* Logout */}
      <form action={logout} className="pt-2">
        <button
          type="submit"
          className="w-full rounded-xl border border-ct-border text-ct-muted py-3 text-sm font-medium hover:border-red-500/50 hover:text-red-400 transition-colors"
        >
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
