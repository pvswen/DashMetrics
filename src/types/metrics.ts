export type ISODateString = string;

export type PeriodPreset = "7d" | "30d" | "90d" | "custom";

export interface Dashboard {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  color: string;
  shareToken: string;
  isPublic: boolean;
}

export interface Metric {
  id: string;
  dashboardId: string;
  name: string;
  unit: string;
  color: string;
}

export interface DataPoint {
  id: string;
  metricId: string;
  date: ISODateString;
  value: number;
}

export interface MetricSeries {
  metric: Metric;
  points: DataPoint[];
}

export interface DashboardDataset {
  dashboard: Dashboard;
  series: MetricSeries[];
}

export interface MetricColumnMapping {
  sourceColumn: string;
  metricName: string;
  unit: string;
  color: string;
  enabled: boolean;
}

export interface ColumnMapping {
  dateColumn: string;
  metricColumns: MetricColumnMapping[];
}

export interface ImportedMetricDefinition {
  sourceColumn: string;
  name: string;
  unit: string;
  color: string;
}

export interface ImportedMetricPoint {
  sourceColumn: string;
  metricName: string;
  unit: string;
  color: string;
  date: ISODateString;
  value: number;
}

export interface CSVImportResult {
  metrics: ImportedMetricDefinition[];
  points: ImportedMetricPoint[];
  rowCount: number;
  skippedRows: number;
}
