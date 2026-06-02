import type { PercentageChange } from "@/lib/kpi";

export function formatMetricValue(value: number, unit: string): string {
  const normalizedUnit = unit.trim().toLowerCase();

  if (normalizedUnit === "r$" || normalizedUnit === "brl") {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    }).format(value);
  }

  if (normalizedUnit === "%") {
    return `${formatNumber(value)}%`;
  }

  return unit ? `${formatNumber(value)} ${unit}` : formatNumber(value);
}

export function formatPercentageChange(change: PercentageChange): string {
  if (change.direction === "new") {
    return "Novo";
  }

  if (change.percentage === null) {
    return "Sem base";
  }

  const prefix = change.percentage > 0 ? "+" : "";

  return `${prefix}${change.percentage.toFixed(1)}%`;
}

export function formatShortDate(date: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00.000Z`));
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}
