"use client";

import { useMemo, useState } from "react";
import Papa from "papaparse";
import { Check, FileSpreadsheet, Upload } from "lucide-react";

import { normalizeDateValue, parseMetricValue, toMetricName } from "@/lib/csv";
import type {
  CSVImportResult,
  ColumnMapping,
  ImportedMetricDefinition,
  ImportedMetricPoint,
  MetricColumnMapping,
} from "@/types/metrics";

type CSVRow = Record<string, string>;

interface CSVImporterProps {
  onImport: (result: CSVImportResult) => void;
}

const defaultMetricColors = ["#2563eb", "#16a34a", "#f97316", "#7c3aed", "#0891b2", "#db2777"];

export function CSVImporter({ onImport }: CSVImporterProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<CSVRow[]>([]);
  const [fields, setFields] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastImport, setLastImport] = useState<CSVImportResult | null>(null);

  const selectedMetricCount = useMemo(
    () => mapping?.metricColumns.filter((metric) => metric.enabled).length ?? 0,
    [mapping],
  );

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setFileName(file.name);
    setError(null);
    setLastImport(null);

    Papa.parse<CSVRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        const parsedRows = result.data.filter((row) =>
          Object.values(row).some((value) => String(value ?? "").trim() !== ""),
        );
        const parsedFields = result.meta.fields?.filter(Boolean) ?? Object.keys(parsedRows[0] ?? {});

        if (result.errors.length > 0) {
          setError(result.errors[0]?.message ?? "Nao foi possivel ler o CSV.");
        }

        if (parsedRows.length === 0 || parsedFields.length === 0) {
          setRows([]);
          setFields([]);
          setMapping(null);
          setError("O arquivo nao tem linhas validas para importar.");
          return;
        }

        setRows(parsedRows);
        setFields(parsedFields);
        setMapping(createInitialMapping(parsedFields));
      },
      error: (parseError) => {
        setError(parseError.message);
      },
    });
  }

  function updateDateColumn(dateColumn: string) {
    setMapping((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        dateColumn,
        metricColumns: current.metricColumns.map((metric) => ({
          ...metric,
          enabled: metric.sourceColumn !== dateColumn && metric.enabled,
        })),
      };
    });
  }

  function updateMetricColumn(sourceColumn: string, patch: Partial<MetricColumnMapping>) {
    setMapping((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        metricColumns: current.metricColumns.map((metric) =>
          metric.sourceColumn === sourceColumn ? { ...metric, ...patch } : metric,
        ),
      };
    });
  }

  function handleImport() {
    if (!mapping) {
      return;
    }

    const selectedMetrics = mapping.metricColumns.filter(
      (metric) => metric.enabled && metric.sourceColumn !== mapping.dateColumn,
    );
    const metrics: ImportedMetricDefinition[] = selectedMetrics.map((metric) => ({
      sourceColumn: metric.sourceColumn,
      name: metric.metricName.trim() || toMetricName(metric.sourceColumn),
      unit: metric.unit.trim(),
      color: metric.color,
    }));
    const points: ImportedMetricPoint[] = [];
    let skippedRows = 0;

    for (const row of rows) {
      const date = normalizeDateValue(row[mapping.dateColumn]);
      let acceptedInRow = false;

      if (!date) {
        skippedRows += 1;
        continue;
      }

      for (const metric of selectedMetrics) {
        const value = parseMetricValue(row[metric.sourceColumn]);

        if (value === null) {
          continue;
        }

        points.push({
          sourceColumn: metric.sourceColumn,
          metricName: metric.metricName.trim() || toMetricName(metric.sourceColumn),
          unit: metric.unit.trim(),
          color: metric.color,
          date,
          value,
        });
        acceptedInRow = true;
      }

      if (!acceptedInRow) {
        skippedRows += 1;
      }
    }

    if (points.length === 0) {
      setError("Nenhum ponto valido foi encontrado com o mapeamento atual.");
      return;
    }

    const result: CSVImportResult = {
      metrics,
      points,
      rowCount: rows.length,
      skippedRows,
    };

    setError(null);
    setLastImport(result);
    onImport(result);
  }

  return (
    <section className="rounded-lg border border-line/90 bg-white/95 p-5 shadow-[0_18px_45px_rgba(18,24,38,0.06)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">Importar CSV</h2>
          <p className="mt-1 text-sm text-muted">
            Mapeie uma coluna de data e uma ou mais colunas numericas de metricas.
          </p>
        </div>
        <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-semibold text-foreground shadow-sm transition hover:border-brand hover:text-brand">
          <Upload className="h-4 w-4" />
          Selecionar CSV
          <input accept=".csv,text/csv" className="sr-only" type="file" onChange={handleFileChange} />
        </label>
      </div>

      {fileName ? (
        <div className="mt-4 flex items-center gap-2 rounded-md border border-line bg-surface-soft px-3 py-2 text-sm text-foreground">
          <FileSpreadsheet className="h-4 w-4 text-brand" />
          <span className="truncate">{fileName}</span>
          <span className="ml-auto shrink-0">{rows.length} linhas</span>
        </div>
      ) : null}

      {error ? (
        <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      {mapping ? (
        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]">
          <div className="space-y-4">
            <label className="block text-sm font-medium text-foreground">
              Coluna de data
              <select
                className="mt-1 h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-foreground outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                value={mapping.dateColumn}
                onChange={(event) => updateDateColumn(event.target.value)}
              >
                {fields.map((field) => (
                  <option key={field} value={field}>
                    {field}
                  </option>
                ))}
              </select>
            </label>

            <div className="overflow-hidden rounded-md border border-line">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-surface-soft text-xs font-semibold uppercase text-muted">
                  <tr>
                    {fields.slice(0, 5).map((field) => (
                      <th key={field} className="px-3 py-2">
                        {field}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line bg-white text-foreground">
                  {rows.slice(0, 5).map((row, index) => (
                    <tr key={`${fileName}-${index}`}>
                      {fields.slice(0, 5).map((field) => (
                        <td key={field} className="max-w-[180px] truncate px-3 py-2">
                          {row[field]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-foreground">Metricas</h3>
              <span className="text-xs text-muted">{selectedMetricCount} selecionadas</span>
            </div>
            <div className="max-h-[360px] space-y-2 overflow-auto pr-1">
              {mapping.metricColumns.map((metric) => (
                <div key={metric.sourceColumn} className="rounded-md border border-line bg-white p-3">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <input
                      checked={metric.enabled}
                      className="h-4 w-4 rounded border-line text-brand"
                      disabled={metric.sourceColumn === mapping.dateColumn}
                      type="checkbox"
                      onChange={(event) =>
                        updateMetricColumn(metric.sourceColumn, { enabled: event.target.checked })
                      }
                    />
                    <span className="truncate">{metric.sourceColumn}</span>
                  </label>
                  <div className="mt-3 grid grid-cols-[1fr_76px_44px] gap-2">
                    <input
                      className="h-9 min-w-0 rounded-md border border-line px-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                      placeholder="Nome da metrica"
                      value={metric.metricName}
                      onChange={(event) =>
                        updateMetricColumn(metric.sourceColumn, { metricName: event.target.value })
                      }
                    />
                    <input
                      className="h-9 rounded-md border border-line px-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                      placeholder="Un."
                      value={metric.unit}
                      onChange={(event) =>
                        updateMetricColumn(metric.sourceColumn, { unit: event.target.value })
                      }
                    />
                    <input
                      aria-label={`Cor de ${metric.sourceColumn}`}
                      className="h-9 w-11 rounded-md border border-line bg-white p-1"
                      type="color"
                      value={metric.color}
                      onChange={(event) =>
                        updateMetricColumn(metric.sourceColumn, { color: event.target.value })
                      }
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-strong disabled:cursor-not-allowed disabled:bg-slate-300"
              disabled={selectedMetricCount === 0}
              type="button"
              onClick={handleImport}
            >
              <Check className="h-4 w-4" />
              Aplicar importacao
            </button>
          </div>
        </div>
      ) : null}

      {lastImport ? (
        <p className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {lastImport.points.length} pontos importados. {lastImport.skippedRows} linhas ignoradas.
        </p>
      ) : null}
    </section>
  );
}

function createInitialMapping(fields: string[]): ColumnMapping {
  const dateColumn =
    fields.find((field) => /^(date|data|dia|created_at|periodo)$/i.test(field.trim())) ?? fields[0];

  return {
    dateColumn,
    metricColumns: fields.map((field, index) => ({
      sourceColumn: field,
      metricName: toMetricName(field),
      unit: "",
      color: defaultMetricColors[index % defaultMetricColors.length],
      enabled: field !== dateColumn && index <= 3,
    })),
  };
}
