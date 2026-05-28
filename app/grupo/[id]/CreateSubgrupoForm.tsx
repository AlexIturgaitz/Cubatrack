"use client";

import { useState } from "react";
import { useActionState } from "react";
import { crearSubgrupo, type GrupoState } from "@/app/actions/grupos";

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase">
      {children}
    </p>
  );
}

export default function CreateSubgrupoForm({ parentId }: { parentId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<GrupoState, FormData>(
    crearSubgrupo,
    undefined
  );

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full bg-ct-elevated border border-ct-border rounded-xl px-4 py-3 flex items-center gap-3 hover:border-ct-amber transition-colors group"
      >
        <span className="w-8 h-8 rounded-lg bg-ct-amber/10 border border-ct-amber/30 flex items-center justify-center text-ct-amber text-base font-bold shrink-0 group-hover:bg-ct-amber/20 transition-colors">
          +
        </span>
        <div className="text-left">
          <p className="text-ct-text text-sm font-semibold group-hover:text-ct-amber transition-colors">Añadir subgrupo</p>
          <p className="text-ct-muted text-xs mt-0.5">Crea una sección dentro de este grupo</p>
        </div>
      </button>
    );
  }

  return (
    <div className="bg-ct-surface border border-ct-border rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 pt-4 pb-1">
        <p className="text-ct-text font-semibold text-sm">Nuevo subgrupo</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="w-6 h-6 rounded-full bg-ct-elevated flex items-center justify-center text-ct-muted hover:text-ct-text transition-colors text-sm leading-none"
        >
          ×
        </button>
      </div>
      <form action={action} className="flex flex-col gap-3 p-4 pt-2">
        <input type="hidden" name="parentId" value={parentId} />

        {/* Nombre */}
        <input
          name="nombre"
          type="text"
          placeholder="Nombre (ej: Bilbao)"
          required
          autoFocus
          className="w-full rounded-xl bg-ct-elevated border border-ct-border px-3 py-2.5 text-ct-text placeholder-ct-muted text-sm focus:outline-none focus:border-ct-amber transition-colors"
        />

        {/* Fecha de fin */}
        <div className="flex flex-col gap-1.5">
          <Label>Fecha de fin (opcional)</Label>
          <input
            name="fechaFin"
            type="date"
            className="w-full rounded-xl bg-ct-elevated border border-ct-border px-3 py-2 text-ct-text text-sm focus:outline-none focus:border-ct-amber transition-colors"
          />
        </div>

        {state?.error && (
          <p className="text-xs text-red-400 text-center">{state.error}</p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-ct-amber text-black font-bold py-2.5 text-sm transition-opacity disabled:opacity-40 hover:opacity-90"
        >
          {pending ? "Creando..." : "Crear subgrupo"}
        </button>
      </form>
    </div>
  );
}
