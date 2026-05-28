import type { Metadata } from "next";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";
import AppShell from "./components/AppShell";
import type { ActiveBebida } from "./components/ActiveDrinksButton";

export const metadata: Metadata = {
  title: "CubaTrack",
  description: "Registra tus bebidas en grupo en tiempo real",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let grupoActualId: string | null = null;
  let activeBebidas: ActiveBebida[] = [];

  if (user) {
    const [grupoRes, activasRes] = await Promise.all([
      supabase
        .from("grupo_miembros")
        .select("grupo_id")
        .eq("user_id", user.id)
        .order("joined_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("bebidas")
        .select("id, tipo, base, mezcla, carga, hielo, created_at, grupo_id, grupos(id, nombre, parent_id)")
        .eq("autor_id", user.id)
        .is("closed_at", null)
        .order("created_at", { ascending: true }),
    ]);

    grupoActualId = grupoRes.data?.grupo_id ?? null;

    // Para subgrupos, resolvemos el nombre del grupo padre
    type RawGrupo  = { id: string; nombre: string; parent_id: string | null };
    type RawBebida = { id: string; tipo: string; base: string | null; mezcla: string | null; carga: string | null; hielo: boolean | null; created_at: string; grupo_id: string; grupos: RawGrupo | null };

    const rawActivas = (activasRes.data ?? []) as RawBebida[];
    const parentIds  = [...new Set(rawActivas.map((b) => b.grupos?.parent_id).filter((x): x is string => !!x))];

    const parentMap: Record<string, { id: string; nombre: string }> = {};
    if (parentIds.length > 0) {
      const { data: parents } = await supabase.from("grupos").select("id, nombre").in("id", parentIds);
      parents?.forEach((p) => { parentMap[p.id] = p; });
    }

    activeBebidas = rawActivas.map((b) => ({
      id:         b.id,
      tipo:       b.tipo,
      base:       b.base,
      mezcla:     b.mezcla,
      carga:      b.carga,
      hielo:      b.hielo,
      created_at: b.created_at,
      grupo_id:   b.grupo_id,
      grupos:     b.grupos
        ? { ...b.grupos, parent_grupo: b.grupos.parent_id ? (parentMap[b.grupos.parent_id] ?? null) : null }
        : null,
    }));
  }

  return (
    <html lang="es" className="h-full" suppressHydrationWarning>
      <body className="min-h-full bg-ct-bg text-ct-text">
        <AppShell activeBebidas={activeBebidas} grupoActualId={grupoActualId}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
