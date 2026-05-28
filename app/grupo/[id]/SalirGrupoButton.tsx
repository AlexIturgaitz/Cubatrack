"use client";

import { useState } from "react";
import { salirDelGrupo } from "@/app/actions/grupos";

export default function SalirGrupoButton({
  grupoId,
  esSubgrupo = false,
}: {
  grupoId:     string;
  esSubgrupo?: boolean;
}) {
  const [confirm, setConfirm] = useState(false);

  if (!confirm) {
    return (
      <button
        type="button"
        onClick={() => setConfirm(true)}
        className="w-full rounded-xl border border-ct-border text-ct-muted py-3 text-sm font-medium hover:border-red-500/40 hover:text-red-400 transition-colors"
      >
        🚪 Salir del {esSubgrupo ? "subgrupo" : "grupo"}
      </button>
    );
  }

  return (
    <div className="bg-ct-surface border border-red-500/30 rounded-2xl p-4 flex flex-col gap-3">
      <p className="text-ct-text text-sm font-medium text-center">
        ¿Salir del {esSubgrupo ? "subgrupo" : "grupo"}?
      </p>
      <p className="text-ct-muted text-xs text-center leading-relaxed">
        {esSubgrupo
          ? "Perderás el acceso a este subgrupo y al grupo padre."
          : "Perderás el acceso a este grupo y todos sus subgrupos."}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setConfirm(false)}
          className="rounded-xl bg-ct-elevated border border-ct-border text-ct-muted py-2.5 text-sm font-semibold hover:text-ct-text transition-colors"
        >
          Cancelar
        </button>
        <form action={salirDelGrupo}>
          <input type="hidden" name="grupoId" value={grupoId} />
          <button
            type="submit"
            className="w-full rounded-xl bg-red-500/20 border border-red-500/40 text-red-400 py-2.5 text-sm font-semibold hover:bg-red-500 hover:text-white transition-colors"
          >
            Salir
          </button>
        </form>
      </div>
    </div>
  );
}
