"use client";

import { useState, useEffect } from "react";
import { useActionState } from "react";
import { editarGrupo, type GrupoEditState } from "@/app/actions/grupos";

function toDateInput(iso: string | null): string {
  if (!iso) return "";
  // Convierte ISO timestamp a YYYY-MM-DD para el input[type=date]
  return new Date(iso).toISOString().split("T")[0];
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase">
      {children}
    </p>
  );
}

export default function EditarGrupoForm({
  grupoId,
  nombre: nombreInicial,
  fechaFin,
}: {
  grupoId:  string;
  nombre:   string;
  fechaFin: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [nombre, setNombre] = useState(nombreInicial);

  const [state, action, pending] = useActionState<GrupoEditState, FormData>(
    editarGrupo,
    undefined
  );

  // Sincronizar nombre si el padre cambia (tras revalidación)
  useEffect(() => { setNombre(nombreInicial); }, [nombreInicial]);

  // Auto-cerrar el panel tras guardar con éxito
  useEffect(() => {
    if (state?.success) {
      const t = setTimeout(() => setOpen(false), 800);
      return () => clearTimeout(t);
    }
  }, [state?.success]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-xl border border-dashed border-ct-border py-3 text-ct-muted text-sm font-medium hover:border-ct-amber hover:text-ct-amber transition-colors flex items-center justify-center gap-1.5"
      >
        ✏️ Editar grupo
      </button>
    );
  }

  return (
    <div className="bg-ct-surface border border-ct-border rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-1">
        <p className="text-ct-text font-semibold text-sm">Editar grupo</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="w-6 h-6 rounded-full bg-ct-elevated flex items-center justify-center text-ct-muted hover:text-ct-text transition-colors text-sm leading-none"
        >
          ×
        </button>
      </div>

      <form action={action} className="flex flex-col gap-4 p-4 pt-3">
        <input type="hidden" name="grupoId" value={grupoId} />

        {/* Nombre */}
        <div className="flex flex-col gap-1.5">
          <Label>Nombre</Label>
          <input
            name="nombre"
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
            className="w-full rounded-xl bg-ct-elevated border border-ct-border px-3 py-2.5 text-ct-text text-sm focus:outline-none focus:border-ct-amber transition-colors"
          />
        </div>

        {/* Fecha de fin */}
        <div className="flex flex-col gap-1.5">
          <Label>Fecha de fin</Label>
          <input
            name="fechaFin"
            type="date"
            defaultValue={toDateInput(fechaFin)}
            className="w-full rounded-xl bg-ct-elevated border border-ct-border px-3 py-2.5 text-ct-text text-sm focus:outline-none focus:border-ct-amber transition-colors"
          />
        </div>

        {state?.error && (
          <p className="text-xs text-red-400 text-center">{state.error}</p>
        )}
        {state?.success && (
          <p className="text-xs text-ct-green text-center">✓ Guardado</p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-ct-amber text-black font-bold py-2.5 text-sm transition-opacity disabled:opacity-40 hover:opacity-90"
        >
          {pending ? "Guardando..." : "Guardar cambios"}
        </button>
      </form>
    </div>
  );
}
