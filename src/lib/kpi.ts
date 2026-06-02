import type { DataPoint, MetricSeries } from "@/types/metrics";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export type ChangeDirection = "up" | "down" | "flat" | "new";

export interface PercentageChange {
  current: number;
  previous: number;
  percentage: number | null;
  direction: ChangeDirection;
}

export interface MetricKpi {
  metricId: string;
  metricName: string;
  unit: string;
  color: string;
  total: number;
  latestValue: number | null;
  weeklyChange: PercentageChange;
  monthlyChange: PercentageChange;
}

export function calculateMetricKpi(series: MetricSeries): MetricKpi {
  const sortedPoints = [...series.points].sort((a, b) => a.date.localeCompare(b.date));
  const referenceDate = sortedPoints.at(-1)?.date ?? toIsoDate(new Date());

  return {
    metricId: series.metric.id,
    metricName: series.metric.name,
    unit: series.metric.unit,
    color: series.metric.color,
    total: sumPoints(sortedPoints),
    latestValue: sortedPoints.at(-1)?.value ?? null,
    weeklyChange: calculateWindowChange(sortedPoints, referenceDate, 7),
    monthlyChange: calculateWindowChange(sortedPoints, referenceDate, 30),
  };
}

export function calculatePercentageChange(current: number, previous: number): PercentageChange {
  if (previous === 0 && current === 0) {
    return {
      current,
      previous,
      percentage: 0,
      direction: "flat",
    };
  }

  if (previous === 0) {
    return {
      current,
      previous,
      percentage: null,
      direction: "new",
    };
  }

  const percentage = ((current - previous) / Math.abs(previous)) * 100;

  return {
    current,
    previous,
    percentage,
    direction: percentage > 0 ? "up" : percentage < 0 ? "down" : "flat",
  };
}

function calculateWindowChange(
  points: DataPoint[],
  referenceDate: string,
  days: number,
): PercentageChange {
  const end = parseIsoDate(referenceDate);
  const currentStart = addDays(end, -(days - 1));
  const previousEnd = addDays(currentStart, -1);
  const previousStart = addDays(previousEnd, -(days - 1));
  const current = sumBetween(points, currentStart, end);
  const previous = sumBetween(points, previousStart, previousEnd);

  return calculatePercentageChange(current, previous);
}

function sumPoints(points: DataPoint[]): number {
  return points.reduce((total, point) => total + point.value, 0);
}

function sumBetween(points: DataPoint[], start: Date, end: Date): number {
  const startTime = start.getTime();
  const endTime = end.getTime();

  return points.reduce((total, point) => {
    const time = parseIsoDate(point.date).getTime();

    if (time < startTime || time > endTime) {
      return total;
    }

    return total + point.value;
  }, 0);
}

function parseIsoDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_IN_MS);
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
