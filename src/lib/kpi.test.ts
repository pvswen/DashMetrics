import { describe, expect, it } from "vitest";

import { calculateMetricKpi, calculatePercentageChange } from "@/lib/kpi";
import type { MetricSeries } from "@/types/metrics";

describe("kpi helpers", () => {
  it("calcula variacao percentual com base anterior", () => {
    expect(calculatePercentageChange(150, 100)).toMatchObject({
      percentage: 50,
      direction: "up",
    });
    expect(calculatePercentageChange(80, 100)).toMatchObject({
      percentage: -20,
      direction: "down",
    });
  });

  it("marca serie nova quando nao ha base anterior", () => {
    expect(calculatePercentageChange(100, 0)).toMatchObject({
      percentage: null,
      direction: "new",
    });
  });

  it("calcula total e janela semanal da metrica", () => {
    const series: MetricSeries = {
      metric: {
        id: "metric-1",
        dashboardId: "dashboard-1",
        name: "Leads",
        unit: "",
        color: "#2563eb",
      },
      points: Array.from({ length: 14 }, (_, index) => ({
        id: `point-${index}`,
        metricId: "metric-1",
        date: `2026-05-${String(index + 1).padStart(2, "0")}`,
        value: index < 7 ? 10 : 20,
      })),
    };

    const kpi = calculateMetricKpi(series);

    expect(kpi.total).toBe(210);
    expect(kpi.weeklyChange.current).toBe(140);
    expect(kpi.weeklyChange.previous).toBe(70);
    expect(kpi.weeklyChange.percentage).toBe(100);
  });
});
