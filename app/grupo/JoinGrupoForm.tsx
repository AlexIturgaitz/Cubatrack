"use client";

import { useState } from "react";
import { useActionState } from "react";
import { unirseAGrupo, type GrupoState } from "@/app/actions/grupos";

export default function JoinGrupoForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<GrupoState, FormData>(
    unirseAGrupo,
    undefined
  );

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full py-3 text-ct-muted text-sm font-medium hover:text-ct-amber transition-colors"
      >
        ¿Tienes un código? Únete a un grupo →
      </button>
    );
  }

  return (
    <div className="bg-ct-surface border border-ct-border rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-5 pt-5 pb-1">
        <p className="text-ct-text font-bold text-base">Unirse con código</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="w-7 h-7 rounded-full bg-ct-elevated flex items-center justify-center text-ct-muted hover:text-ct-text transition-colors text-base leading-none"
        >
          ×
        </button>
      </div>
      <form action={action} className="flex flex-col gap-4 p-5 pt-4">
        <input
          name="codigo"
          type="text"
          placeholder="CBTK-XXXX"
          required
          maxLength={9}
          autoFocus
          className="w-full rounded-xl bg-ct-elevated border border-ct-border px-4 py-3 text-ct-text placeholder-ct-muted text-sm focus:outline-none focus:border-ct-amber transition-colors uppercase tracking-widest"
        />
        {state?.error && (
          <p className="text-sm text-red-400 text-center">{state.error}</p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-ct-amber text-black font-bold py-3.5 text-sm transition-opacity disabled:opacity-40 hover:opacity-90 active:opacity-80"
        >
          {pending ? "Buscando..." : "Unirse"}
        </button>
      </form>
    </div>
  );
}
