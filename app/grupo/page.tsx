import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import CreateGrupoForm from "./CreateGrupoForm";
import JoinGrupoForm from "./JoinGrupoForm";
import LiveDashboard, { type LiveBebida, type LiveGrupo } from "./LiveDashboard";

type GrupoFull = {
  id: string;
  nombre: string;
  abierta: boolean;
  deleted_at: string | null;
  created_at: string;
  bebidas: { closed_at: string | null }[] | null;
  grupo_miembros: { profiles: { nickname: string } | null }[] | null;
};

export default async function GrupoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: memberships } = await supabase
    .from("grupo_miembros")
    .select(
      `grupos(
        id, nombre, abierta, deleted_at, created_at,
        bebidas(closed_at),
        grupo_miembros(profiles(nickname))
      )`
    )
    .eq("user_id", user.id)
    .order("joined_at", { ascending: false });

  const grupos: GrupoFull[] = (memberships ?? [])
    .map((m) => m.grupos as unknown as GrupoFull | null)
    .filter((m): m is GrupoFull => m !== null && !m.deleted_at);

  // ── Live dashboard data ───────────────────────────────
  const grupoIds = grupos.map((g) => g.id);
  let liveGrupos:   LiveGrupo[] = [];
  let totalActivas  = 0;
  let totalHoy      = 0;

  if (grupoIds.length > 0) {
    const hace24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [activasRes, hoyRes] = await Promise.all([
      supabase
        .from("bebidas")
        .select("id, tipo, base, mezcla, created_at, grupo_id, profiles(nickname)")
        .in("grupo_id", grupoIds)
        .is("closed_at", null)
        .order("created_at", { ascending: true }),
      supabase
        .from("bebidas")
        .select("*", { count: "exact", head: true })
        .in("grupo_id", grupoIds)
        .gte("created_at", hace24h),
    ]);

    const activas = (activasRes.data ?? []) as (LiveBebida & { grupo_id: string })[];
    totalActivas  = activas.length;
    totalHoy      = hoyRes.count ?? 0;

    liveGrupos = grupos
      .map((g) => ({
        id:      g.id,
        nombre:  g.nombre,
        activas: activas.filter((b) => b.grupo_id === g.id),
      }))
      .filter((g) => g.activas.length > 0);
  }

  return (
    <div className="px-4 py-6 flex flex-col gap-5">

      {/* ── Live dashboard ──────────────────────────────── */}
      <LiveDashboard
        grupos={liveGrupos}
        totalActivas={totalActivas}
        totalHoy={totalHoy}
      />

      {grupos.length > 0 ? (
        <div className="flex flex-col gap-3">
          <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase px-1">
            Grupos activos
          </p>
          {grupos.map((grupo) => {
            const totalBebidas = grupo.bebidas?.length ?? 0;
            const activasBebidas =
              grupo.bebidas?.filter((b) => !b.closed_at).length ?? 0;
            const personas = grupo.grupo_miembros?.length ?? 0;
            const miembrosStr = (grupo.grupo_miembros ?? [])
              .map((m) => m.profiles?.nickname)
              .filter(Boolean)
              .slice(0, 3)
              .join(", ");
            const horaCreacion = new Date(grupo.created_at).toLocaleTimeString(
              "es-ES",
              { hour: "2-digit", minute: "2-digit" }
            );

            return (
              <Link
                key={grupo.id}
                href={`/grupo/${grupo.id}`}
                className={`bg-ct-surface rounded-2xl p-4 flex flex-col gap-3 transition-colors hover:border-ct-amber border ${
                  grupo.abierta ? "border-ct-amber/30" : "border-ct-border"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-ct-text font-bold text-base leading-tight">
                    {grupo.nombre}
                  </p>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-semibold shrink-0 ${
                      grupo.abierta
                        ? "bg-ct-green/20 text-ct-green"
                        : "bg-ct-muted/20 text-ct-muted"
                    }`}
                  >
                    {grupo.abierta ? "Abierto" : "Cerrado"}
                  </span>
                </div>
                <p className="text-ct-muted text-xs flex items-center gap-1.5">
                  <span>👥</span>
                  <span>
                    {miembrosStr || "—"} · {horaCreacion}
                  </span>
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: totalBebidas, label: "BEBIDAS" },
                    { value: activasBebidas, label: "ABIERTAS" },
                    { value: personas, label: "PERSONAS" },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="bg-ct-elevated rounded-xl py-2.5 text-center"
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
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center py-16 gap-3">
          <span className="text-5xl">🍹</span>
          <p className="text-ct-muted text-sm text-center">
            No tienes grupos activos.
            <br />
            Crea uno o únete con un código.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <CreateGrupoForm />
        <JoinGrupoForm />
      </div>
    </div>
  );
}
