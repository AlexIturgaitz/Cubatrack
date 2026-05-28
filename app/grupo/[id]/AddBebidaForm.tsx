"use client";

import { useActionState, useState } from "react";
import { añadirBebida, type BebidaState } from "@/app/actions/bebidas";

const TIPOS = [
  { value: "Sin alcohol", emoji: "🥤" },
  { value: "Cerveza",     emoji: "🍺" },
  { value: "Chupito",     emoji: "🥃" },
  { value: "Vino",        emoji: "🍷" },
  { value: "Combinado",   emoji: "🍹" },
] as const;

const BASES_COMBINADO   = ["Ron", "Vodka", "Whisky", "Gin", "Tequila", "Brandy"];
const MEZCLAS_COMBINADO = ["Cola", "Tónica", "Naranja", "Limón", "Sprite", "Redbull", "Agua"];
const TIPOS_CERVEZA     = ["Rubia", "Tostada", "Negra", "Artesanal", "Sin gluten"];
const TIPOS_CHUPITO     = ["Tequila", "Vodka", "Whisky", "Jäger", "Baileys", "Sambuca"];
const OPCIONES_VINO     = [
  { value: "Copa de vino", emoji: "🍷" },
  { value: "Kalimotxo",    emoji: "🍷+🥤" },
];

const CARGAS = [
  { value: "Poco",   emoji: "💧" },
  { value: "Normal", emoji: "🏔️" },
  { value: "Mucho",  emoji: "🔥" },
] as const;

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase">
      {children}
    </p>
  );
}

function Select({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <SectionLabel>{label}</SectionLabel>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl bg-ct-elevated border border-ct-border px-3 py-2.5 text-ct-text text-sm focus:outline-none focus:border-ct-amber cursor-pointer"
      >
        <option value="">—</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}

type OtroGrupo = { id: string; nombre: string };

export default function AddBebidaForm({
  grupoId,
  otrosGrupos = [],
}: {
  grupoId: string;
  otrosGrupos?: OtroGrupo[];
}) {
  const [open, setOpen] = useState(false);
  const [tipo,   setTipo]   = useState("");
  const [base,   setBase]   = useState("");
  const [mezcla, setMezcla] = useState("");
  const [carga,  setCarga]  = useState("");
  const [hielo,  setHielo]  = useState(false);
  const [extrasOpen,  setExtrasOpen]  = useState(false);
  const [extrasSelec, setExtrasSelec] = useState<string[]>([]);

  const [state, action, pending] = useActionState<BebidaState, FormData>(
    añadirBebida,
    undefined
  );

  const esCombinado = tipo === "Combinado";
  const esCerveza   = tipo === "Cerveza";
  const esChupito   = tipo === "Chupito";
  const esVino      = tipo === "Vino";

  function toggleExtra(gId: string) {
    setExtrasSelec((prev) =>
      prev.includes(gId) ? prev.filter((x) => x !== gId) : [...prev, gId]
    );
  }

  function handleTipo(t: string) {
    setTipo(t);
    setBase("");
    setMezcla("");
    setCarga("");
    setHielo(false);
  }

  function reset() {
    handleTipo("");
    setExtrasOpen(false);
    setExtrasSelec([]);
    setOpen(false);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-2xl bg-ct-amber text-black font-bold py-4 text-sm hover:opacity-90 active:opacity-80 transition-opacity"
      >
        + Añadir bebida
      </button>
    );
  }

  return (
    <div className="bg-ct-surface border border-ct-border rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-5 pt-5 pb-1">
        <p className="text-ct-text font-bold text-base">Nueva bebida</p>
        <button
          type="button"
          onClick={reset}
          className="w-7 h-7 rounded-full bg-ct-elevated flex items-center justify-center text-ct-muted hover:text-ct-text transition-colors text-base leading-none"
        >
          ×
        </button>
      </div>

      <form action={action} className="flex flex-col gap-5 p-5 pt-4">
        <input type="hidden" name="grupoId" value={grupoId} />
        <input type="hidden" name="tipo"    value={tipo} />
        <input type="hidden" name="base"    value={base} />
        <input type="hidden" name="mezcla"  value={mezcla} />
        <input type="hidden" name="carga"   value={carga} />
        <input type="hidden" name="hielo"   value={hielo ? "si" : ""} />

        {/* TIPO */}
        <div className="flex flex-col gap-2">
          <SectionLabel>Tipo</SectionLabel>
          <div className="flex flex-wrap gap-2">
            {TIPOS.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => handleTipo(t.value)}
                className={`flex flex-col items-center gap-1 py-3 px-3 rounded-xl border text-xs font-medium transition-colors flex-1 min-w-[56px] ${
                  tipo === t.value
                    ? "bg-ct-amber/20 border-ct-amber text-ct-amber"
                    : "bg-ct-elevated border-ct-border text-ct-muted hover:text-ct-text"
                }`}
              >
                <span className="text-xl">{t.emoji}</span>
                <span>{t.value}</span>
              </button>
            ))}
          </div>
        </div>

        {/* COMBINADO */}
        {esCombinado && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Select label="Base"   options={BASES_COMBINADO}   value={base}   onChange={setBase} />
              <Select label="Mezcla" options={MEZCLAS_COMBINADO} value={mezcla} onChange={setMezcla} />
            </div>
            <div className="flex flex-col gap-2">
              <SectionLabel>Nivel de cargado</SectionLabel>
              <div className="grid grid-cols-3 gap-2">
                {CARGAS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCarga(carga === c.value ? "" : c.value)}
                    className={`flex flex-col items-center gap-1 py-3 rounded-xl border text-xs font-medium transition-colors ${
                      carga === c.value
                        ? "bg-ct-amber/20 border-ct-amber text-ct-amber"
                        : "bg-ct-elevated border-ct-border text-ct-muted hover:text-ct-text"
                    }`}
                  >
                    <span className="text-lg">{c.emoji}</span>
                    <span>{c.value}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* CERVEZA */}
        {esCerveza && (
          <Select label="Tipo de cerveza" options={TIPOS_CERVEZA} value={base} onChange={setBase} />
        )}

        {/* CHUPITO */}
        {esChupito && (
          <Select label="¿Qué chupito?" options={TIPOS_CHUPITO} value={base} onChange={setBase} />
        )}

        {/* VINO */}
        {esVino && (
          <div className="flex flex-col gap-2">
            <SectionLabel>Tipo</SectionLabel>
            <div className="grid grid-cols-2 gap-2">
              {OPCIONES_VINO.map((v) => (
                <button
                  key={v.value}
                  type="button"
                  onClick={() => setBase(base === v.value ? "" : v.value)}
                  className={`flex flex-col items-center gap-1 py-3 rounded-xl border text-xs font-medium transition-colors ${
                    base === v.value
                      ? "bg-ct-amber/20 border-ct-amber text-ct-amber"
                      : "bg-ct-elevated border-ct-border text-ct-muted hover:text-ct-text"
                  }`}
                >
                  <span className="text-xl">{v.emoji}</span>
                  <span>{v.value}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* HIELO */}
        {(esCombinado || esCerveza) && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg">🧊</span>
              <span className="text-ct-text text-sm font-medium">Con hielo</span>
            </div>
            <button
              type="button"
              onClick={() => setHielo(!hielo)}
              className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${
                hielo ? "bg-ct-amber" : "bg-ct-elevated border border-ct-border"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  hielo ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        )}

        {/* NOTAS */}
        {tipo && (
          <div className="flex flex-col gap-1.5">
            <SectionLabel>Notas (opcional)</SectionLabel>
            <input
              name="notas"
              type="text"
              placeholder={
                tipo === "Sin alcohol" ? "Tostada 0.0, Aquarius, Nestea..."
                : tipo === "Cerveza"   ? "Estrella, Heineken, Voll-Damm..."
                : tipo === "Chupito"   ? "Con limón, sal..."
                : tipo === "Vino"      ? "Rioja, Ribera..."
                : "Sin azúcar, doble de ron..."
              }
              className="w-full rounded-xl bg-ct-elevated border border-ct-border px-4 py-3 text-ct-text placeholder-ct-muted text-sm focus:outline-none focus:border-ct-amber transition-colors"
            />
          </div>
        )}

        {/* AÑADIR A MÁS GRUPOS */}
        {tipo && otrosGrupos.length > 0 && (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setExtrasOpen(!extrasOpen)}
              className="flex items-center justify-between w-full"
            >
              <p className="text-ct-muted text-xs font-semibold tracking-widest uppercase">
                Añadir también a...
                {extrasSelec.length > 0 && (
                  <span className="ml-1.5 text-ct-amber">({extrasSelec.length})</span>
                )}
              </p>
              <span className={`text-ct-muted text-xs transition-transform duration-200 ${extrasOpen ? "rotate-180" : ""}`}>
                ▾
              </span>
            </button>

            {extrasOpen && (
              <div className="flex flex-col gap-1.5">
                {otrosGrupos.map((g) => {
                  const sel = extrasSelec.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleExtra(g.id)}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors text-left ${
                        sel
                          ? "bg-ct-amber/15 border-ct-amber text-ct-amber"
                          : "bg-ct-elevated border-ct-border text-ct-muted hover:text-ct-text hover:border-ct-muted"
                      }`}
                    >
                      <span className="text-base leading-none shrink-0">
                        {sel ? "✓" : "○"}
                      </span>
                      <span className="truncate">{g.nombre}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Hidden inputs para los grupos extra seleccionados */}
            {extrasSelec.map((gId) => (
              <input key={gId} type="hidden" name="extraGrupoId" value={gId} />
            ))}
          </div>
        )}

        {state?.error && (
          <p className="text-sm text-red-400 text-center">{state.error}</p>
        )}

        <button
          type="submit"
          disabled={!tipo || pending}
          className="w-full rounded-xl bg-ct-amber text-black font-bold py-3.5 text-sm transition-opacity disabled:opacity-40 hover:opacity-90 active:opacity-80"
        >
          {pending ? "Añadiendo..." : "¡Poner bebida! 🥂"}
        </button>
      </form>
    </div>
  );
}
