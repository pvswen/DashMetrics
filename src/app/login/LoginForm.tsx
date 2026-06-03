"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck, Sparkles } from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "signup";

export function LoginForm() {
  const router = useRouter();
  const supabase = createClient();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setError(null);
    setMessage(null);

    try {
      const credentials = {
        email: email.trim(),
        password,
      };
      const response =
        mode === "login"
          ? await supabase.auth.signInWithPassword(credentials)
          : await supabase.auth.signUp(credentials);

      if (response.error) {
        throw new Error(response.error.message);
      }

      if (mode === "signup" && !response.data.session) {
        setMessage("Cadastro criado. Confirme seu email antes de entrar.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Nao foi possivel autenticar.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-background px-5 py-6 text-foreground sm:px-6 lg:py-8">
      <section className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-6 lg:grid-cols-[minmax(0,1fr)_430px]">
        <div className="grid gap-8 rounded-lg border border-line/90 bg-white/92 p-6 shadow-[0_18px_45px_rgba(18,24,38,0.07)]">
          <div>
            <div className="flex items-center gap-3">
              <Image
                src="/brand/dashmetrics-mark.svg"
                alt="DashMetrics"
                width={96}
                height={96}
                className="size-12"
                priority
              />
              <span className="text-2xl font-semibold tracking-tight text-foreground">
                DashMetrics
              </span>
            </div>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
              Analytics workspace
            </p>
            <h1 className="mt-3 max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Transforme CSV, métricas e relatórios em painéis prontos para decisão.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-muted">
              Crie projetos, acompanhe KPIs, compartilhe links públicos e exporte o painel em PDF com a mesma base operacional.
            </p>
          </div>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-md border border-line bg-surface-soft p-4">
              <Sparkles className="size-5 text-brand" aria-hidden />
              <p className="mt-3 font-semibold">Importação guiada</p>
              <p className="mt-1 text-muted">Mapeamento de colunas, métricas e unidades no próprio painel.</p>
            </div>
            <div className="rounded-md border border-line bg-white p-4">
              <ShieldCheck className="size-5 text-accent" aria-hidden />
              <p className="mt-3 font-semibold">Compartilhamento seguro</p>
              <p className="mt-1 text-muted">Links públicos controlados por projeto e sessão protegida.</p>
            </div>
          </div>
        </div>

        <div className="w-full rounded-lg border border-line/90 bg-white/95 p-6 shadow-[0_18px_45px_rgba(18,24,38,0.07)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-muted">Acesso ao workspace</p>
              <h2 className="mt-1 text-2xl font-semibold text-foreground">
                {mode === "login" ? "Entrar" : "Criar conta"}
              </h2>
            </div>
            <div className="grid grid-cols-2 rounded-md bg-surface-soft p-1 text-sm">
            <button
              className={`h-9 rounded px-3 font-medium transition ${
                mode === "login" ? "bg-white text-foreground shadow-sm" : "text-muted hover:text-foreground"
              }`}
              type="button"
              onClick={() => setMode("login")}
            >
              Entrar
            </button>
            <button
              className={`h-9 rounded px-3 font-medium transition ${
                mode === "signup" ? "bg-white text-foreground shadow-sm" : "text-muted hover:text-foreground"
              }`}
              type="button"
              onClick={() => setMode("signup")}
            >
              Cadastro
            </button>
          </div>
        </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium text-foreground">
            Email
            <input
              autoComplete="email"
              className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium text-foreground">
            Senha
            <input
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
              minLength={6}
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          {error ? (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {message}
            </p>
          ) : null}

          <button
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-strong disabled:cursor-wait disabled:bg-slate-400"
            disabled={isBusy}
            type="submit"
          >
            {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {mode === "login" ? "Entrar" : "Criar conta"}
          </button>
          <Link
            className="inline-flex h-11 w-full items-center justify-center rounded-md border border-line bg-white px-4 text-sm font-semibold text-foreground shadow-sm transition hover:border-brand hover:text-brand"
            href="/demo"
          >
            Ver demo sem login
          </Link>
          </form>
        </div>
      </section>
    </main>
  );
}
