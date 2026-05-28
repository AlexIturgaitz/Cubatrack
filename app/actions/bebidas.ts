"use server";

import { redirect }      from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient }  from "@/lib/supabase/server";

export type BebidaState = { error?: string } | undefined;

const TIPOS_VALIDOS = ["Combinado", "Cerveza", "Chupito", "Vino", "Sin alcohol"];

export async function añadirBebida(
  state: BebidaState,
  formData: FormData
): Promise<BebidaState> {
  const grupoId = formData.get("grupoId") as string;
  const tipo    = formData.get("tipo")    as string;

  if (!tipo || !TIPOS_VALIDOS.includes(tipo)) {
    return { error: "Selecciona un tipo de bebida" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const esCombinado  = tipo === "Combinado";
  const esCerveza    = tipo === "Cerveza";
  const esChupito    = tipo === "Chupito";
  const esVino       = tipo === "Vino";
  const esSinAlcohol = tipo === "Sin alcohol";

  const usaBase   = esCombinado || esCerveza || esChupito || esVino;
  const usaMezcla = esCombinado;
  const usaCarga  = esCombinado;
  const usaHielo  = esCombinado || esCerveza;

  // Chupito y Sin alcohol se cierran automáticamente al añadir
  const autoClose = esChupito || esSinAlcohol;

  const now      = new Date().toISOString();
  const bebidaBase = {
    autor_id:  user.id,
    tipo,
    base:      usaBase   ? (formData.get("base")   as string) || null : null,
    mezcla:    usaMezcla ? (formData.get("mezcla") as string) || null : null,
    carga:     usaCarga  ? (formData.get("carga")  as string) || null : null,
    hielo:     usaHielo  ? formData.get("hielo") === "si" : null,
    notas:     (formData.get("notas") as string)?.trim() || null,
    closed_at: autoClose ? now : null,
  };

  const { error } = await supabase.from("bebidas").insert({
    ...bebidaBase,
    grupo_id: grupoId,
  });

  if (error) {
    return { error: "Error al añadir la bebida" };
  }

  // Insertar también en los grupos extra seleccionados por el usuario
  const extraGrupoIds = formData.getAll("extraGrupoId") as string[];
  if (extraGrupoIds.length > 0) {
    await supabase.from("bebidas").insert(
      extraGrupoIds.map((gId) => ({ ...bebidaBase, grupo_id: gId }))
    );
  }

  revalidatePath("/", "layout");
  redirect(`/grupo/${grupoId}`);
}

export async function quickAddBebida(formData: FormData): Promise<void> {
  const grupoId = formData.get("grupoId") as string;
  const tipo    = formData.get("tipo")    as string;
  const base    = (formData.get("base")   as string) || null;
  const mezcla  = (formData.get("mezcla") as string) || null;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const autoClose = tipo === "Chupito" || tipo === "Sin alcohol";

  await supabase.from("bebidas").insert({
    grupo_id:  grupoId,
    autor_id:  user.id,
    tipo,
    base,
    mezcla,
    carga:     null,
    hielo:     null,
    notas:     null,
    closed_at: autoClose ? new Date().toISOString() : null,
  });

  revalidatePath("/", "layout");
  redirect(`/grupo/${grupoId}`);
}

export async function finalizarBebida(formData: FormData): Promise<void> {
  const bebidaId = formData.get("bebidaId") as string;
  const grupoId  = formData.get("grupoId")  as string;

  const supabase = await createClient();
  await supabase
    .from("bebidas")
    .update({ closed_at: new Date().toISOString() })
    .eq("id", bebidaId);

  redirect(`/grupo/${grupoId}`);
}

/** Igual que finalizarBebida pero sin redirect — para usar desde modales/cliente */
export async function cerrarBebida(bebidaId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const { error } = await supabase
    .from("bebidas")
    .update({ closed_at: new Date().toISOString() })
    .eq("id", bebidaId)
    .eq("autor_id", user.id);   // solo el autor puede cerrarla

  if (error) return { error: "Error al cerrar la bebida" };
  return {};
}
