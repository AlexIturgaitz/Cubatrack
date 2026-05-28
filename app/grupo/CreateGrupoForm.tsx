"use client";

import { useState } from "react";
import { useActionState } from "react";
import { crearGrupo, type GrupoState } from "@/app/actions/grupos";

export default function CreateGrupoForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<GrupoState, FormData>(
    crearGrupo,
    undefined
  );

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-2xl bg-ct-amber text-black font-bold py-4 text-sm hover:opacity-90 active:opacity-80 transition-opacity"
      >
        + Crear nuevo grupo
      </button>
    );
  }

  return (
    <div className="bg-ct-surface border border-ct-border rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-5 pt-5 pb-1">
        <p className="text-ct-text font-bold text-base">Nuevo grupo</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="w-7 h-7 rounded-full bg-ct-elevated flex items-center justify-center text-ct-muted hover:text-ct-text transition-colors text-base leading-none"
        >
          ×
        </button>
      </div>
      <form action={action} className="flex flex-col gap-4 p-5 pt-4">
        {/* Nombre */}
        <input
          name="nombre"
          type="text"
          placeholder="Nombre (ej: Cumple de Ana)"
          required
          autoFocus
          className="w-full rounded-xl bg-ct-elevated border border-ct-border px-4 py-3 text-ct-text placeholder-ct-muted text-sm focus:outline-none focus:border-ct-amber transition-colors"
        />

        {/* Fecha de fin */}
        <div className="flex flex-col gap-1.5">
          <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase">Fecha de fin (opcional)</p>
          <input
            name="fechaFin"
            type="date"
            className="w-full rounded-xl bg-ct-elevated border border-ct-border px-3 py-2.5 text-ct-text text-sm focus:outline-none focus:border-ct-amber transition-colors"
          />
        </div>

        {state?.error && (
          <p className="text-sm text-red-400 text-center">{state.error}</p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-ct-amber text-black font-bold py-3.5 text-sm transition-opacity disabled:opacity-40 hover:opacity-90 active:opacity-80"
        >
          {pending ? "Creando..." : "Crear grupo"}
        </button>
      </form>
    </div>
  );
}
