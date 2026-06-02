import type { SupabaseClient } from "@supabase/supabase-js";

import type { Dashboard, DashboardDataset, DataPoint, Metric, MetricSeries } from "@/types/metrics";

export interface DataPointRow {
  id: string;
  metric_id: string;
  date: string;
  value: number | string;
}

export interface MetricRow {
  id: string;
  dashboard_id: string;
  name: string;
  unit: string | null;
  color: string;
  data_points?: DataPointRow[] | null;
}

export interface DashboardRow {
  id: string;
  user_id?: string | null;
  name: string;
  description: string | null;
  color: string;
  share_token: string;
  is_public: boolean;
  metrics?: MetricRow[] | null;
}

export type DashboardSupabaseClient = SupabaseClient;

const dashboardSelect = `
  id,
  user_id,
  name,
  description,
  color,
  share_token,
  is_public,
  metrics (
    id,
    dashboard_id,
    name,
    unit,
    color,
    data_points (
      id,
      metric_id,
      date,
      value
    )
  )
`;

export async function fetchDashboardDatasets(
  supabase: DashboardSupabaseClient,
): Promise<DashboardDataset[]> {
  const { data, error } = await supabase
    .from("dashboards")
    .select(dashboardSelect)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as DashboardRow[]).map(normalizeDashboardRow);
}

export async function fetchDashboardDataset(
  supabase: DashboardSupabaseClient,
  dashboardId: string,
): Promise<DashboardDataset> {
  const { data, error } = await supabase
    .from("dashboards")
    .select(dashboardSelect)
    .eq("id", dashboardId)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return normalizeDashboardRow(data as DashboardRow);
}

export async function fetchPublicDashboardDataset(
  supabase: DashboardSupabaseClient,
  shareToken: string,
): Promise<DashboardDataset | null> {
  const { data, error } = await supabase.rpc("get_public_dashboard", {
    p_share_token: shareToken,
  });

  if (error) {
    if (error.code === "PGRST202") {
      return null;
    }

    throw new Error(error.message);
  }

  if (!data || Object.keys(data as Record<string, unknown>).length === 0) {
    return null;
  }

  return normalizePublicDashboard(data as PublicDashboardPayload);
}

export function normalizeDashboardRow(row: DashboardRow): DashboardDataset {
  const dashboard: Dashboard = {
    id: row.id,
    userId: row.user_id ?? "",
    name: row.name,
    description: row.description,
    color: row.color,
    shareToken: row.share_token,
    isPublic: row.is_public,
  };
  const series: MetricSeries[] = (row.metrics ?? [])
    .map((metricRow) => ({
      metric: normalizeMetricRow(metricRow),
      points: (metricRow.data_points ?? []).map(normalizeDataPointRow).sort(sortPoints),
    }))
    .sort((a, b) => a.metric.name.localeCompare(b.metric.name));

  return {
    dashboard,
    series,
  };
}

interface PublicDashboardPayload {
  dashboard: {
    id: string;
    name: string;
    description: string | null;
    color: string;
    shareToken: string;
    isPublic: boolean;
  };
  series: Array<{
    metric: {
      id: string;
      dashboardId: string;
      name: string;
      unit: string | null;
      color: string;
    };
    points: Array<{
      id: string;
      metricId: string;
      date: string;
      value: number | string;
    }>;
  }>;
}

function normalizePublicDashboard(payload: PublicDashboardPayload): DashboardDataset {
  return {
    dashboard: {
      id: payload.dashboard.id,
      userId: "",
      name: payload.dashboard.name,
      description: payload.dashboard.description,
      color: payload.dashboard.color,
      shareToken: payload.dashboard.shareToken,
      isPublic: payload.dashboard.isPublic,
    },
    series: payload.series.map((series) => ({
      metric: {
        id: series.metric.id,
        dashboardId: series.metric.dashboardId,
        name: series.metric.name,
        unit: series.metric.unit ?? "",
        color: series.metric.color,
      },
      points: series.points
        .map((point) => ({
          id: point.id,
          metricId: point.metricId,
          date: point.date,
          value: Number(point.value),
        }))
        .sort(sortPoints),
    })),
  };
}

function normalizeMetricRow(row: MetricRow): Metric {
  return {
    id: row.id,
    dashboardId: row.dashboard_id,
    name: row.name,
    unit: row.unit ?? "",
    color: row.color,
  };
}

function normalizeDataPointRow(row: DataPointRow): DataPoint {
  return {
    id: row.id,
    metricId: row.metric_id,
    date: row.date,
    value: Number(row.value),
  };
}

function sortPoints(a: DataPoint, b: DataPoint) {
  return a.date.localeCompare(b.date);
}
