import { ArrowDownRight, ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";

import { formatMetricValue, formatPercentageChange } from "@/lib/format";
import { calculateMetricKpi, type ChangeDirection } from "@/lib/kpi";
import type { MetricSeries } from "@/types/metrics";

interface KPICardsProps {
  series: MetricSeries[];
}

const directionClasses: Record<ChangeDirection, string> = {
  up: "text-emerald-700 bg-emerald-50 border-emerald-200",
  down: "text-rose-700 bg-rose-50 border-rose-200",
  flat: "text-slate-700 bg-slate-50 border-slate-200",
  new: "text-brand bg-surface-soft border-blue-200",
};

const directionIcons: Record<ChangeDirection, typeof ArrowUpRight> = {
  up: ArrowUpRight,
  down: ArrowDownRight,
  flat: ArrowRight,
  new: Sparkles,
};

export function KPICards({ series }: KPICardsProps) {
  const kpis = series.map(calculateMetricKpi);

  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {kpis.map((kpi) => {
        const WeeklyIcon = directionIcons[kpi.weeklyChange.direction];
        const MonthlyIcon = directionIcons[kpi.monthlyChange.direction];

        return (
          <article
            key={kpi.metricId}
            className="rounded-xl border border-line/90 bg-white/95 p-5 shadow-[0_18px_45px_rgba(18,24,38,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[0_22px_50px_rgba(18,24,38,0.09)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-muted">{kpi.metricName}</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {formatMetricValue(kpi.total, kpi.unit)}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="mt-1 h-3 w-3 shrink-0 rounded-full shadow-[0_0_0_4px_rgba(37,99,235,0.08)]"
                style={{ backgroundColor: kpi.color }}
              />
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div
                className={`rounded-md border px-3 py-2 ${
                  directionClasses[kpi.weeklyChange.direction]
                }`}
              >
                <dt className="flex items-center gap-1 font-medium">
                  <WeeklyIcon className="h-4 w-4" />
                  7 dias
                </dt>
                <dd className="mt-1 font-semibold">{formatPercentageChange(kpi.weeklyChange)}</dd>
              </div>
              <div
                className={`rounded-md border px-3 py-2 ${
                  directionClasses[kpi.monthlyChange.direction]
                }`}
              >
                <dt className="flex items-center gap-1 font-medium">
                  <MonthlyIcon className="h-4 w-4" />
                  30 dias
                </dt>
                <dd className="mt-1 font-semibold">{formatPercentageChange(kpi.monthlyChange)}</dd>
              </div>
            </dl>
          </article>
        );
      })}
    </section>
  );
}
