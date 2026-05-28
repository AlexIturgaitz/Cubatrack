"use client";

import { useState } from "react";
import { eliminarGrupo } from "@/app/actions/grupos";

export default function EliminarGrupoButton({
  grupoId,
  redirectTo,
  esSubgrupo = false,
}: {
  grupoId:     string;
  redirectTo:  string;
  esSubgrupo?: boolean;
}) {
  const [confirm, setConfirm] = useState(false);
  const label = esSubgrupo ? "subgrupo" : "grupo";

  if (!confirm) {
    return (
      <button
        type="button"
        onClick={() => setConfirm(true)}
        className="w-full rounded-xl border border-red-500/30 text-red-400 py-3 text-sm font-medium hover:border-red-500/60 hover:bg-red-500/10 transition-colors"
      >
        🗑 Eliminar {label}
      </button>
    );
  }

  return (
    <div className="bg-ct-surface border border-red-500/30 rounded-2xl p-4 flex flex-col gap-3">
      <p className="text-ct-text text-sm font-medium text-center">
        ¿Eliminar este {label}?
      </p>
      <p className="text-ct-muted text-xs text-center">
        {esSubgrupo
          ? "Se borrarán todas las bebidas de este subgrupo. Esta acción no se puede deshacer."
          : "Se borrarán todas las bebidas y subgrupos. Esta acción no se puede deshacer."}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setConfirm(false)}
          className="rounded-xl bg-ct-elevated border border-ct-border text-ct-muted py-2.5 text-sm font-semibold hover:text-ct-text transition-colors"
        >
          Cancelar
        </button>
        <form action={eliminarGrupo}>
          <input type="hidden" name="grupoId"    value={grupoId} />
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <button
            type="submit"
            className="w-full rounded-xl bg-red-500/20 border border-red-500/40 text-red-400 py-2.5 text-sm font-semibold hover:bg-red-500 hover:text-white transition-colors"
          >
            Eliminar
          </button>
        </form>
      </div>
    </div>
  );
}
