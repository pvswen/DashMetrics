import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileSpreadsheet,
  LineChart,
  Lock,
  Share2,
  Sparkles,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-blue-100 selection:text-brand">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-line/80 bg-white/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/brand/dashmetrics-mark.svg"
              alt="DashMetrics Logo"
              width={96}
              height={96}
              className="size-10 shrink-0"
              priority
            />
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold tracking-tight text-foreground">
                DashMetrics
              </span>
              <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-brand">
                v1.0
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/demo"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-foreground shadow-sm transition-all hover:border-brand hover:text-brand"
            >
              <Sparkles className="size-4 text-brand" />
              <span>Ver Demo</span>
            </Link>

            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-strong"
              >
                <span>Meu Painel</span>
                <ArrowRight className="size-4" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-strong"
              >
                <span>Acessar</span>
                <ArrowRight className="size-4" />
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="mx-auto flex max-w-7xl flex-col px-5 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/70 px-4 py-1.5 text-xs font-semibold text-brand">
            <Sparkles className="size-3.5" />
            <span>Workspace de Analytics & KPIs em Tempo Real</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl sm:leading-tight lg:text-6xl">
            Transforme planilhas brutas em{" "}
            <span className="bg-gradient-to-r from-brand to-cyan-600 bg-clip-text text-transparent">
              dashboards inteligentes
            </span>
          </h1>

          <p className="mt-6 text-lg leading-8 text-muted sm:text-xl">
            Importe arquivos CSV, acompanhe métricas consolidadas, analise tendências
            de 7 e 30 dias com gráficos interativos e compartilhe relatórios
            somente leitura com clientes.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <Link
              href="/demo"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-base font-semibold text-white shadow-md transition-all hover:bg-brand-strong hover:shadow-lg sm:w-auto"
            >
              <Sparkles className="size-5" />
              <span>Experimentar Demo sem Cadastro</span>
            </Link>

            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-6 py-3.5 text-base font-semibold text-foreground shadow-sm transition-all hover:border-brand hover:text-brand sm:w-auto"
            >
              <span>Criar Conta Gratuita</span>
              <ArrowRight className="size-5" />
            </Link>
          </div>
        </div>

        {/* Live Mockup / Preview Showcase */}
        <section className="mt-14 rounded-2xl border border-line bg-white/90 p-4 shadow-[0_24px_60px_rgba(18,24,38,0.08)] backdrop-blur sm:p-6 lg:p-8">
          <div className="mb-6 flex flex-col gap-4 border-b border-line/60 pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="size-3 rounded-full bg-rose-500" />
              <div className="size-3 rounded-full bg-amber-500" />
              <div className="size-3 rounded-full bg-emerald-500" />
              <span className="ml-2 text-xs font-semibold uppercase tracking-wider text-muted">
                Preview Interativo · Canal Youtube & Vendas
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-muted">
              <span className="inline-flex items-center gap-1 rounded bg-surface-soft px-2.5 py-1 text-brand">
                <CheckCircle2 className="size-3.5" /> Atualizado há 10 min
              </span>
              <span className="hidden sm:inline">· Período: Últimos 30 dias</span>
            </div>
          </div>

          {/* Simulated KPIs */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-surface p-5 transition hover:shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted">Visualizações Totais</span>
                <span className="size-2 rounded-full bg-brand" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground sm:text-3xl">428.500</p>
              <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <span className="rounded bg-emerald-50 px-2 py-0.5">+14.2% em 30d</span>
                <span className="text-muted">vs mês anterior</span>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface p-5 transition hover:shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted">Novos Inscritos</span>
                <span className="size-2 rounded-full bg-accent" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground sm:text-3xl">12.450</p>
              <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <span className="rounded bg-emerald-50 px-2 py-0.5">+28.6% em 30d</span>
                <span className="text-muted">vs mês anterior</span>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface p-5 transition hover:shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted">Receita Estimada</span>
                <span className="size-2 rounded-full bg-warning" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground sm:text-3xl">R$ 18.940,00</p>
              <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <span className="rounded bg-emerald-50 px-2 py-0.5">+9.8% em 30d</span>
                <span className="text-muted">vs mês anterior</span>
              </div>
            </div>
          </div>

          {/* Graph visual preview illustration */}
          <div className="mt-6 rounded-xl border border-line/80 bg-surface-soft/40 p-6">
            <div className="flex items-center justify-between text-xs font-semibold text-muted">
              <div className="flex items-center gap-2">
                <LineChart className="size-4 text-brand" />
                <span>Evolução Diária de Audiência & Conversão</span>
              </div>
              <span className="rounded bg-white px-2 py-1 shadow-sm">Granularidade Diária</span>
            </div>

            <div className="mt-4 flex h-36 items-end gap-1 sm:h-44 sm:gap-2">
              {[42, 58, 45, 65, 50, 72, 60, 85, 78, 92, 88, 100, 95, 110, 105, 125, 120, 140].map(
                (height, idx) => (
                  <div
                    key={idx}
                    className="group relative flex-1 rounded-t bg-brand/80 transition-all hover:bg-brand"
                    style={{ height: `${(height / 140) * 100}%` }}
                  >
                    <span className="absolute -top-7 left-1/2 -translate-x-1/2 rounded bg-foreground px-1.5 py-0.5 text-[10px] font-semibold text-white opacity-0 shadow transition-opacity group-hover:opacity-100">
                      {height}k
                    </span>
                  </div>
                )
              )}
            </div>
            <div className="mt-3 flex justify-between text-[11px] font-medium text-muted">
              <span>01 Ago</span>
              <span>10 Ago</span>
              <span>20 Ago</span>
              <span>30 Ago</span>
            </div>
          </div>
        </section>

        {/* Value Proposition Features */}
        <section className="mt-20">
          <div className="text-center">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-brand">
              Recursos Principais
            </h2>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Tudo o que você precisa para gerenciar métricas com rapidez
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-line bg-white p-6 shadow-sm transition hover:border-brand/40 hover:shadow-md">
              <div className="inline-flex size-12 items-center justify-center rounded-xl bg-blue-50 text-brand">
                <FileSpreadsheet className="size-6" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-foreground">Importação Flexível de CSV</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Carregue relatórios do YouTube Studio, Hotmart, Google Analytics ou planilhas do Excel com mapeamento automático de colunas e datas.
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-white p-6 shadow-sm transition hover:border-brand/40 hover:shadow-md">
              <div className="inline-flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <BarChart3 className="size-6" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-foreground">Cálculos de KPIs Automáticos</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Totais acumulados, variações semanais de 7 dias e mensais de 30 dias com badges de direção e variação percentual inline.
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-white p-6 shadow-sm transition hover:border-brand/40 hover:shadow-md">
              <div className="inline-flex size-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Share2 className="size-6" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-foreground">Links Públicos & Exportação PDF</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Gere links somente leitura protegidos por token para enviar a clientes e investidores, ou exporte relatórios em PDF formatados em A4 com um clique.
              </p>
            </div>
          </div>
        </section>

        {/* Security / Architecture Highlights */}
        <section className="mt-20 rounded-2xl border border-line bg-surface-soft/60 p-8 sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
                <Lock className="size-4" />
                Segurança & Arquitetura
              </span>
              <h3 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Isolamento estrito com Supabase RLS
              </h3>
              <p className="mt-4 text-sm leading-7 text-muted">
                Cada métrica e ponto de dado é protegido por Row Level Security no PostgreSQL.
                A rota pública de compartilhamento utiliza funções RPC seguras com verificação de token,
                garantindo que somente os dados autorizados fiquem visíveis.
              </p>
              <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold text-foreground">
                <span className="rounded-md border border-line bg-white px-3 py-1.5 shadow-sm">
                  ✓ Next.js 15 App Router
                </span>
                <span className="rounded-md border border-line bg-white px-3 py-1.5 shadow-sm">
                  ✓ React 19 & Recharts
                </span>
                <span className="rounded-md border border-line bg-white px-3 py-1.5 shadow-sm">
                  ✓ Tailwind CSS v4
                </span>
                <span className="rounded-md border border-line bg-white px-3 py-1.5 shadow-sm">
                  ✓ PostgreSQL + RLS
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-white p-8 text-center shadow-sm">
              <h4 className="text-xl font-bold text-foreground">Pronto para testar?</h4>
              <p className="mt-2 text-sm text-muted">
                Acesse o dashboard de demonstração em 1 clique sem precisar criar conta.
              </p>
              <Link
                href="/demo"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white shadow transition-all hover:bg-brand-strong"
              >
                <Sparkles className="size-4" />
                <span>Abrir Demonstração</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-white py-8 text-center text-xs text-muted">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} DashMetrics · Desenvolvido por Pedro Vinícius</p>
          <p className="mt-1">
            Projeto de portfólio demonstrando engenharia frontend com Next.js 15, Recharts e Supabase.
          </p>
        </div>
      </footer>
    </div>
  );
}
