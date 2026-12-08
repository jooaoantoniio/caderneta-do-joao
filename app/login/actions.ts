"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

function aviso(tipo: "erro" | "mensagem", texto: string): never {
  redirect(`/login?${tipo}=${encodeURIComponent(texto)}`);
}

export async function entrar(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("senha") ?? ""),
  });

  if (error) {
    if (error.code === "email_not_confirmed") {
      aviso("erro", "Confirme seu e-mail pelo link que o Supabase enviou, depois tente entrar.");
    }
    aviso("erro", "E-mail ou senha inválidos.");
  }
  redirect("/lancamentos");
}

// Conferido também no servidor: o minLength do formulário pode ser burlado.
// 72 é o limite do bcrypt usado pelo Supabase Auth (o que passar disso é ignorado).
const SENHA_MINIMA = 8;
const SENHA_MAXIMA = 72;

export async function cadastrar(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const senha = String(formData.get("senha") ?? "");
  if (senha.length < SENHA_MINIMA || senha.length > SENHA_MAXIMA) {
    aviso("erro", `A senha precisa ter de ${SENHA_MINIMA} a ${SENHA_MAXIMA} caracteres.`);
  }
  if (senha.trim().toLowerCase() === email.toLowerCase()) {
    aviso("erro", "A senha não pode ser igual ao e-mail.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password: senha });

  if (error) aviso("erro", error.message);
  // Com "confirmar e-mail" ligado no Supabase, ainda não há sessão.
  if (!data.session) aviso("mensagem", "Cadastro feito! Confirme seu e-mail e depois entre.");
  redirect("/lancamentos");
}

export async function sair() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
