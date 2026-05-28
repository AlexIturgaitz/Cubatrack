"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthState =
  | {
      error?: string;
      message?: string;
    }
  | undefined;

export async function login(
  state: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email y contraseña son obligatorios" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "Email o contraseña incorrectos" };
  }

  redirect("/grupo");
}

export async function register(
  state: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const nickname = (formData.get("nickname") as string)?.trim();

  if (!email || !password || !nickname) {
    return { error: "Todos los campos son obligatorios" };
  }

  if (nickname.length < 2) {
    return { error: "El nickname debe tener al menos 2 caracteres" };
  }

  if (password.length < 6) {
    return { error: "La contraseña debe tener al menos 6 caracteres" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { nickname } },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      return { error: "Este email ya está registrado" };
    }
    return { error: "Error al crear la cuenta. Inténtalo de nuevo" };
  }

  if (!data.session) {
    return { error: "Confirma tu email antes de entrar (revisa el buzón)" };
  }

  redirect("/grupo");
}

export async function loginAsGuest(
  state: AuthState,
  formData: FormData
): Promise<AuthState> {
  const nickname = (formData.get("nickname") as string)?.trim();

  if (!nickname || nickname.length < 2) {
    return { error: "El nickname debe tener al menos 2 caracteres" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInAnonymously({
    options: { data: { nickname } },
  });

  if (error) {
    return { error: "Error al entrar como invitado. Inténtalo de nuevo" };
  }

  redirect("/grupo");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
