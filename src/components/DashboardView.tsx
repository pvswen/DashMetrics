"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CalendarDays,
  Check,
  Download,
  Link2,
  Loader2,
  LogOut,
  Plus,
  Save,
} from "lucide-react";

import { CSVImporter } from "@/components/CSVImporter";
import { KPICards } from "@/components/KPICards";
import { slugify } from "@/lib/csv";
import { portfolioDemoDataset } from "@/lib/demo-data";
import { formatMetricValue, formatShortDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { fetchDashboardDataset } from "@/lib/supabase/dashboard-data";
import type {
  CSVImportResult,
  Dashboard,
  DashboardDataset,
  Metric,
  MetricSeries,
  PeriodPreset,
} from "@/types/metrics";

type ChartRow = {
  date: string;
  [metricId: string]: number | string;
};

interface DashboardViewProps {
  initialDatasets: DashboardDataset[];
  readOnly?: boolean;
  userEmail?: string | null;
}

interface StatusMessage {
  tone: "success" | "error" | "info";
  text: string;
}

interface ProjectFormState {
  name: string;
  description: string;
  color: string;
}

interface MetricFormState {
  name: string;
  unit: string;
  color: string;
}

interface ManualPointFormState {
  metricId: string;
  date: string;
  value: string;
}

const periodLabels: Record<PeriodPreset, string> = {
  "7d": "7d",
  "30d": "30d",
  "90d": "90d",
  custom: "Personalizado",
};

const statusClasses: Record<StatusMessage["tone"], string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  error: "border-rose-200 bg-rose-50 text-rose-700",
  info: "border-sky-200 bg-sky-50 text-sky-700",
};

const today = new Date().toISOString().slice(0, 10);

export function DashboardView({
  initialDatasets,
  readOnly = false,
  userEmail = null,
}: DashboardViewProps) {
  const router = useRouter();
  const supabase = useMemo(() => (readOnly ? null : createClient()), [readOnly]);
  const [datasets, setDatasets] = useState<DashboardDataset[]>(initialDatasets);
  const [activeDashboardId, setActiveDashboardId] = useState(initialDatasets[0]?.dashboard.id ?? "");
  const [period, setPeriod] = useState<PeriodPreset>("30d");
  const [customStart, setCustomStart] = useState(shiftIsoDate(today, -29));
  const [customEnd, setCustomEnd] = useState(today);
  const [projectForm, setProjectForm] = useState<ProjectFormState>({
    name: "",
    description: "",
    color: "#2563eb",
  });
  const [metricForm, setMetricForm] = useState<MetricFormState>({
    name: "",
    unit: "",
    color: "#2563eb",
  });
  const [manualPointForm, setManualPointForm] = useState<ManualPointFormState>({
    metricId: "",
    date: today,
    value: "",
  });
  const [showProjectForm, setShowProjectForm] = useState(initialDatasets.length === 0);
  const [isBusy, setIsBusy] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const dashboardRef = useRef<HTMLDivElement>(null);
  const projectFormRef = useRef<HTMLDivElement>(null);

  const activeDataset = datasets.find((item) => item.dashboard.id === activeDashboardId) ?? null;
  const filteredSeries = useMemo(
    () => filterSeries(activeDataset?.series ?? [], period, customStart, customEnd),
    [activeDataset?.series, customEnd, customStart, period],
  );
  const chartRows = useMemo(() => buildChartRows(filteredSeries), [filteredSeries]);
  useEffect(() => {
    if (activeDataset?.series[0]?.metric.id && !manualPointForm.metricId) {
      setManualPointForm((current) => ({
        ...current,
        metricId: activeDataset.series[0]?.metric.id ?? "",
      }));
    }
  }, [activeDataset?.series, manualPointForm.metricId]);

  async function refreshDataset(dashboardId: string) {
    if (!supabase) {
      return;
    }

    const nextDataset = await fetchDashboardDataset(supabase, dashboardId);

    setDatasets((current) =>
      current.map((item) => (item.dashboard.id === dashboardId ? nextDataset : item)),
    );
  }

  async function seedDashboardWithExample(dashboardId: string) {
    if (!supabase) {
      return;
    }

    const metricPayload = portfolioDemoDataset.series.map((series) => ({
      dashboard_id: dashboardId,
      name: series.metric.name,
      unit: series.metric.unit,
      color: series.metric.color,
    }));
    const { data: savedMetrics, error: metricError } = await supabase
      .from("metrics")
      .upsert(metricPayload, { onConflict: "dashboard_id,name" })
      .select("id,name");

    if (metricError) {
      throw new Error(metricError.message);
    }

    const metricByName = new Map((savedMetrics ?? []).map((metric) => [metric.name, metric.id]));
    const pointPayload = portfolioDemoDataset.series.flatMap((series) => {
      const metricId = metricByName.get(series.metric.name);

      if (!metricId) {
        return [];
      }

      return series.points.map((point) => ({
        metric_id: metricId,
        date: point.date,
        value: point.value,
      }));
    });

    const { error: pointError } = await supabase
      .from("data_points")
      .upsert(pointPayload, { onConflict: "metric_id,date" });

    if (pointError) {
      throw new Error(pointError.message);
    }
  }

  async function handleCreateExampleDashboard() {
    if (!supabase) {
      return;
    }

    setIsBusy(true);
    setStatus(null);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error(userError?.message ?? "Sessao expirada. Entre novamente.");
      }

      const { data, error } = await supabase
        .from("dashboards")
        .insert({
          user_id: user.id,
          name: portfolioDemoDataset.dashboard.name,
          description: portfolioDemoDataset.dashboard.description,
          color: portfolioDemoDataset.dashboard.color,
        })
        .select("id,user_id,name,description,color,share_token,is_public")
        .single();

      if (error) {
        throw new Error(error.message);
      }

      await seedDashboardWithExample(data.id);
      const createdDataset = await fetchDashboardDataset(supabase, data.id);

      setDatasets((current) => [...current, createdDataset]);
      setActiveDashboardId(createdDataset.dashboard.id);
      setShowProjectForm(false);
      setStatus({ tone: "success", text: "Dashboard de exemplo criado." });
    } catch (error) {
      setStatus({ tone: "error", text: getErrorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  }

  async function handleSeedCurrentDashboard() {
    if (!activeDataset) {
      return;
    }

    setIsBusy(true);
    setStatus(null);

    try {
      await seedDashboardWithExample(activeDataset.dashboard.id);
      await refreshDataset(activeDataset.dashboard.id);
      setStatus({ tone: "success", text: "Dados de exemplo adicionados." });
    } catch (error) {
      setStatus({ tone: "error", text: getErrorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  }

  async function handleCreateProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!supabase) {
      return;
    }

    const name = projectForm.name.trim();

    if (!name) {
      setStatus({ tone: "error", text: "Informe um nome para o projeto." });
      return;
    }

    setIsBusy(true);
    setStatus(null);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error(userError?.message ?? "Sessao expirada. Entre novamente.");
      }

      const { data, error } = await supabase
        .from("dashboards")
        .insert({
          user_id: user.id,
          name,
          description: projectForm.description.trim() || null,
          color: projectForm.color,
        })
        .select("id,user_id,name,description,color,share_token,is_public")
        .single();

      if (error) {
        throw new Error(error.message);
      }

      const createdDataset: DashboardDataset = {
        dashboard: normalizeDashboard(data),
        series: [],
      };

      setDatasets((current) => [...current, createdDataset]);
      setActiveDashboardId(createdDataset.dashboard.id);
      setProjectForm({ name: "", description: "", color: "#2563eb" });
      setShowProjectForm(false);
      setStatus({ tone: "success", text: "Projeto criado." });
    } catch (error) {
      setStatus({ tone: "error", text: getErrorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  }

  async function handleCreateMetric(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!supabase || !activeDataset) {
      return;
    }

    const name = metricForm.name.trim();

    if (!name) {
      setStatus({ tone: "error", text: "Informe um nome para a metrica." });
      return;
    }

    setIsBusy(true);
    setStatus(null);

    try {
      const { data, error } = await supabase
        .from("metrics")
        .upsert(
          {
            dashboard_id: activeDataset.dashboard.id,
            name,
            unit: metricForm.unit.trim(),
            color: metricForm.color,
          },
          { onConflict: "dashboard_id,name" },
        )
        .select("id,dashboard_id,name,unit,color")
        .single();

      if (error) {
        throw new Error(error.message);
      }

      await refreshDataset(activeDataset.dashboard.id);
      setManualPointForm((current) => ({
        ...current,
        metricId: data.id,
      }));
      setMetricForm({ name: "", unit: "", color: "#2563eb" });
      setStatus({ tone: "success", text: "Metrica criada." });
    } catch (error) {
      setStatus({ tone: "error", text: getErrorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  }

  async function handleManualPoint(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!supabase || !activeDataset) {
      return;
    }

    const value = Number(manualPointForm.value.replace(",", "."));

    if (!manualPointForm.metricId || !manualPointForm.date || !Number.isFinite(value)) {
      setStatus({ tone: "error", text: "Selecione metrica, data e valor numerico." });
      return;
    }

    setIsBusy(true);
    setStatus(null);

    try {
      const { error } = await supabase.from("data_points").upsert(
        {
          metric_id: manualPointForm.metricId,
          date: manualPointForm.date,
          value,
        },
        { onConflict: "metric_id,date" },
      );

      if (error) {
        throw new Error(error.message);
      }

      await refreshDataset(activeDataset.dashboard.id);
      setManualPointForm((current) => ({ ...current, value: "" }));
      setStatus({ tone: "success", text: "Ponto salvo." });
    } catch (error) {
      setStatus({ tone: "error", text: getErrorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  }

  async function handleCsvImport(result: CSVImportResult) {
    if (!supabase || !activeDataset) {
      return;
    }

    setIsBusy(true);
    setStatus(null);

    try {
      const metricPayload = result.metrics.map((metric) => ({
        dashboard_id: activeDataset.dashboard.id,
        name: metric.name,
        unit: metric.unit,
        color: metric.color,
      }));
      const { data: savedMetrics, error: metricError } = await supabase
        .from("metrics")
        .upsert(metricPayload, { onConflict: "dashboard_id,name" })
        .select("id,dashboard_id,name,unit,color");

      if (metricError) {
        throw new Error(metricError.message);
      }

      const metricByName = new Map((savedMetrics ?? []).map((metric) => [metric.name, metric.id]));
      const pointPayload = result.points
        .map((point) => {
          const metricId = metricByName.get(point.metricName);

          if (!metricId) {
            return null;
          }

          return {
            metric_id: metricId,
            date: point.date,
            value: point.value,
          };
        })
        .filter((point): point is { metric_id: string; date: string; value: number } => point !== null);

      if (pointPayload.length === 0) {
        throw new Error("Nenhum ponto valido foi gerado para salvar.");
      }

      const { error: pointError } = await supabase
        .from("data_points")
        .upsert(pointPayload, { onConflict: "metric_id,date" });

      if (pointError) {
        throw new Error(pointError.message);
      }

      await refreshDataset(activeDataset.dashboard.id);
      setStatus({
        tone: "success",
        text: `${pointPayload.length} pontos importados e salvos no Supabase.`,
      });
    } catch (error) {
      setStatus({ tone: "error", text: getErrorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  }

  function handleNewProjectClick() {
    setShowProjectForm(true);
    window.setTimeout(() => {
      projectFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }

  async function handleTogglePublic(): Promise<Dashboard | null> {
    if (!supabase || !activeDataset) {
      return null;
    }

    setIsBusy(true);
    setStatus(null);

    try {
      const { data, error } = await supabase
        .from("dashboards")
        .update({ is_public: !activeDataset.dashboard.isPublic })
        .eq("id", activeDataset.dashboard.id)
        .select("id,user_id,name,description,color,share_token,is_public")
        .single();

      if (error) {
        throw new Error(error.message);
      }

      const updatedDashboard = normalizeDashboard(data);
      setDatasets((current) =>
        current.map((item) =>
          item.dashboard.id === updatedDashboard.id
            ? { ...item, dashboard: updatedDashboard }
            : item,
        ),
      );
      setStatus({
        tone: "success",
        text: updatedDashboard.isPublic ? "Link publico ativado." : "Link publico desativado.",
      });
      return updatedDashboard;
    } catch (error) {
      setStatus({ tone: "error", text: getErrorMessage(error) });
      return null;
    } finally {
      setIsBusy(false);
    }
  }

  async function handleCopyPublicLink() {
    if (!activeDataset) {
      return;
    }

    let dashboard = activeDataset.dashboard;

    if (!dashboard.isPublic) {
      const updatedDashboard = await handleTogglePublic();

      if (!updatedDashboard) {
        return;
      }

      dashboard = updatedDashboard;
    }

    const url = `${window.location.origin}/share/${dashboard.shareToken}`;

    try {
      await navigator.clipboard.writeText(url);
      setStatus({ tone: "success", text: "Link publico ativado e copiado." });
    } catch {
      setStatus({ tone: "info", text: `Link publico: ${url}` });
    }
  }

  async function handleExportPdf() {
    if (!dashboardRef.current) {
      return;
    }

    if (!activeDataset) {
      return;
    }

    setIsExporting(true);
    setStatus(null);
    document.body.classList.add("pdf-export-mode");

    try {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const canvas = await html2canvas(dashboardRef.current, {
        backgroundColor: "#f6f7f9",
        scale: 2,
      });
      const image = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imageHeight = (canvas.height * pageWidth) / canvas.width;
      let remainingHeight = imageHeight;
      let position = 0;

      pdf.addImage(image, "PNG", 0, position, pageWidth, imageHeight);
      remainingHeight -= pageHeight;

      while (remainingHeight > 0) {
        position -= pageHeight;
        pdf.addPage();
        pdf.addImage(image, "PNG", 0, position, pageWidth, imageHeight);
        remainingHeight -= pageHeight;
      }

      pdf.save(`${slugify(activeDataset?.dashboard.name ?? "dashmetrics")}.pdf`);
    } catch (error) {
      setStatus({ tone: "error", text: `Nao foi possivel exportar o PDF: ${getErrorMessage(error)}` });
    } finally {
      document.body.classList.remove("pdf-export-mode");
      setIsExporting(false);
    }
  }

  async function handleSignOut() {
    if (!supabase) {
      return;
    }

    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-5 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-5 rounded-lg border border-line/90 bg-white/92 p-5 shadow-[0_18px_45px_rgba(18,24,38,0.07)] lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <Image
              src="/brand/dashmetrics-mark.svg"
              alt="DashMetrics"
              width={96}
              height={96}
              className="size-12 shrink-0"
              priority
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-semibold tracking-tight text-foreground">
                  DashMetrics
                </span>
                <span className="h-1 w-1 rounded-full bg-accent" aria-hidden />
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                  {readOnly ? "Visualizacao publica" : userEmail}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {activeDataset?.dashboard.name ?? "Crie seu primeiro projeto"}
              </h1>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
                {activeDataset?.dashboard.description ??
                  "Importe um CSV ou insira metricas manualmente para acompanhar crescimento."}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {!readOnly ? (
              <>
                {datasets.length > 1 ? (
                  <select
                    className="h-10 rounded-md border border-line bg-white px-3 text-sm text-foreground shadow-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                    value={activeDashboardId}
                    onChange={(event) => setActiveDashboardId(event.target.value)}
                  >
                    {datasets.map((dataset) => (
                      <option key={dataset.dashboard.id} value={dataset.dashboard.id}>
                        {dataset.dashboard.name}
                      </option>
                    ))}
                  </select>
                ) : null}
                <button
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-semibold text-foreground shadow-sm transition hover:border-brand hover:text-brand"
                  type="button"
                  onClick={handleNewProjectClick}
                >
                  <Plus className="h-4 w-4" />
                  Novo projeto
                </button>
                {activeDataset ? (
                  <button
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-semibold text-foreground shadow-sm transition hover:border-brand hover:text-brand"
                    disabled={isBusy}
                    type="button"
                    onClick={handleCopyPublicLink}
                  >
                    <Link2 className="h-4 w-4" />
                    {activeDataset.dashboard.isPublic ? "Copiar link" : "Ativar link"}
                  </button>
                ) : null}
              </>
            ) : null}
            {activeDataset ? (
              <button
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-strong disabled:cursor-wait disabled:bg-slate-400"
                disabled={isExporting}
                type="button"
                onClick={handleExportPdf}
              >
                <Download className="h-4 w-4" />
                {isExporting ? "Exportando" : "PDF"}
              </button>
            ) : null}
            {!readOnly ? (
              <button
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-semibold text-foreground shadow-sm transition hover:border-brand hover:text-brand"
                type="button"
                onClick={handleSignOut}
              >
                <LogOut className="h-4 w-4" />
                Sair
              </button>
            ) : null}
          </div>
        </header>

        {status ? (
          <p className={`rounded-md border px-3 py-2 text-sm font-medium shadow-sm ${statusClasses[status.tone]}`}>
            {status.text}
          </p>
        ) : null}

        {!readOnly && showProjectForm ? (
          <div ref={projectFormRef}>
            <ProjectForm
              form={projectForm}
              isBusy={isBusy}
              onChange={setProjectForm}
              onSubmit={handleCreateProject}
            />
          </div>
        ) : null}

        {activeDataset ? (
          <div ref={dashboardRef} className="flex flex-col gap-5" data-pdf-root>
            <section className="flex flex-col gap-3 rounded-lg border border-line/90 bg-white/95 p-3 shadow-[0_14px_34px_rgba(18,24,38,0.05)] lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <CalendarDays className="h-4 w-4 text-brand" />
                Periodo
              </div>

              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="grid grid-cols-4 gap-1 rounded-md bg-surface-soft p-1">
                  {(Object.keys(periodLabels) as PeriodPreset[]).map((option) => (
                    <button
                      key={option}
                      className={`h-9 rounded px-3 text-sm font-medium transition ${
                        period === option
                          ? "bg-white text-foreground shadow-sm"
                          : "text-muted hover:text-foreground"
                      }`}
                      type="button"
                      onClick={() => setPeriod(option)}
                    >
                      {periodLabels[option]}
                    </button>
                  ))}
                </div>

                {period === "custom" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className="h-9 rounded-md border border-line bg-white px-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                      type="date"
                      value={customStart}
                      onChange={(event) => setCustomStart(event.target.value)}
                    />
                    <input
                      className="h-9 rounded-md border border-line bg-white px-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                      type="date"
                      value={customEnd}
                      onChange={(event) => setCustomEnd(event.target.value)}
                    />
                  </div>
                ) : null}
              </div>
            </section>

            {activeDataset.series.length > 0 ? (
              <>
                <KPICards series={filteredSeries} />
                <Charts chartRows={chartRows} filteredSeries={filteredSeries} />
              </>
            ) : (
              <section className="rounded-lg border border-dashed border-line bg-white/95 p-8 text-center shadow-[0_18px_45px_rgba(18,24,38,0.05)]">
                <h2 className="text-base font-semibold text-foreground">Nenhuma metrica ainda</h2>
                <p className="mt-1 text-sm text-muted">
                  Crie uma metrica manualmente ou importe um CSV para preencher este dashboard.
                </p>
                {!readOnly ? (
                  <button
                    className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-strong disabled:cursor-wait disabled:bg-slate-400"
                    disabled={isBusy}
                    type="button"
                    onClick={handleSeedCurrentDashboard}
                  >
                    {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    Preencher com exemplo
                  </button>
                ) : null}
              </section>
            )}
          </div>
        ) : !readOnly ? (
          <section className="rounded-lg border border-line/90 bg-white/95 p-8 text-center shadow-[0_18px_45px_rgba(18,24,38,0.06)]">
            <h2 className="text-lg font-semibold text-foreground">Comece com um dashboard pronto</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted">
              Para demonstracao e portfólio, crie um projeto com dados realistas de crescimento,
              engajamento, receita e leads. Depois voce pode editar ou importar seus proprios CSVs.
            </p>
            <button
              className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-strong disabled:cursor-wait disabled:bg-slate-400"
              disabled={isBusy}
              type="button"
              onClick={handleCreateExampleDashboard}
            >
              {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Criar exemplo
            </button>
          </section>
        ) : null}

        {!readOnly && activeDataset ? (
          <section className="grid gap-4 xl:grid-cols-2">
            <MetricForm
              form={metricForm}
              isBusy={isBusy}
              onChange={setMetricForm}
              onSubmit={handleCreateMetric}
            />
            <ManualPointForm
              form={manualPointForm}
              isBusy={isBusy}
              metrics={activeDataset.series.map((series) => series.metric)}
              onChange={setManualPointForm}
              onSubmit={handleManualPoint}
            />
          </section>
        ) : null}

        {!readOnly && activeDataset ? <CSVImporter onImport={handleCsvImport} /> : null}
      </div>
    </main>
  );
}

function ProjectForm({
  form,
  isBusy,
  onChange,
  onSubmit,
}: {
  form: ProjectFormState;
  isBusy: boolean;
  onChange: (form: ProjectFormState) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form
      className="grid gap-3 rounded-lg border border-line/90 bg-white/95 p-4 shadow-[0_18px_45px_rgba(18,24,38,0.06)] lg:grid-cols-[1fr_1fr_60px_auto]"
      onSubmit={onSubmit}
    >
      <input
        className="h-10 rounded-md border border-line px-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
        placeholder="Nome do projeto ou canal"
        value={form.name}
        onChange={(event) => onChange({ ...form, name: event.target.value })}
      />
      <input
        className="h-10 rounded-md border border-line px-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
        placeholder="Descricao"
        value={form.description}
        onChange={(event) => onChange({ ...form, description: event.target.value })}
      />
      <input
        aria-label="Cor do projeto"
        className="h-10 w-full rounded-md border border-line bg-white p-1"
        type="color"
        value={form.color}
        onChange={(event) => onChange({ ...form, color: event.target.value })}
      />
      <button
        className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-strong disabled:cursor-wait disabled:bg-slate-400"
        disabled={isBusy}
        type="submit"
      >
        {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Salvar
      </button>
    </form>
  );
}

function MetricForm({
  form,
  isBusy,
  onChange,
  onSubmit,
}: {
  form: MetricFormState;
  isBusy: boolean;
  onChange: (form: MetricFormState) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="rounded-lg border border-line/90 bg-white/95 p-4 shadow-[0_18px_45px_rgba(18,24,38,0.06)]" onSubmit={onSubmit}>
      <h2 className="text-base font-semibold text-foreground">Nova metrica</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_90px_60px]">
        <input
          className="h-10 rounded-md border border-line px-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
          placeholder="Seguidores, receita, leads..."
          value={form.name}
          onChange={(event) => onChange({ ...form, name: event.target.value })}
        />
        <input
          className="h-10 rounded-md border border-line px-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
          placeholder="Un."
          value={form.unit}
          onChange={(event) => onChange({ ...form, unit: event.target.value })}
        />
        <input
          aria-label="Cor da metrica"
          className="h-10 w-full rounded-md border border-line bg-white p-1"
          type="color"
          value={form.color}
          onChange={(event) => onChange({ ...form, color: event.target.value })}
        />
      </div>
      <button
        className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-strong disabled:cursor-wait disabled:bg-slate-400"
        disabled={isBusy}
        type="submit"
      >
        {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        Criar metrica
      </button>
    </form>
  );
}

function ManualPointForm({
  form,
  isBusy,
  metrics,
  onChange,
  onSubmit,
}: {
  form: ManualPointFormState;
  isBusy: boolean;
  metrics: Metric[];
  onChange: (form: ManualPointFormState) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="rounded-lg border border-line/90 bg-white/95 p-4 shadow-[0_18px_45px_rgba(18,24,38,0.06)]" onSubmit={onSubmit}>
      <h2 className="text-base font-semibold text-foreground">Entrada manual</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_140px_120px]">
        <select
          className="h-10 rounded-md border border-line bg-white px-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
          value={form.metricId}
          onChange={(event) => onChange({ ...form, metricId: event.target.value })}
        >
          <option value="">Selecione</option>
          {metrics.map((metric) => (
            <option key={metric.id} value={metric.id}>
              {metric.name}
            </option>
          ))}
        </select>
        <input
          className="h-10 rounded-md border border-line px-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
          type="date"
          value={form.date}
          onChange={(event) => onChange({ ...form, date: event.target.value })}
        />
        <input
          className="h-10 rounded-md border border-line px-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
          inputMode="decimal"
          placeholder="Valor"
          value={form.value}
          onChange={(event) => onChange({ ...form, value: event.target.value })}
        />
      </div>
      <button
        className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-strong disabled:cursor-wait disabled:bg-slate-400"
        disabled={isBusy || metrics.length === 0}
        type="submit"
      >
        {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
        Salvar ponto
      </button>
    </form>
  );
}

function Charts({
  chartRows,
  filteredSeries,
}: {
  chartRows: ChartRow[];
  filteredSeries: MetricSeries[];
}) {
  return (
    <>
      <section className="grid gap-4 xl:grid-cols-2">
        <article className="min-w-0 rounded-lg border border-line/90 bg-white/95 p-5 shadow-[0_18px_45px_rgba(18,24,38,0.06)]">
          <div>
            <h2 className="text-base font-semibold text-foreground">Tendencia</h2>
            <p className="mt-1 text-sm text-muted">Linha diaria por metrica selecionada.</p>
          </div>
          <MeasuredChart className="mt-4 h-[320px]">
            {({ width, height }) => (
              <LineChart
                data={chartRows}
                height={height}
                margin={{ bottom: 4, left: 0, right: 8, top: 10 }}
                width={width}
              >
                <CartesianGrid stroke="#d9e0ea" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  fontSize={12}
                  tickFormatter={(value) => formatShortDate(String(value))}
                  tickLine={false}
                />
                <YAxis fontSize={12} tickLine={false} width={54} />
                <Tooltip content={<ChartTooltip series={filteredSeries} />} />
                {filteredSeries.map((series) => (
                  <Line
                    key={series.metric.id}
                    dataKey={series.metric.id}
                    dot={false}
                    name={series.metric.name}
                    stroke={series.metric.color}
                    strokeWidth={2}
                    type="monotone"
                  />
                ))}
              </LineChart>
            )}
          </MeasuredChart>
        </article>

        <article className="min-w-0 rounded-lg border border-line/90 bg-white/95 p-5 shadow-[0_18px_45px_rgba(18,24,38,0.06)]">
          <div>
            <h2 className="text-base font-semibold text-foreground">Comparativo</h2>
            <p className="mt-1 text-sm text-muted">Barras com volume por data.</p>
          </div>
          <MeasuredChart className="mt-4 h-[320px]">
            {({ width, height }) => (
              <BarChart
                data={chartRows}
                height={height}
                margin={{ bottom: 4, left: 0, right: 8, top: 10 }}
                width={width}
              >
                <CartesianGrid stroke="#d9e0ea" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  fontSize={12}
                  tickFormatter={(value) => formatShortDate(String(value))}
                  tickLine={false}
                />
                <YAxis fontSize={12} tickLine={false} width={54} />
                <Tooltip content={<ChartTooltip series={filteredSeries} />} />
                {filteredSeries.map((series) => (
                  <Bar
                    key={series.metric.id}
                    dataKey={series.metric.id}
                    fill={series.metric.color}
                    name={series.metric.name}
                    radius={[3, 3, 0, 0]}
                  />
                ))}
              </BarChart>
            )}
          </MeasuredChart>
        </article>
      </section>

      <article className="min-w-0 rounded-lg border border-line/90 bg-white/95 p-5 shadow-[0_18px_45px_rgba(18,24,38,0.06)]">
        <div>
          <h2 className="text-base font-semibold text-foreground">Acumulado</h2>
          <p className="mt-1 text-sm text-muted">Area empilhada para leitura de volume total.</p>
        </div>
        <MeasuredChart className="mt-4 h-[300px]">
          {({ width, height }) => (
            <AreaChart
              data={chartRows}
              height={height}
              margin={{ bottom: 4, left: 0, right: 8, top: 10 }}
              width={width}
            >
              <CartesianGrid stroke="#d9e0ea" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                fontSize={12}
                tickFormatter={(value) => formatShortDate(String(value))}
                tickLine={false}
              />
              <YAxis fontSize={12} tickLine={false} width={54} />
              <Tooltip content={<ChartTooltip series={filteredSeries} />} />
              {filteredSeries.map((series) => (
                <Area
                  key={series.metric.id}
                  dataKey={series.metric.id}
                  fill={series.metric.color}
                  fillOpacity={0.12}
                  name={series.metric.name}
                  stackId="1"
                  stroke={series.metric.color}
                  strokeWidth={2}
                  type="monotone"
                />
              ))}
            </AreaChart>
          )}
        </MeasuredChart>
      </article>
    </>
  );
}

interface MeasuredChartProps {
  children: (size: { width: number; height: number }) => ReactNode;
  className: string;
}

function MeasuredChart({ children, className }: MeasuredChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = containerRef.current;

    if (!element) {
      return;
    }

    const updateSize = () => {
      const rect = element.getBoundingClientRect();

      setSize({
        width: Math.max(1, Math.floor(rect.width)),
        height: Math.max(1, Math.floor(rect.height)),
      });
    };
    const observer = new ResizeObserver(updateSize);

    updateSize();
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className={`${className} min-w-0`}>
      {size.width > 1 && size.height > 1 ? children(size) : <ChartSkeleton />}
    </div>
  );
}

function ChartSkeleton() {
  return <div className="h-full w-full rounded-md bg-surface-soft" aria-hidden="true" />;
}

interface ChartTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    dataKey: string;
    value: number;
    color?: string;
  }>;
  series: MetricSeries[];
}

function ChartTooltip({ active, label, payload, series }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const seriesById = new Map(series.map((item) => [item.metric.id, item.metric]));

  return (
    <div className="min-w-48 rounded-md border border-line bg-white p-3 text-sm shadow-lg">
      <p className="font-medium text-foreground">{label ? formatShortDate(label) : ""}</p>
      <div className="mt-2 space-y-1">
        {payload.map((item) => {
          const metric = seriesById.get(item.dataKey);

          if (!metric) {
            return null;
          }

          return (
            <div key={item.dataKey} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-muted">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.color ?? metric.color }}
                />
                {metric.name}
              </span>
              <span className="font-medium text-foreground">
                {formatMetricValue(item.value, metric.unit)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function filterSeries(
  series: MetricSeries[],
  period: PeriodPreset,
  customStart: string,
  customEnd: string,
): MetricSeries[] {
  const latestDate = findLatestDate(series) ?? customEnd;
  const endDate = period === "custom" ? customEnd : latestDate;
  const presetStartOffset = period === "7d" ? -6 : period === "30d" ? -29 : -89;
  const startDate = period === "custom" ? customStart : shiftIsoDate(endDate, presetStartOffset);

  return series.map((item) => ({
    ...item,
    points: item.points.filter((point) => point.date >= startDate && point.date <= endDate),
  }));
}

function buildChartRows(series: MetricSeries[]): ChartRow[] {
  const rowsByDate = new Map<string, ChartRow>();

  for (const item of series) {
    for (const point of item.points) {
      const row = rowsByDate.get(point.date) ?? { date: point.date };

      row[item.metric.id] = point.value;
      rowsByDate.set(point.date, row);
    }
  }

  return Array.from(rowsByDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

function findLatestDate(series: MetricSeries[]): string | null {
  const dates = series.flatMap((item) => item.points.map((point) => point.date));

  if (dates.length === 0) {
    return null;
  }

  return dates.sort().at(-1) ?? null;
}

function shiftIsoDate(date: string, days: number): string {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  const shifted = new Date(parsed.getTime() + days * 24 * 60 * 60 * 1000);

  return shifted.toISOString().slice(0, 10);
}

function normalizeDashboard(row: {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  color: string;
  share_token: string;
  is_public: boolean;
}): Dashboard {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description,
    color: row.color,
    shareToken: row.share_token,
    isPublic: row.is_public,
  };
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Algo deu errado. Tente novamente.";
}
