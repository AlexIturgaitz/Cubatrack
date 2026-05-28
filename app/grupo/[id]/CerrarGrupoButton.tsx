"use client";

import { useState } from "react";
import { cerrarGrupo } from "@/app/actions/grupos";

export default function CerrarGrupoButton({
  grupoId,
  hasSubgrupos,
}: {
  grupoId:      string;
  hasSubgrupos: boolean;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="w-full rounded-xl bg-ct-amber/10 border border-ct-amber/40 text-ct-amber py-3 text-sm font-semibold hover:bg-ct-amber/20 transition-colors flex items-center justify-center gap-2"
      >
        🎊 Cerrar y generar resumen
      </button>
    );
  }

  return (
    <div className="bg-ct-surface border border-ct-amber/50 rounded-xl p-4 flex flex-col gap-3">
      <p className="text-ct-text text-sm font-bold text-center">
        ¿Cerrar el grupo definitivamente?
      </p>
      <p className="text-ct-muted text-xs text-center leading-relaxed">
        Se cerrarán todas las bebidas activas
        {hasSubgrupos ? " y todos los subgrupos" : ""}.
        Se generará el resumen de la noche. No se puede deshacer.
      </p>
      <div className="flex gap-2 mt-1">
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="flex-1 rounded-xl border border-ct-border text-ct-muted py-2.5 text-sm font-medium hover:text-ct-text transition-colors"
        >
          Cancelar
        </button>
        <form action={cerrarGrupo} className="flex-1">
          <input type="hidden" name="grupoId" value={grupoId} />
          <button
            type="submit"
            className="w-full rounded-xl bg-ct-amber text-black py-2.5 text-sm font-bold hover:opacity-90 transition-opacity"
          >
            Cerrar 🎊
          </button>
        </form>
      </div>
    </div>
  );
}
