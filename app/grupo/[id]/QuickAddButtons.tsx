"use client";

import { useFormStatus } from "react-dom";
import { quickAddBebida } from "@/app/actions/bebidas";

const QUICK_DRINKS = [
  { label: "Ron Cola",  emoji: "🍹", tipo: "Combinado", base: "Ron",       mezcla: "Cola" },
  { label: "Cerveza",   emoji: "🍺", tipo: "Cerveza",   base: "",          mezcla: "" },
  { label: "Kalimotxo", emoji: "🍷", tipo: "Vino",      base: "Kalimotxo", mezcla: "" },
];

function QuickBtn({ emoji, label }: { emoji: string; label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex items-center gap-2 px-4 py-3 rounded-xl bg-ct-elevated border border-ct-border text-ct-text text-sm font-semibold hover:border-ct-amber hover:text-ct-amber active:scale-95 transition-all whitespace-nowrap disabled:opacity-40 shrink-0"
    >
      <span className="text-lg leading-none">{emoji}</span>
      <span>{label}</span>
    </button>
  );
}

export default function QuickAddButtons({ grupoId }: { grupoId: string }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase px-1">
        Acceso rápido
      </p>
      {/* -mx-4 px-4 para que el scroll llegue al borde de pantalla */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-none">
        {QUICK_DRINKS.map((drink) => (
          <form key={drink.label} action={quickAddBebida}>
            <input type="hidden" name="grupoId" value={grupoId} />
            <input type="hidden" name="tipo"    value={drink.tipo} />
            <input type="hidden" name="base"    value={drink.base} />
            <input type="hidden" name="mezcla"  value={drink.mezcla} />
            <QuickBtn emoji={drink.emoji} label={drink.label} />
          </form>
        ))}
      </div>
    </div>
  );
}
