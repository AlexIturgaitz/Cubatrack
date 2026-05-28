"use client";

import { useActionState, useState } from "react";
import { login, register, loginAsGuest, type AuthState } from "@/app/actions/auth";

type Tab = "login" | "register";

function InputField({
  id,
  name,
  type,
  placeholder,
  required,
}: {
  id: string;
  name: string;
  type: string;
  placeholder: string;
  required?: boolean;
}) {
  return (
    <input
      id={id}
      name={name}
      type={type}
      placeholder={placeholder}
      required={required}
      className="w-full rounded-lg bg-ct-elevated border border-ct-border px-4 py-3 text-ct-text placeholder-ct-muted text-sm focus:outline-none focus:border-ct-amber transition-colors"
    />
  );
}

function ErrorMsg({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-sm text-red-400 text-center">{message}</p>
  );
}

function SubmitButton({
  pending,
  label,
}: {
  pending: boolean;
  label: string;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-ct-amber text-black font-semibold py-3 text-sm transition-opacity disabled:opacity-60 hover:opacity-90 active:opacity-80"
    >
      {pending ? "Un momento..." : label}
    </button>
  );
}

function LoginTab() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    login,
    undefined
  );

  return (
    <form action={action} className="flex flex-col gap-3">
      <InputField id="email" name="email" type="email" placeholder="Email" required />
      <InputField id="password" name="password" type="password" placeholder="Contraseña" required />
      <ErrorMsg message={state?.error} />
      <SubmitButton pending={pending} label="Iniciar sesión" />
    </form>
  );
}

function RegisterTab() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    register,
    undefined
  );

  return (
    <form action={action} className="flex flex-col gap-3">
      <InputField id="nickname" name="nickname" type="text" placeholder="Nickname (ej: AlexBar)" required />
      <InputField id="email" name="email" type="email" placeholder="Email" required />
      <InputField id="password" name="password" type="password" placeholder="Contraseña (mín. 6 caracteres)" required />
      <ErrorMsg message={state?.error} />
      <SubmitButton pending={pending} label="Crear cuenta" />
    </form>
  );
}

function GuestForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    loginAsGuest,
    undefined
  );

  return (
    <form action={action} className="flex flex-col gap-3">
      <InputField id="guest-nickname" name="nickname" type="text" placeholder="Tu nickname para esta sesión" required />
      <ErrorMsg message={state?.error} />
      <SubmitButton pending={pending} label="Entrar sin cuenta" />
    </form>
  );
}

export default function LoginForm() {
  const [tab, setTab] = useState<Tab>("login");

  return (
    <div className="w-full max-w-sm flex flex-col gap-6">
      {/* Branding */}
      <div className="text-center">
        <h1 className="text-3xl font-black tracking-tight">
          <span className="text-ct-amber">cuba</span><span className="text-ct-text">track</span>
        </h1>
        <p className="text-ct-muted text-sm mt-1">Registra tus bebidas en grupo</p>
      </div>

      {/* Card principal */}
      <div className="bg-ct-surface rounded-2xl border border-ct-border p-6 flex flex-col gap-5">
        {/* Tabs */}
        <div className="flex bg-ct-elevated rounded-lg p-1 gap-1">
          {(["login", "register"] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${
                tab === t
                  ? "bg-ct-amber text-black"
                  : "text-ct-muted hover:text-ct-text"
              }`}
            >
              {t === "login" ? "Iniciar sesión" : "Crear cuenta"}
            </button>
          ))}
        </div>

        {tab === "login" ? <LoginTab /> : <RegisterTab />}
      </div>

      {/* Separador */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-ct-border" />
        <span className="text-ct-muted text-xs">o entra sin cuenta</span>
        <div className="flex-1 h-px bg-ct-border" />
      </div>

      {/* Guest */}
      <div className="bg-ct-surface rounded-2xl border border-ct-border p-5">
        <p className="text-ct-muted text-xs mb-3 text-center">
          Sin registro — solo elige un nickname
        </p>
        <GuestForm />
      </div>
    </div>
  );
}
