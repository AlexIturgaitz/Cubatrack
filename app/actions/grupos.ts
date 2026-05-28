"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type GrupoState     = { error?: string } | undefined;
export type GrupoEditState = { error?: string; success?: boolean } | undefined;

export async function crearGrupo(
  state: GrupoState,
  formData: FormData
): Promise<GrupoState> {
  const nombre   = (formData.get("nombre")   as string)?.trim();
  const fechaFin = (formData.get("fechaFin") as string) || null;

  if (!nombre || nombre.length < 2) {
    return { error: "El nombre debe tener al menos 2 caracteres" };
  }

  const supabase = await createClient();
  const { data: grupoId, error } = await supabase.rpc("crear_grupo", {
    p_nombre: nombre,
  });

  if (error) {
    console.error("[crearGrupo] Supabase error:", JSON.stringify(error));
    return { error: "Error al crear el grupo. Inténtalo de nuevo" };
  }

  // Guardar fecha de fin si se especificó
  if (grupoId && fechaFin) {
    await supabase
      .from("grupos")
      .update({ closed_at: fechaFin })
      .eq("id", grupoId);
  }

  redirect(`/grupo/${grupoId}`);
}

export async function unirseAGrupo(
  state: GrupoState,
  formData: FormData
): Promise<GrupoState> {
  const rawCodigo = (formData.get("codigo") as string)?.trim();

  if (!rawCodigo) {
    return { error: "Introduce el código del grupo" };
  }

  const supabase = await createClient();
  const { data: grupoId, error } = await supabase.rpc("unirse_a_grupo", {
    p_codigo: rawCodigo.toUpperCase(),
  });

  if (error) {
    if (error.message.includes("Grupo no encontrado")) {
      return { error: "Código incorrecto o grupo cerrado" };
    }
    return { error: "Error al unirse. Inténtalo de nuevo" };
  }

  redirect(`/grupo/${grupoId}`);
}

export async function crearSubgrupo(
  state: GrupoState,
  formData: FormData
): Promise<GrupoState> {
  const parentId = formData.get("parentId")    as string;
  const nombre   = (formData.get("nombre")    as string)?.trim();
  const fechaFin = (formData.get("fechaFin") as string) || null;

  if (!nombre || nombre.length < 2) {
    return { error: "El nombre debe tener al menos 2 caracteres" };
  }

  const supabase = await createClient();
  const { data: subgrupoId, error } = await supabase.rpc("crear_subgrupo", {
    p_parent_id: parentId,
    p_nombre:    nombre,
  });

  if (error) {
    console.error("[crearSubgrupo] Supabase error:", JSON.stringify(error));
    if (error.message.includes("Solo el creador")) {
      return { error: "Solo el creador puede añadir subgrupos" };
    }
    return { error: "Error al crear el subgrupo" };
  }

  // Guardar fecha de fin si se especificó
  if (subgrupoId && fechaFin) {
    await supabase
      .from("grupos")
      .update({ closed_at: fechaFin })
      .eq("id", subgrupoId);
  }

  redirect(`/grupo/${parentId}`);
}

export async function editarGrupo(
  state: GrupoEditState,
  formData: FormData
): Promise<GrupoEditState> {
  const grupoId  = formData.get("grupoId")  as string;
  const nombre   = (formData.get("nombre")  as string)?.trim();
  const fechaFin = (formData.get("fechaFin") as string) || null;

  if (!nombre || nombre.length < 2) {
    return { error: "El nombre debe tener al menos 2 caracteres" };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const { error } = await supabase
    .from("grupos")
    .update({ nombre, closed_at: fechaFin })
    .eq("id", grupoId)
    .eq("creador_id", user.id);

  if (error) {
    console.error("[editarGrupo] Supabase error:", JSON.stringify(error));
    return { error: "Error al guardar los cambios" };
  }

  revalidatePath(`/grupo/${grupoId}`);
  return { success: true };
}

export async function cerrarGrupo(formData: FormData): Promise<void> {
  const grupoId = formData.get("grupoId") as string;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  // Verificar que es el creador
  const { data: grupo } = await supabase
    .from("grupos")
    .select("creador_id, parent_id")
    .eq("id", grupoId)
    .single();
  if (!grupo || grupo.creador_id !== user.id) return;

  // Si es grupo padre, obtener subgrupos para cerrarlos también
  const subgrupoIds: string[] = [];
  if (!grupo.parent_id) {
    const { data: subs } = await supabase
      .from("grupos")
      .select("id")
      .eq("parent_id", grupoId);
    subs?.forEach((s) => subgrupoIds.push(s.id));
  }

  const allIds = [grupoId, ...subgrupoIds];

  // Cerrar todas las bebidas activas
  await supabase
    .from("bebidas")
    .update({ closed_at: new Date().toISOString() })
    .in("grupo_id", allIds)
    .is("closed_at", null);

  // Marcar grupo(s) como cerrados
  await supabase
    .from("grupos")
    .update({ abierta: false })
    .in("id", allIds);

  revalidatePath("/", "layout");
  redirect(`/grupo/${grupoId}`);
}

export async function salirDelGrupo(formData: FormData): Promise<void> {
  const grupoId = formData.get("grupoId") as string;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { error, count } = await supabase
    .from("grupo_miembros")
    .delete({ count: "exact" })
    .eq("grupo_id", grupoId)
    .eq("user_id", user.id);

  console.log("[salirDelGrupo] grupoId:", grupoId, "user:", user.id, "deleted:", count, "error:", error);

  revalidatePath("/", "layout");
  redirect("/grupo");
}

export async function eliminarGrupo(formData: FormData): Promise<void> {
  const grupoId    = formData.get("grupoId")    as string;
  const redirectTo = formData.get("redirectTo") as string || "/grupo";

  const supabase = await createClient();

  // Obtener subgrupos para cerrarlos también
  const { data: subs } = await supabase
    .from("grupos")
    .select("id")
    .eq("parent_id", grupoId);
  const allIds = [grupoId, ...(subs ?? []).map((s) => s.id)];

  // Cerrar bebidas activas que queden
  await supabase
    .from("bebidas")
    .update({ closed_at: new Date().toISOString() })
    .in("grupo_id", allIds)
    .is("closed_at", null);

  // Soft delete: marcar como eliminado y cerrado (no borrar la fila)
  await supabase
    .from("grupos")
    .update({ deleted_at: new Date().toISOString(), abierta: false })
    .in("id", allIds);

  revalidatePath("/", "layout");
  redirect(redirectTo);
}
