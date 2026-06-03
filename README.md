# DashMetrics

DashMetrics e um SaaS de dashboard de metricas para criadores de conteudo e pequenos negocios. O app permite criar projetos/canais, importar dados por CSV, inserir pontos manualmente, acompanhar KPIs e compartilhar dashboards publicos somente leitura.

Este projeto foi desenvolvido como peca de portfolio, com foco em demonstrar produto, arquitetura de frontend e integracao segura com Supabase.

## Demo

- Rota demonstrativa sem login: `/demo`
- App local: `http://localhost:3002`

A demo usa dados realistas em memoria para que recrutadores e avaliadores consigam ver a experiencia sem criar conta.

## Stack

- Next.js 15 App Router
- React 19
- TypeScript
- Tailwind CSS v4
- Supabase Auth, PostgreSQL e RLS
- Recharts
- Papaparse
- jsPDF e html2canvas

## Funcionalidades

- Autenticacao com Supabase Auth
- Projetos/canais por usuario
- Row Level Security por dono do dashboard
- Importacao CSV com mapeamento de colunas
- Entrada manual de metricas por data
- KPIs com total, variacao semanal e variacao mensal
- Graficos de linha, barra e area
- Filtros por periodo: 7d, 30d, 90d e personalizado
- Exportacao do dashboard em PDF
- Link publico somente leitura via token
- Dashboard demo sem login para portfolio

## Rodando localmente

```powershell
npm.cmd install
npm.cmd run dev -- --port 3002
```

Crie `.env.local` com:

```env
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sua-chave-publishable
```

## Banco de dados

Execute o arquivo [supabase/schema.sql](supabase/schema.sql) no SQL Editor do Supabase.

O schema cria:

- `dashboards`
- `metrics`
- `data_points`
- indices
- triggers de `updated_at`
- politicas RLS por usuario autenticado
- funcao `get_public_dashboard(p_share_token text)` para leitura publica por token

Depois de aplicar o SQL, confirme que o final do arquivo executou:

```sql
notify pgrst, 'reload schema';
```

Isso recarrega o cache do PostgREST e evita erro `PGRST202` na rota publica.

## Scripts

```powershell
npm.cmd run lint
npm.cmd run test
npm.cmd run build
```

## Decisoes tecnicas

- A rota `/dashboard` e protegida por sessao Supabase no servidor.
- A rota `/share/[shareToken]` nao ignora RLS diretamente; ela usa uma RPC token-gated e somente leitura.
- O importador CSV normaliza datas em ISO e formato brasileiro.
- Os calculos de KPI ficam isolados em `src/lib/kpi.ts`, facilitando testes unitarios.
- A rota `/demo` reutiliza o mesmo componente de dashboard em modo somente leitura.

## Melhorias futuras

- Edicao e exclusao de projetos, metricas e pontos
- Historico de importacoes CSV
- Teste E2E do fluxo completo com Playwright
- Tema claro/escuro
- Mais opcoes de visualizacao e comparacao entre metricas
