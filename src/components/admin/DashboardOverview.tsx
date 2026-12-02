import React, { useMemo } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  PlayCircle,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { computeDashboardMetrics } from '../../domain/analytics';
import { getLocalDateString } from '../../domain/availability';
import { formatCurrency } from '../../domain/formatters';
import type { Appointment } from '../../types/salon';
import { StatusBadge } from '../ui/StatusBadge';
import { RevenueChart } from './RevenueChart';

interface DashboardOverviewProps {
  onSelectAppointment: (apt: Appointment) => void;
  onGoToAgenda: () => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  onSelectAppointment,
  onGoToAgenda,
}) => {
  const { data, updateAppointmentStatus } = useSalon();
  const todayStr = getLocalDateString();

  const metrics = useMemo(
    () =>
      computeDashboardMetrics({
        appointments: data.appointments,
        stylists: data.stylists,
        services: data.services,
        referenceDate: todayStr,
      }),
    [data.appointments, data.stylists, data.services, todayStr],
  );

  const todayAppointments = useMemo(
    () =>
      data.appointments
        .filter((a) => a.date === todayStr && a.status !== 'cancelado')
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [data.appointments, todayStr],
  );

  const getServiceName = (id: string) =>
    data.services.find((s) => s.id === id)?.name ?? 'Servicio';
  const getStylistName = (id: string) =>
    data.stylists.find((s) => s.id === id)?.name ?? 'Estilista';

  const deltaPositive = metrics.weekRevenueDeltaPercent >= 0;

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Turnos de hoy
            </span>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-700">
              <CalendarCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-stone-900">
            {metrics.todayTotalAppointments}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {metrics.todayConfirmedOrDone} confirmados/atendidos ·{' '}
            {metrics.todayPendingCount} pendientes
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Ingresos estimados hoy
            </span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-stone-900">
            {formatCurrency(metrics.todayEstimatedRevenue)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Cobrado hasta ahora:{' '}
            <strong className="text-emerald-700">
              {formatCurrency(metrics.todayCollectedRevenue)}
            </strong>
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Facturación 7 días
            </span>
            <div className="rounded-xl bg-sky-50 p-2 text-sky-700">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-stone-900">
            {formatCurrency(metrics.weekRevenue)}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs">
            <span
              className={`inline-flex items-center font-bold ${
                deltaPositive ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {deltaPositive ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {Math.abs(metrics.weekRevenueDeltaPercent)}%
            </span>
            <span className="text-stone-500">vs. semana anterior</span>
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Ocupación de hoy
            </span>
            <div className="rounded-xl bg-stone-100 p-2 text-stone-700">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-stone-900">
            {metrics.todayOccupancyPercent}%
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-100">
            <div
              style={{ width: `${metrics.todayOccupancyPercent}%` }}
              className="h-full rounded-full bg-stone-900 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Charts */}
      <RevenueChart
        series={metrics.last7Days}
        categoryBreakdown={metrics.categoryBreakdown}
      />

      {/* Today's Queue & Stylist Workload */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-stone-900">
                Turnos de hoy
              </h3>
              <p className="text-xs text-stone-500">
                Cambia el estado en 1 clic o abre el detalle para reprogramar
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToAgenda}
              className="text-xs font-semibold text-amber-700 hover:text-amber-800"
            >
              Ver agenda completa →
            </button>
          </div>

          <div className="mt-4 divide-y divide-stone-100">
            {todayAppointments.length === 0 ? (
              <p className="py-8 text-center text-sm text-stone-400">
                No hay turnos activos registrados para hoy.
              </p>
            ) : (
              todayAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <button
                    type="button"
                    onClick={() => onSelectAppointment(apt)}
                    className="flex items-start gap-3.5 text-left hover:opacity-80"
                  >
                    <div className="flex h-10 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-stone-100 text-xs font-bold text-stone-800">
                      <span>{apt.startTime}</span>
                      <span className="text-[10px] font-normal text-stone-500">
                        {apt.durationMinutes}m
                      </span>
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-stone-900">
                          {apt.clientName}
                        </span>
                        <StatusBadge status={apt.status} />
                      </div>
                      <p className="text-xs text-stone-500">
                        {getServiceName(apt.serviceId)} ·{' '}
                        {getStylistName(apt.stylistId)} ·{' '}
                        <strong className="text-stone-700">
                          {formatCurrency(apt.price)}
                        </strong>
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5 self-end sm:self-center">
                    {apt.status === 'pendiente' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateAppointmentStatus(apt.id, 'confirmado')
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirmar
                      </button>
                    )}
                    {(apt.status === 'pendiente' ||
                      apt.status === 'confirmado') && (
                      <button
                        type="button"
                        onClick={() =>
                          updateAppointmentStatus(apt.id, 'en_atencion')
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-100"
                      >
                        <PlayCircle className="h-3.5 w-3.5" />
                        Atender
                      </button>
                    )}
                    {apt.status === 'en_atencion' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateAppointmentStatus(apt.id, 'completado')
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Completar
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Stylist summary */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-stone-900">
            Rendimiento del equipo
          </h3>
          <p className="text-xs text-stone-500">
            Turnos de hoy y facturación semanal
          </p>
          <div className="mt-4 space-y-3">
            {metrics.stylistPerformance.map(({ stylist, todayCount, weekRevenue }) => {
              const initials = stylist.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2);
              return (
                <div
                  key={stylist.id}
                  className="flex items-center justify-between rounded-xl border border-stone-100 bg-stone-50/70 p-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white ${stylist.avatarColor}`}
                    >
                      {initials}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-stone-900">
                        {stylist.name}
                      </p>
                      <p className="inline-flex items-center gap-1 text-xs text-stone-500">
                        <Clock className="h-3 w-3" />
                        {todayCount} turnos hoy
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-stone-900">
                      {formatCurrency(weekRevenue)}
                    </p>
                    <p className="text-[11px] text-stone-400">7 días</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
