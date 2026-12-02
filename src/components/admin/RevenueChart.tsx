import React, { useState } from 'react';
import type { CategoryStat, DailySeriesPoint } from '../../domain/analytics';
import { CATEGORY_META, formatCurrency } from '../../domain/formatters';

interface RevenueChartProps {
  series: DailySeriesPoint[];
  categoryBreakdown: CategoryStat[];
}

export const RevenueChart: React.FC<RevenueChartProps> = ({
  series,
  categoryBreakdown,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxRevenue = Math.max(...series.map((d) => d.revenue), 1);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* 7-day SVG Bar Chart */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-2">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-stone-900">
              Ingresos de los últimos 7 días
            </h3>
            <p className="text-xs text-stone-500">
              Pasa el cursor sobre cada barra para ver turnos e ingresos del día
            </p>
          </div>
          {hoveredIdx !== null && series[hoveredIdx] && (
            <div className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-right text-xs">
              <p className="font-bold text-stone-900">
                {formatCurrency(series[hoveredIdx].revenue)}
              </p>
              <p className="text-stone-500">
                {series[hoveredIdx].appointments} turnos ({series[hoveredIdx].label})
              </p>
            </div>
          )}
        </div>

        <div className="mt-6">
          <div className="flex h-48 items-end gap-2 sm:gap-4">
            {series.map((point, idx) => {
              const heightPercent = Math.max(
                6,
                Math.round((point.revenue / maxRevenue) * 100),
              );
              const isToday = idx === series.length - 1;
              const isHovered = hoveredIdx === idx;

              return (
                <div
                  key={point.date}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="group flex flex-1 flex-col items-center gap-2 h-full justify-end"
                >
                  <span
                    className={`text-[11px] font-semibold transition-opacity ${
                      isHovered || isToday
                        ? 'opacity-100 text-stone-900'
                        : 'opacity-0 group-hover:opacity-100 text-stone-500'
                    }`}
                  >
                    {point.appointments}t
                  </span>
                  <div className="relative flex w-full max-w-[44px] flex-1 items-end rounded-t-xl bg-stone-100 overflow-hidden">
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full rounded-t-xl transition-all duration-300 ${
                        isToday
                          ? 'bg-amber-600'
                          : isHovered
                            ? 'bg-stone-800'
                            : 'bg-stone-400/80'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      isToday ? 'text-amber-700' : 'text-stone-500'
                    }`}
                  >
                    {point.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Distribution */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h3 className="text-base font-bold text-stone-900">
          Mix de servicios (7 días)
        </h3>
        <p className="text-xs text-stone-500">
          Participación por categoría en reservas activas
        </p>

        <div className="mt-5 space-y-4">
          {categoryBreakdown.map((item) => {
            const meta = CATEGORY_META[item.category];
            return (
              <div key={item.category}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-stone-700">
                    {meta.label}
                  </span>
                  <span className="text-stone-500">
                    {item.count} ({item.percentage}%) ·{' '}
                    <strong className="text-stone-800">
                      {formatCurrency(item.revenue)}
                    </strong>
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    style={{ width: `${item.percentage}%` }}
                    className={`h-full rounded-full transition-all ${meta.dotClass}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
