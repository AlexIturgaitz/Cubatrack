import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { finalizarBebida } from "@/app/actions/bebidas";
import AddBebidaForm from "./AddBebidaForm";
import InviteButton from "./InviteButton";
import LocalTime from "./LocalTime";
import EliminarGrupoButton from "./EliminarGrupoButton";
import CreateSubgrupoForm from "./CreateSubgrupoForm";
import EditarGrupoForm from "./EditarGrupoForm";
import RankingSection, { type RankingEntry } from "./RankingSection";
import QuickAddButtons from "./QuickAddButtons";
import HistorialBebidas, { type BebidaHistorial } from "./HistorialBebidas";
import GrupoWrapped from "./GrupoWrapped";
import CerrarGrupoButton from "./CerrarGrupoButton";
import SalirGrupoButton from "./SalirGrupoButton";

type Grupo = {
  id: string;
  nombre: string;
  codigo: string;
  abierta: boolean;
  parent_id: string | null;
  creador_id: string;
  fecha_inicio: string | null;
  closed_at: string | null;
};

type Subgrupo = { id: string; nombre: string; abierta: boolean };

type Bebida = {
  id: string;
  grupo_id: string;
  tipo: string;
  base: string | null;
  mezcla: string | null;
  carga: string | null;
  hielo: boolean | null;
  notas: string | null;
  created_at: string;
  closed_at: string | null;
  autor_id: string;
  profiles: { nickname: string } | null;
};

const TIPO_EMOJI: Record<string, string> = {
  Combinado: "🍹",
  Cerveza:   "🍺",
  Chupito:   "🥃",
  Vino:      "🍷",
  "Sin alcohol": "🥤",
};

function drinkName(b: Bebida): string {
  if (b.tipo === "Combinado") {
    if (b.base && b.mezcla) return `${b.base} & ${b.mezcla}`;
    if (b.base) return b.base;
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

function calcMedio(bebidas: Bebida[]): string | null {
  const closed = bebidas.filter((b) => b.closed_at);
  if (closed.length === 0) return null;
  const avg =
    closed.reduce(
      (s, b) =>
        s + (new Date(b.closed_at!).getTime() - new Date(b.created_at).getTime()) / 60000,
      0
    ) / closed.length;
  const m = Math.floor(avg);
  const s = Math.round((avg - m) * 60);
  return `${m}m ${s}s`;
}

export default async function GrupoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: rawGrupo } = await supabase
    .from("grupos")
    .select("id, nombre, codigo, abierta, parent_id, creador_id, fecha_inicio, closed_at")
    .eq("id", id)
    .single();

  if (!rawGrupo) redirect("/grupo");
  const grupo = rawGrupo as Grupo;

  const isSubgrupo = grupo.parent_id != null;
  const isCreador  = grupo.creador_id === user!.id;

  // ── Parallel fetches ─────────────────────────────────
  const [miembrosRes, subgruposRes, parentRes, misGruposRes] = await Promise.all([
    // Members live on the top-level group
    supabase
      .from("grupo_miembros")
      .select("user_id, profiles(nickname)")
      .eq("grupo_id", isSubgrupo ? grupo.parent_id! : id)
      .order("joined_at", { ascending: true }),

    // Subgroups (only relevant for parent groups)
    !isSubgrupo
      ? supabase
          .from("grupos")
          .select("id, nombre, abierta")
          .eq("parent_id", id)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] as Subgrupo[] }),

    // Parent info (only for subgroups)
    isSubgrupo
      ? supabase
          .from("grupos")
          .select("id, nombre, codigo")
          .eq("id", grupo.parent_id!)
          .single()
      : Promise.resolve({ data: null }),

    // Other groups the current user belongs to (for "add to more groups")
    supabase
      .from("grupo_miembros")
      .select("grupo_id, grupos(id, nombre)")
      .eq("user_id", user!.id)
      .neq("grupo_id", id),
  ]);

  const miembros   = (miembrosRes.data   ?? []) as { user_id: string; profiles: unknown }[];
  const subgrupos  = (subgruposRes.data  ?? []) as Subgrupo[];
  const parentData = parentRes.data as { id: string; nombre: string; codigo: string } | null;

  type OtroGrupo = { id: string; nombre: string };
  const otrosGrupos = (misGruposRes.data ?? [])
    .map((m) => (m as unknown as { grupos: OtroGrupo | null }).grupos)
    .filter((g): g is OtroGrupo => {
      if (!g) return false;
      if (g.id === id) return false;                              // el grupo actual
      if (isSubgrupo && g.id === grupo.parent_id) return false;  // el padre si somos subgrupo
      return true;
    });

  // ── Bebidas (needs subgrupo IDs) ──────────────────────
  const subgrupoIds  = subgrupos.map((s) => s.id);
  const allGrupoIds  = [id, ...subgrupoIds];

  const { data: rawBebidas } = await supabase
    .from("bebidas")
    .select("*, profiles(nickname)")
    .in("grupo_id", allGrupoIds)
    .order("created_at", { ascending: false });

  const bebidas  = (rawBebidas ?? []) as Bebida[];
  const activas  = bebidas.filter((b) => !b.closed_at);
  const historial = bebidas.filter((b) => b.closed_at);

  const userId       = user!.id;
  const tMedio       = calcMedio(bebidas);
  const miembrosStr  = miembros
    .map((m) => (m.profiles as unknown as { nickname: string } | null)?.nickname)
    .filter(Boolean)
    .join(", ");

  // Count per subgroup (for subgroup cards)
  const countBySubgrupo: Record<string, number> = {};
  bebidas.forEach((b) => {
    countBySubgrupo[b.grupo_id] = (countBySubgrupo[b.grupo_id] ?? 0) + 1;
  });

  // ── Ranking ──────────────────────────────────────────
  const TIPOS_ORDER = ["Combinado", "Cerveza", "Chupito", "Vino", "Sin alcohol"];
  const TIPOS_CRONOMETRADOS = ["Combinado", "Cerveza", "Vino"];

  const miembroMap = new Map<string, string>(); // user_id → nickname
  miembros.forEach((m) => {
    const nick = (m.profiles as unknown as { nickname: string } | null)?.nickname;
    if (nick) miembroMap.set(m.user_id, nick);
  });

  const ranking: RankingEntry[] = Array.from(miembroMap.entries())
    .map(([uid, nickname]) => {
      const misB = bebidas.filter((b) => b.autor_id === uid);

      const cuentas: Record<string, number> = {};
      misB.forEach((b) => { cuentas[b.tipo] = (cuentas[b.tipo] ?? 0) + 1; });

      const byTipo = TIPOS_ORDER
        .filter((t) => (cuentas[t] ?? 0) > 0)
        .map((t) => ({ tipo: t, count: cuentas[t] }));

      const tMedioEntry = calcMedio(
        misB.filter((b) => TIPOS_CRONOMETRADOS.includes(b.tipo))
      );

      return { nickname, total: misB.length, byTipo, tMedio: tMedioEntry };
    })
    .sort((a, b) => {
      const aC = a.byTipo.find((t) => t.tipo === "Combinado")?.count ?? 0;
      const bC = b.byTipo.find((t) => t.tipo === "Combinado")?.count ?? 0;
      if (bC !== aC) return bC - aC;
      return b.total - a.total;
    });

  // Subgrupo name map (for drink badges in parent view)
  const nombreSubgrupo: Record<string, string> = {};
  subgrupos.forEach((s) => { nombreSubgrupo[s.id] = s.nombre; });

  // ── Grupo cerrado → mostrar wrapped ──────────────────────
  if (!grupo.abierta) {
    const rootGrupoId = isSubgrupo ? grupo.parent_id! : id;
    return (
      <div className="px-4 py-8 flex flex-col gap-5">
        <GrupoWrapped
          grupoId={id}
          grupoNombre={grupo.nombre}
          parentData={parentData}
          bebidas={bebidas}
          miembrosCount={miembros.length}
          subgrupos={subgrupos}
          ranking={ranking}
          nombreSubgrupo={nombreSubgrupo}
        />
        <div className="flex flex-col gap-2 pt-2">
          {isCreador && (
            <EliminarGrupoButton
              grupoId={id}
              redirectTo={isSubgrupo ? `/grupo/${grupo.parent_id}` : "/grupo"}
              esSubgrupo={isSubgrupo}
            />
          )}
          {!isCreador && (
            <SalirGrupoButton
              grupoId={rootGrupoId}
              esSubgrupo={isSubgrupo}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-8 flex flex-col gap-7">

      {/* ── Grupo header ─────────────────────────── */}
      <div className="flex flex-col gap-4">
        {/* Breadcrumb for subgroups */}
        {isSubgrupo && parentData && (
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

        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-ct-text leading-tight">
              {grupo.nombre}
            </h1>
            <p className="text-ct-muted text-xs mt-0.5 flex items-center gap-1">
              <span>👥</span>
              <span className="truncate">{miembrosStr || "—"}</span>
            </p>
            {grupo.closed_at && (
              <p className="text-ct-muted text-xs mt-1 flex items-center gap-1.5">
                <span>📅</span>
                <span>Hasta el</span>
                <LocalTime iso={grupo.closed_at} dateOnly />
              </p>
            )}
          </div>
          <InviteButton codigo={isSubgrupo && parentData ? parentData.codigo : grupo.codigo} />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { value: String(bebidas.length), label: "🍹 COPAS" },
            { value: String(activas.length), label: "🔴 BEBIENDO" },
            { value: tMedio ?? "—",          label: "⏱ T. MEDIO" },
          ].map((stat) => (
            <div key={stat.label} className="bg-ct-elevated rounded-xl py-4 text-center">
              <p className="text-ct-amber font-bold text-xl leading-none">{stat.value}</p>
              <p className="text-ct-muted text-[10px] mt-1.5 font-semibold tracking-wider">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Acceso rápido ────────────────────────── */}
      <QuickAddButtons grupoId={id} />

      {/* ── Añadir bebida ────────────────────────── */}
      <AddBebidaForm grupoId={id} otrosGrupos={otrosGrupos} />

      {/* ── Bebiendo ahora ───────────────────────── */}
      {activas.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase px-1">
            Bebiendo ahora
          </p>
          {activas.map((b) => (
            <div
              key={b.id}
              className="bg-ct-surface border border-ct-border rounded-2xl p-5 flex items-center gap-4"
            >
              <div className="w-11 h-11 rounded-xl bg-ct-elevated flex items-center justify-center text-2xl shrink-0">
                {TIPO_EMOJI[b.tipo] ?? "🍸"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-ct-text font-semibold text-sm leading-tight">
                    {drinkName(b)}
                    {b.hielo ? " 🧊" : ""}
                  </p>
                  {b.carga && (
                    <span className="text-xs font-medium text-ct-amber">
                      {b.carga === "Mucho" ? "🔥" : b.carga === "Poco" ? "💧" : "🏔️"} {b.carga}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  <span className="text-xs bg-ct-green/20 text-ct-green px-1.5 py-0.5 rounded-full font-medium">
                    Activa
                  </span>
                  {/* Subgrupo badge (solo en vista padre) */}
                  {!isSubgrupo && b.grupo_id !== id && nombreSubgrupo[b.grupo_id] && (
                    <span className="text-xs bg-ct-blue/20 text-ct-blue px-1.5 py-0.5 rounded-full font-medium">
                      {nombreSubgrupo[b.grupo_id]}
                    </span>
                  )}
                  <span className="text-ct-muted text-xs">
                    Abierta a las <LocalTime iso={b.created_at} />
                  </span>
                </div>
                {b.notas && (
                  <p className="text-ct-muted text-xs mt-0.5 truncate">{b.notas}</p>
                )}
              </div>
              {b.autor_id === userId && (
                <form action={finalizarBebida}>
                  <input type="hidden" name="bebidaId" value={b.id} />
                  <input type="hidden" name="grupoId"  value={id} />
                  <button
                    type="submit"
                    className="flex items-center gap-1 text-xs font-semibold bg-ct-green/20 text-ct-green border border-ct-green/40 rounded-xl px-3 py-2 hover:bg-ct-green hover:text-black transition-colors shrink-0"
                  >
                    ✓ Fin
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Subgrupos (solo en grupo padre) ──────── */}
      {!isSubgrupo && (
        <div className="flex flex-col gap-3">
          <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase px-1">
            Subgrupos
            {subgrupos.length > 0 && ` · ${subgrupos.length}`}
          </p>

          {subgrupos.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              {subgrupos.map((s) => (
                <Link
                  key={s.id}
                  href={`/grupo/${s.id}`}
                  className="bg-ct-surface border border-ct-border rounded-xl p-4 flex flex-col gap-1.5 hover:border-ct-amber transition-colors"
                >
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-ct-text font-semibold text-sm truncate">{s.nombre}</p>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold shrink-0 ${
                      s.abierta ? "bg-ct-green/20 text-ct-green" : "bg-ct-muted/20 text-ct-muted"
                    }`}>
                      {s.abierta ? "Abierto" : "Cerrado"}
                    </span>
                  </div>
                  <p className="text-ct-amber text-xs font-bold">
                    {countBySubgrupo[s.id] ?? 0} bebidas
                  </p>
                </Link>
              ))}
            </div>
          )}

          {isCreador && (
            <CreateSubgrupoForm parentId={id} />
          )}
        </div>
      )}

      {/* ── Terminadas ───────────────────────────── */}
      <HistorialBebidas
        historial={historial as BebidaHistorial[]}
        isSubgrupo={isSubgrupo}
        nombreSubgrupo={nombreSubgrupo}
        grupoId={id}
      />

      {/* ── Ranking ──────────────────────────────────── */}
      <RankingSection entries={ranking} />

      {/* ── Salir del grupo (solo no-creadores) ────────────────── */}
      {!isCreador && (
        <div className="pt-2">
          <SalirGrupoButton
            grupoId={isSubgrupo ? grupo.parent_id! : id}
            esSubgrupo={isSubgrupo}
          />
        </div>
      )}

      {/* ── Editar / Cerrar / Eliminar grupo (solo el creador) ─── */}
      {isCreador && (
        <div className="flex flex-col gap-2 pt-2">
          <CerrarGrupoButton
            grupoId={id}
            hasSubgrupos={subgrupos.length > 0}
          />
          <EditarGrupoForm
            grupoId={id}
            nombre={grupo.nombre}
            fechaFin={grupo.closed_at}
          />
          <EliminarGrupoButton
            grupoId={id}
            redirectTo={isSubgrupo ? `/grupo/${grupo.parent_id}` : "/grupo"}
            esSubgrupo={isSubgrupo}
          />
        </div>
      )}
    </div>
  );
}
