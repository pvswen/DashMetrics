import type { DashboardDataset, DataPoint, Metric } from "@/types/metrics";

const demoMetrics: Metric[] = [
  {
    id: "demo-followers",
    dashboardId: "demo-dashboard",
    name: "Seguidores",
    unit: "",
    color: "#2563eb",
  },
  {
    id: "demo-engagement",
    dashboardId: "demo-dashboard",
    name: "Engajamento",
    unit: "%",
    color: "#0f766e",
  },
  {
    id: "demo-revenue",
    dashboardId: "demo-dashboard",
    name: "Receita",
    unit: "R$",
    color: "#b45309",
  },
  {
    id: "demo-leads",
    dashboardId: "demo-dashboard",
    name: "Leads",
    unit: "",
    color: "#7c3aed",
  },
];

export const portfolioDemoDataset: DashboardDataset = {
  dashboard: {
    id: "demo-dashboard",
    userId: "demo-user",
    name: "Creator Studio",
    description:
      "Dashboard demonstrativo para acompanhar crescimento, engajamento, receita e leads.",
    color: "#2563eb",
    shareToken: "demo",
    isPublic: true,
  },
  series: [
    {
      metric: demoMetrics[0],
      points: createPoints(demoMetrics[0].id, (index) => 9800 + index * 72 + wave(index, 7, 130)),
    },
    {
      metric: demoMetrics[1],
      points: createPoints(demoMetrics[1].id, (index) => 4.6 + wave(index, 6, 0.65)),
    },
    {
      metric: demoMetrics[2],
      points: createPoints(demoMetrics[2].id, (index) => 1220 + index * 38 + wave(index, 5, 180)),
    },
    {
      metric: demoMetrics[3],
      points: createPoints(demoMetrics[3].id, (index) => 44 + index * 1.8 + wave(index, 4, 9)),
    },
  ],
};

function createPoints(metricId: string, getValue: (index: number) => number): DataPoint[] {
  const start = new Date("2026-04-04T00:00:00.000Z");

  return Array.from({ length: 60 }, (_, index) => {
    const date = new Date(start.getTime() + index * 24 * 60 * 60 * 1000);

    return {
      id: `${metricId}-${index}`,
      metricId,
      date: date.toISOString().slice(0, 10),
      value: Math.max(0, Number(getValue(index).toFixed(2))),
    };
  });
}

function wave(index: number, frequency: number, amplitude: number): number {
  return Math.sin(index / frequency) * amplitude;
}
